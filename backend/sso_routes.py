"""
SSO Routes - Single Sign-On between PropertySense and Form A Dubai
Enables seamless authentication across both platforms
"""

from fastapi import APIRouter, HTTPException, Request
from datetime import datetime, timezone, timedelta
from typing import Optional
import secrets
import hashlib
import hmac
import json
import base64
import os

from database import db
from auth_routes import get_current_user, generate_session_token

router = APIRouter(prefix="/sso", tags=["SSO"])

# SSO Configuration
SSO_SECRET_KEY = os.environ.get("SSO_SECRET_KEY", secrets.token_hex(32))
SSO_TOKEN_EXPIRY_MINUTES = 5  # Short-lived token for security
SESSION_EXPIRY_DAYS = 7


def create_sso_token(user_data: dict) -> str:
    """Create a signed SSO token for cross-app authentication"""
    payload = {
        "user_id": user_data["user_id"],
        "email": user_data["email"],
        "name": user_data.get("name", ""),
        "role": user_data.get("role", "buyer"),
        "picture": user_data.get("picture", ""),
        "agency_details": user_data.get("agency_details"),
        "exp": (datetime.now(timezone.utc) + timedelta(minutes=SSO_TOKEN_EXPIRY_MINUTES)).isoformat()
    }
    
    # Encode payload
    payload_json = json.dumps(payload)
    payload_b64 = base64.urlsafe_b64encode(payload_json.encode()).decode()
    
    # Create signature
    signature = hmac.new(
        SSO_SECRET_KEY.encode(),
        payload_b64.encode(),
        hashlib.sha256
    ).hexdigest()
    
    return f"{payload_b64}.{signature}"


def verify_sso_token(token: str) -> Optional[dict]:
    """Verify SSO token and return user data if valid"""
    try:
        parts = token.split(".")
        if len(parts) != 2:
            return None
        
        payload_b64, signature = parts
        
        # Verify signature
        expected_signature = hmac.new(
            SSO_SECRET_KEY.encode(),
            payload_b64.encode(),
            hashlib.sha256
        ).hexdigest()
        
        if not hmac.compare_digest(signature, expected_signature):
            return None
        
        # Decode payload
        payload_json = base64.urlsafe_b64decode(payload_b64.encode()).decode()
        payload = json.loads(payload_json)
        
        # Check expiry
        exp = datetime.fromisoformat(payload["exp"])
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        
        if datetime.now(timezone.utc) > exp:
            return None
        
        return payload
    except Exception:
        return None


@router.post("/generate-token")
async def generate_sso_token(request: Request, target_app: str = "forma"):
    """
    Generate SSO token for authenticated user to access Form A Dubai
    Target app can be 'forma' (broker) or 'forma_owner' (property owner)
    """
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    # Create SSO token with user data
    token = create_sso_token(user)
    
    return {
        "sso_token": token,
        "target_app": target_app,
        "expires_in": SSO_TOKEN_EXPIRY_MINUTES * 60,  # seconds
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user.get("name"),
            "role": user.get("role")
        }
    }


@router.post("/validate-token")
async def validate_sso_token(request: Request):
    """
    Validate SSO token from PropertySense and create session in Form A Dubai
    This endpoint is called by Form A Dubai frontend to complete SSO login
    """
    body = await request.json()
    sso_token = body.get("sso_token")
    target_role = body.get("target_role", "forma_broker")  # forma_broker or forma_owner
    
    if not sso_token:
        raise HTTPException(status_code=400, detail="SSO token required")
    
    # Verify token
    user_data = verify_sso_token(sso_token)
    if not user_data:
        raise HTTPException(status_code=401, detail="Invalid or expired SSO token")
    
    email = user_data["email"]
    name = user_data.get("name", email.split("@")[0])
    ps_role = user_data.get("role", "buyer")
    ps_user_id = user_data.get("user_id")
    
    # Determine target collection and role based on PropertySense role
    if target_role == "forma_owner" or ps_role == "buyer":
        # Buyers become owners in Form A
        collection = db.forma_owners
        forma_role = "forma_owner"
    else:
        # Agents/Sellers become brokers in Form A
        collection = db.forma_brokers
        forma_role = "forma_broker"
    
    # Use find_one_and_update with upsert to prevent race conditions
    from uuid import uuid4
    new_user_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    if forma_role == "forma_broker":
        update_doc = {
            "$setOnInsert": {
                "id": new_user_id,
                "email": email,
                "phone": "",
                "company_name": user_data.get("agency_details", {}).get("agency_name", "") if user_data.get("agency_details") else "",
                "rera_license": user_data.get("agency_details", {}).get("rera_number", "") if user_data.get("agency_details") else "",
                "broker_card_number": "",
                "hashed_password": "",
                "is_verified": True,
                "is_active": True,
                "auth_provider": "sso",
                "ps_user_id": ps_user_id,
                "created_at": now
            },
            "$set": {
                "name": name,
                "updated_at": now
            }
        }
    else:
        update_doc = {
            "$setOnInsert": {
                "id": new_user_id,
                "email": email,
                "phone": "",
                "hashed_password": "",
                "is_active": True,
                "auth_provider": "sso",
                "ps_user_id": ps_user_id,
                "created_at": now
            },
            "$set": {
                "name": name
            }
        }
    
    # Upsert - create if not exists, update name if exists
    result = await collection.find_one_and_update(
        {"email": email},
        update_doc,
        upsert=True,
        return_document=True
    )
    
    user_id = result["id"]
    
    # Create session token for Form A Dubai
    session_token = generate_session_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=SESSION_EXPIRY_DAYS)
    
    session_doc = {
        "session_token": session_token,
        "user_id": user_id,
        "email": email,
        "role": forma_role,
        "name": name,
        "from_propertysense": True,  # Flag to show "Return to Portal" button
        "ps_user_id": ps_user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": expires_at.isoformat()
    }
    
    await db.user_sessions.insert_one(session_doc)
    
    # Return session info
    return {
        "access_token": session_token,
        "token_type": "bearer",
        "role": forma_role,
        "from_propertysense": True,
        "user": {
            "id": user_id,
            "email": email,
            "name": name,
            "role": forma_role
        }
    }


@router.get("/user-info")
async def get_sso_user_info(request: Request):
    """Get current user info for SSO status check"""
    user = await get_current_user(request)
    if not user:
        return {"authenticated": False}
    
    return {
        "authenticated": True,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user.get("name"),
            "role": user.get("role"),
            "can_access_forma": user.get("role") in ["agent", "seller", "admin", "buyer"]
        }
    }
