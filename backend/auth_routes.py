"""
Authentication Routes for PropertySense AI
Handles JWT auth, Google OAuth, and session management
"""

from fastapi import APIRouter, HTTPException, Response, Request, Depends, UploadFile, File, Form
from datetime import datetime, timezone, timedelta
from typing import Optional
import uuid
import hashlib
import secrets
import httpx
import shutil
from pathlib import Path
import json

from database import db
from auth_models import (
    UserCreate, UserLogin, UserResponse, UserRole,
    TokenResponse, PropertyStatus, PropertyApproval
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Constants
SESSION_EXPIRY_DAYS = 7
EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

# Create uploads directory for agency logos
LOGO_UPLOAD_DIR = Path("/app/backend/uploads/logos")
LOGO_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def hash_password(password: str) -> str:
    """Hash password using SHA-256 with salt"""
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256(f"{salt}{password}".encode()).hexdigest()
    return f"{salt}:{hashed}"


def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    try:
        salt, hash_value = hashed.split(":")
        return hashlib.sha256(f"{salt}{password}".encode()).hexdigest() == hash_value
    except:
        return False


def generate_session_token() -> str:
    """Generate secure session token"""
    return secrets.token_urlsafe(32)


async def get_current_user(request: Request) -> Optional[dict]:
    """Get current user from session token (cookie or header)"""
    # Try cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        return None
    
    # Find session
    session = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session:
        return None
    
    # Check expiry
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    if expires_at < datetime.now(timezone.utc):
        return None
    
    # Get user
    user = await db.users.find_one(
        {"user_id": session["user_id"]},
        {"_id": 0, "hashed_password": 0}
    )
    
    return user


def require_auth(request: Request):
    """Dependency to require authentication"""
    async def _require_auth():
        user = await get_current_user(request)
        if not user:
            raise HTTPException(status_code=401, detail="Not authenticated")
        return user
    return _require_auth


def require_role(*roles: UserRole):
    """Dependency to require specific roles"""
    async def _require_role(request: Request):
        user = await get_current_user(request)
        if not user:
            raise HTTPException(status_code=401, detail="Not authenticated")
        if user["role"] not in [r.value for r in roles]:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return _require_role


@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate, response: Response):
    """Register a new user with email/password"""
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate agent-specific fields if role is agent
    if user_data.role == UserRole.AGENT:
        if not user_data.agency_details:
            raise HTTPException(status_code=400, detail="Agency details are required for agent registration")
        if not user_data.billing_contact:
            raise HTTPException(status_code=400, detail="Billing contact is required for agent registration")
    
    # Create user
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    user_doc = {
        "user_id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "picture": user_data.picture,
        "role": user_data.role.value,
        "hashed_password": hash_password(user_data.password),
        "auth_provider": "local",
        "is_active": True,
        "created_at": now.isoformat()
    }
    
    # Add agent-specific fields if applicable
    if user_data.role == UserRole.AGENT and user_data.agency_details:
        user_doc["agency_details"] = user_data.agency_details.dict()
        if user_data.billing_contact:
            user_doc["billing_contact"] = user_data.billing_contact.dict()
    
    await db.users.insert_one(user_doc)
    
    # Create session
    session_token = generate_session_token()
    expires_at = now + timedelta(days=SESSION_EXPIRY_DAYS)
    
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat()
    })
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=SESSION_EXPIRY_DAYS * 24 * 60 * 60
    )
    
    # Remove sensitive data
    if "_id" in user_doc:
        del user_doc["_id"]
    
    return TokenResponse(
        access_token=session_token,
        user=UserResponse(**user_doc)
    )


@router.post("/register-agent", response_model=TokenResponse)
async def register_agent(
    response: Response,
    name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form(...),
    agency_details: str = Form(...),
    billing_contact: str = Form(...),
    company_logo: Optional[UploadFile] = File(None)
):
    """Register a new agent with company logo upload"""
    # Check if email exists
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate role
    if role != "agent":
        raise HTTPException(status_code=400, detail="This endpoint is only for agent registration")
    
    # Parse JSON fields
    try:
        agency_details_dict = json.loads(agency_details)
        billing_contact_dict = json.loads(billing_contact)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON format for agency details or billing contact")
    
    # Validate required fields
    if not agency_details_dict.get("agency_name") or not agency_details_dict.get("registered_address"):
        raise HTTPException(status_code=400, detail="Agency name and registered address are required")
    if not billing_contact_dict.get("name") or not billing_contact_dict.get("email") or not billing_contact_dict.get("phone"):
        raise HTTPException(status_code=400, detail="Billing contact name, email, and phone are required")
    
    # Handle logo upload
    logo_url = None
    if company_logo and company_logo.filename:
        # Validate file type
        if not company_logo.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="Company logo must be an image file")
        
        # Generate unique filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        file_ext = company_logo.filename.split(".")[-1] if "." in company_logo.filename else "png"
        filename = f"{timestamp}_{uuid.uuid4().hex[:8]}.{file_ext}"
        file_path = LOGO_UPLOAD_DIR / filename
        
        # Save file
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(company_logo.file, buffer)
        
        logo_url = f"/api/uploads/logos/{filename}"
    
    # Create user
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    user_doc = {
        "user_id": user_id,
        "email": email,
        "name": name,
        "picture": None,
        "role": role,
        "hashed_password": hash_password(password),
        "auth_provider": "local",
        "is_active": True,
        "created_at": now.isoformat(),
        "agency_details": {
            **agency_details_dict,
            "company_logo": logo_url
        },
        "billing_contact": billing_contact_dict
    }
    
    await db.users.insert_one(user_doc)
    
    # Create session
    session_token = generate_session_token()
    expires_at = now + timedelta(days=SESSION_EXPIRY_DAYS)
    
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat()
    })
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=SESSION_EXPIRY_DAYS * 24 * 60 * 60
    )
    
    # Remove sensitive data
    if "_id" in user_doc:
        del user_doc["_id"]
    
    return TokenResponse(
        access_token=session_token,
        user=UserResponse(**user_doc)
    )


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, response: Response):
    """Login with email/password"""
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user.get("auth_provider") == "google":
        raise HTTPException(status_code=400, detail="Please use Google login for this account")
    
    if not verify_password(credentials.password, user.get("hashed_password", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is disabled")
    
    # Create new session
    session_token = generate_session_token()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=SESSION_EXPIRY_DAYS)
    
    await db.user_sessions.insert_one({
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat()
    })
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=SESSION_EXPIRY_DAYS * 24 * 60 * 60
    )
    
    # Remove sensitive data
    user_response = {k: v for k, v in user.items() if k != "hashed_password"}
    
    return TokenResponse(
        access_token=session_token,
        user=UserResponse(**user_response)
    )


@router.post("/google/session")
async def google_oauth_session(request: Request, response: Response):
    """Exchange Google OAuth session_id for our session token"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Get user data from Emergent Auth
    async with httpx.AsyncClient() as client:
        try:
            auth_response = await client.get(
                EMERGENT_AUTH_URL,
                headers={"X-Session-ID": session_id},
                timeout=10.0
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            oauth_data = auth_response.json()
        except httpx.RequestError:
            raise HTTPException(status_code=500, detail="Auth service unavailable")
    
    email = oauth_data.get("email")
    name = oauth_data.get("name", "")
    picture = oauth_data.get("picture", "")
    
    if not email:
        raise HTTPException(status_code=400, detail="Email not provided by Google")
    
    now = datetime.now(timezone.utc)
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if existing_user:
        # Update existing user
        user_id = existing_user["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "name": name or existing_user.get("name"),
                "picture": picture or existing_user.get("picture"),
                "auth_provider": "google"
            }}
        )
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "hashed_password": 0})
    else:
        # Create new user (default role: buyer)
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": UserRole.BUYER.value,
            "auth_provider": "google",
            "is_active": True,
            "created_at": now.isoformat()
        }
        await db.users.insert_one(user)
    
    # Create session
    session_token = generate_session_token()
    expires_at = now + timedelta(days=SESSION_EXPIRY_DAYS)
    
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat()
    })
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=SESSION_EXPIRY_DAYS * 24 * 60 * 60
    )
    
    return TokenResponse(
        access_token=session_token,
        user=UserResponse(**user)
    )


@router.get("/me", response_model=UserResponse)
async def get_me(request: Request):
    """Get current authenticated user"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return UserResponse(**user)


@router.post("/logout")
async def logout(request: Request, response: Response):
    """Logout and clear session"""
    session_token = request.cookies.get("session_token")
    
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(
        key="session_token",
        path="/",
        secure=True,
        samesite="none"
    )
    
    return {"message": "Logged out successfully"}


@router.put("/role/{user_id}")
async def update_user_role(user_id: str, role: UserRole, request: Request):
    """Update user role (Admin only)"""
    current_user = await get_current_user(request)
    if not current_user or current_user["role"] != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"role": role.value}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": f"User role updated to {role.value}"}


# Admin endpoints for user management
@router.get("/users")
async def list_users(request: Request):
    """List all users (Admin only)"""
    current_user = await get_current_user(request)
    if not current_user or current_user["role"] != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({}, {"_id": 0, "hashed_password": 0}).to_list(1000)
    return {"users": users}


@router.put("/users/{user_id}/status")
async def toggle_user_status(user_id: str, is_active: bool, request: Request):
    """Enable/disable user (Admin only)"""
    current_user = await get_current_user(request)
    if not current_user or current_user["role"] != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"is_active": is_active}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": f"User {'enabled' if is_active else 'disabled'}"}
