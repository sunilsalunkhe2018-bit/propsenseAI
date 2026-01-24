"""
Form A Dubai - API Routes
Complete backend API for Form A workflow management
"""

from fastapi import APIRouter, HTTPException, Request, UploadFile, File, Form, Query, Depends
from typing import List, Optional
from datetime import datetime, timedelta, timezone
from uuid import uuid4
import os
import shutil
from pathlib import Path
import secrets
import hashlib

from forma_models import (
    FormAApplication, FormAApplicationCreate, FormAApplicationUpdate,
    FormAStatus, Document, DocumentType, NOCDocument,
    ActivityLog, ActivityType, BrokerCreate, BrokerUpdate, BrokerProfile,
    OwnerPortalCreate, OwnerPortalProfile, OwnerApprovalRequest, OwnerApprovalAction,
    Payment, PaymentStatus, Notification, NotificationType, NotificationStatus,
    OwnerAPIKey, BrokerDashboardStats, OwnerDashboardStats
)
from database import db
from auth_routes import hash_password, verify_password, generate_session_token

router = APIRouter(prefix="/forma", tags=["Form A Dubai"])

# Session expiry
SESSION_EXPIRY_DAYS = 7

# Upload directory for Form A documents
FORMA_UPLOAD_DIR = Path("/app/backend/uploads/forma")
FORMA_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Collections
forma_collection = db.forma_applications
forma_brokers = db.forma_brokers
forma_owners = db.forma_owners
forma_payments = db.forma_payments
forma_notifications = db.forma_notifications
forma_api_keys = db.forma_api_keys


async def create_forma_session(user_id: str, email: str, role: str, name: str):
    """Create session for Form A users and return token"""
    session_token = generate_session_token()
    expires_at = datetime.utcnow() + timedelta(days=SESSION_EXPIRY_DAYS)
    
    session_doc = {
        "session_token": session_token,
        "user_id": user_id,
        "email": email,
        "role": role,
        "name": name,
        "created_at": datetime.utcnow().isoformat(),
        "expires_at": expires_at.isoformat()
    }
    
    await db.user_sessions.insert_one(session_doc)
    return session_token


async def get_forma_user(request: Request) -> Optional[dict]:
    """Get current Form A user from session token"""
    import logging
    logger = logging.getLogger(__name__)
    
    # For Form A, prioritize Authorization header (Bearer token) over cookies
    # This prevents PropertySense session cookies from being used
    session_token = None
    
    # Check Authorization header first
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        session_token = auth_header.split(" ")[1]
        logger.debug(f"get_forma_user - Using Bearer token")
    
    # Fallback to cookie only if no Bearer token
    if not session_token:
        session_token = request.cookies.get("forma_session_token")  # Use Form A specific cookie
        if session_token:
            logger.debug(f"get_forma_user - Using forma_session_token cookie")
    
    if not session_token:
        logger.debug("get_forma_user - No session token found")
        return None
    
    # Find session - must have a forma role to be valid for Form A
    session = await db.user_sessions.find_one(
        {
            "session_token": session_token,
            "role": {"$in": ["forma_broker", "forma_owner"]}  # Only Form A sessions
        },
        {"_id": 0}
    )
    
    if not session:
        logger.debug(f"get_forma_user - No Form A session found for token")
        return None
    
    # Check expiry
    expires_at = session.get("expires_at")
    if expires_at is None:
        return None
        
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
    
    # Ensure both datetimes are timezone-aware for comparison
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    now = datetime.now(timezone.utc)
    
    if expires_at < now:
        return None
    
    # Return the session data directly (contains user_id, email, role, name)
    return session


# ============== Helper Functions ==============

def generate_api_key():
    """Generate a secure API key"""
    return f"fa_{secrets.token_urlsafe(32)}"


def get_dld_portal_url():
    """Get DLD portal URL for deep linking"""
    return "https://dubailand.gov.ae/en/MyDLD/#/login"


async def add_activity_log(forma_id: str, activity_type: ActivityType, description: str, 
                           performed_by: str, performed_by_role: str, metadata: dict = None):
    """Add activity log entry to Form A application"""
    log_entry = {
        "id": str(uuid4()),
        "activity_type": activity_type.value,
        "description": description,
        "performed_by": performed_by,
        "performed_by_role": performed_by_role,
        "timestamp": datetime.utcnow().isoformat(),
        "metadata": metadata or {}
    }
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$push": {"activity_log": log_entry},
            "$set": {"updated_at": datetime.utcnow().isoformat()}
        }
    )
    return log_entry


# ============== Broker Authentication ==============

@router.post("/broker/register")
async def register_broker(broker: BrokerCreate):
    """Register new broker for Form A Dubai"""
    # Check if email exists
    existing = await forma_brokers.find_one({"email": broker.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    broker_doc = {
        "id": str(uuid4()),
        "email": broker.email,
        "name": broker.name,
        "phone": broker.phone,
        "company_name": broker.company_name,
        "rera_license": broker.rera_license,
        "broker_card_number": broker.broker_card_number,
        "hashed_password": hash_password(broker.password),
        "profile_picture": None,
        "is_verified": False,
        "is_active": True,
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat()
    }
    
    await forma_brokers.insert_one(broker_doc)
    
    # Generate session token
    token = await create_forma_session(
        broker_doc["id"],
        broker_doc["email"],
        "forma_broker",
        broker_doc["name"]
    )
    
    return {
        "message": "Broker registered successfully",
        "access_token": token,
        "token_type": "bearer",
        "broker": {
            "id": broker_doc["id"],
            "email": broker_doc["email"],
            "name": broker_doc["name"],
            "company_name": broker_doc["company_name"]
        }
    }


@router.post("/broker/login")
async def login_broker(email: str = Form(...), password: str = Form(...)):
    """Broker login"""
    broker = await forma_brokers.find_one({"email": email})
    if not broker or not verify_password(password, broker["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not broker.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is deactivated")
    
    token = await create_forma_session(
        broker["id"],
        broker["email"],
        "forma_broker",
        broker["name"]
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "broker": {
            "id": broker["id"],
            "email": broker["email"],
            "name": broker["name"],
            "company_name": broker.get("company_name")
        }
    }


@router.get("/broker/profile")
async def get_broker_profile(request: Request):
    """Get current broker profile"""
    import logging
    logger = logging.getLogger(__name__)
    
    user = await get_forma_user(request)
    logger.info(f"get_broker_profile - user: {user}")
    
    if not user:
        logger.warning("get_broker_profile - No user found in session")
        raise HTTPException(status_code=401, detail="Authentication required")
    
    user_id = user.get("user_id")
    email = user.get("email")
    logger.info(f"get_broker_profile - Looking for broker with id={user_id}, email={email}")
    
    # Try to find broker by ID first, then by email as fallback
    broker = await forma_brokers.find_one({"id": user_id})
    logger.info(f"get_broker_profile - Broker by ID: {broker is not None}")
    
    if not broker and email:
        # Fallback to email lookup (handles duplicate/migrated accounts)
        broker = await forma_brokers.find_one({"email": email})
        logger.info(f"get_broker_profile - Broker by email: {broker is not None}")
    
    if not broker:
        logger.error(f"get_broker_profile - Broker not found for user_id={user_id}, email={email}")
        raise HTTPException(status_code=404, detail=f"Broker not found for user_id={user_id}, email={email}")
    
    # Get application stats
    total = await forma_collection.count_documents({"broker_id": broker["id"]})
    active = await forma_collection.count_documents({
        "broker_id": broker["id"],
        "status": {"$in": [FormAStatus.ACTIVE.value, FormAStatus.SUBMITTED_TO_DLD.value]}
    })
    
    return {
        "id": broker["id"],
        "email": broker["email"],
        "name": broker["name"],
        "phone": broker.get("phone", ""),
        "company_name": broker.get("company_name"),
        "rera_license": broker.get("rera_license"),
        "broker_card_number": broker.get("broker_card_number"),
        "profile_picture": broker.get("profile_picture"),
        "is_verified": broker.get("is_verified", False),
        "auth_provider": broker.get("auth_provider", "password"),
        "created_at": broker.get("created_at", ""),
        "total_applications": total,
        "active_applications": active
    }


@router.put("/broker/profile")
async def update_broker_profile(request: Request, update: BrokerUpdate):
    """Update broker profile"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    update_data = {k: v for k, v in update.dict(exclude_unset=True).items() if v is not None}
    update_data["updated_at"] = datetime.utcnow().isoformat()
    
    await forma_brokers.update_one(
        {"id": user["user_id"]},
        {"$set": update_data}
    )
    
    return {"message": "Profile updated successfully"}


# ============== Form A Applications ==============

@router.post("/applications")
async def create_application(request: Request, application: FormAApplicationCreate):
    """Create new Form A application"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    forma_id = str(uuid4())
    
    forma_doc = {
        "id": forma_id,
        "broker_id": user["user_id"],
        "status": FormAStatus.DRAFT.value,
        "seller_type": application.seller_type.value,
        "property_details": application.property_details.dict(),
        "owner_details": application.owner_details.dict(),
        "financial_details": None,
        "contract_details": None,
        "dld_contract_number": None,
        "dld_submitted_at": None,
        "documents": [],
        "noc_document": None,
        "activity_log": [{
            "id": str(uuid4()),
            "activity_type": ActivityType.CREATED.value,
            "description": "Form A application created",
            "performed_by": user["user_id"],
            "performed_by_role": "broker",
            "timestamp": datetime.utcnow().isoformat(),
            "metadata": {}
        }],
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat(),
        "owner_notification_sent": False,
        "owner_notification_sent_at": None,
        "owner_approval_link": None,
        "contract_expiry_date": None,
        "expiry_reminder_sent": False,
        "notes": None
    }
    
    await forma_collection.insert_one(forma_doc)
    
    return {
        "message": "Application created successfully",
        "application_id": forma_id,
        "status": FormAStatus.DRAFT.value
    }


@router.get("/applications")
async def list_applications(
    request: Request,
    status: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0
):
    """List broker's Form A applications"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    query = {"broker_id": user["user_id"]}
    if status:
        query["status"] = status
    
    total = await forma_collection.count_documents(query)
    cursor = forma_collection.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    applications = await cursor.to_list(length=limit)
    
    return {
        "applications": applications,
        "total": total,
        "page": skip // limit + 1 if limit > 0 else 1,
        "limit": limit
    }


@router.get("/applications/{forma_id}")
async def get_application(request: Request, forma_id: str):
    """Get single Form A application details"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one(
        {"id": forma_id, "broker_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Add DLD portal URL for convenience
    application["dld_portal_url"] = get_dld_portal_url()
    
    return application


@router.put("/applications/{forma_id}")
async def update_application(request: Request, forma_id: str, update: FormAApplicationUpdate):
    """Update Form A application"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Build update document
    update_doc = {"updated_at": datetime.utcnow().isoformat()}
    
    if update.property_details:
        update_doc["property_details"] = update.property_details.dict()
    if update.owner_details:
        update_doc["owner_details"] = update.owner_details.dict()
    if update.financial_details:
        update_doc["financial_details"] = update.financial_details.dict()
    if update.contract_details:
        update_doc["contract_details"] = update.contract_details.dict()
        # Set contract expiry date
        update_doc["contract_expiry_date"] = update.contract_details.contract_end_date
    if update.seller_type:
        update_doc["seller_type"] = update.seller_type.value
    if update.notes is not None:
        update_doc["notes"] = update.notes
    
    await forma_collection.update_one(
        {"id": forma_id},
        {"$set": update_doc}
    )
    
    # Add activity log
    await add_activity_log(
        forma_id, ActivityType.UPDATED,
        "Application details updated",
        user["user_id"], "broker"
    )
    
    return {"message": "Application updated successfully"}


@router.delete("/applications/{forma_id}")
async def delete_application(request: Request, forma_id: str):
    """Delete Form A application (only drafts)"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if application["status"] != FormAStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Only draft applications can be deleted")
    
    await forma_collection.delete_one({"id": forma_id})
    
    return {"message": "Application deleted successfully"}


# ============== Document Management ==============

@router.post("/applications/{forma_id}/documents")
async def upload_document(
    request: Request,
    forma_id: str,
    document_type: str = Form(...),
    file: UploadFile = File(...)
):
    """Upload document to Form A application"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Validate file type
    allowed_extensions = [".pdf", ".jpg", ".jpeg", ".png"]
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Only PDF, JPG, PNG files allowed")
    
    # Check file size (max 2MB)
    file_content = await file.read()
    if len(file_content) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be under 2MB")
    
    # Save file
    doc_id = str(uuid4())
    filename = f"{forma_id}_{doc_id}{file_ext}"
    file_path = FORMA_UPLOAD_DIR / filename
    
    with open(file_path, "wb") as f:
        f.write(file_content)
    
    file_url = f"/api/uploads/forma/{filename}"
    
    doc_record = {
        "id": doc_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_url": file_url,
        "uploaded_at": datetime.utcnow().isoformat(),
        "uploaded_by": user["user_id"],
        "is_verified": False
    }
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$push": {"documents": doc_record},
            "$set": {"updated_at": datetime.utcnow().isoformat()}
        }
    )
    
    # Add activity log
    await add_activity_log(
        forma_id, ActivityType.DOCUMENT_UPLOADED,
        f"Document uploaded: {document_type}",
        user["user_id"], "broker",
        {"document_type": document_type, "filename": file.filename}
    )
    
    return {
        "message": "Document uploaded successfully",
        "document": doc_record
    }


@router.delete("/applications/{forma_id}/documents/{doc_id}")
async def delete_document(request: Request, forma_id: str, doc_id: str):
    """Delete document from Form A application"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$pull": {"documents": {"id": doc_id}},
            "$set": {"updated_at": datetime.utcnow().isoformat()}
        }
    )
    
    return {"message": "Document deleted successfully"}


# ============== NOC Generation & Signing ==============

@router.post("/applications/{forma_id}/generate-noc")
async def generate_noc(request: Request, forma_id: str):
    """Generate NOC document for Form A"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Generate NOC document record
    noc_id = str(uuid4())
    noc_doc = {
        "id": noc_id,
        "forma_id": forma_id,
        "generated_at": datetime.utcnow().isoformat(),
        "pdf_url": None,  # Will be generated by PDF service
        "owner_signed": False,
        "owner_signature_url": None,
        "owner_signed_at": None,
        "owner_ip_address": None,
        "broker_signed": False,
        "broker_signature_url": None,
        "broker_signed_at": None
    }
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$set": {
                "noc_document": noc_doc,
                "status": FormAStatus.NOC_PENDING.value,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    # Add activity log
    await add_activity_log(
        forma_id, ActivityType.NOC_GENERATED,
        "NOC document generated",
        user["user_id"], "broker"
    )
    
    # Generate owner signing link
    signing_token = secrets.token_urlsafe(32)
    signing_link = f"/forma/sign/{forma_id}?token={signing_token}"
    
    await forma_collection.update_one(
        {"id": forma_id},
        {"$set": {"owner_approval_link": signing_link}}
    )
    
    return {
        "message": "NOC document generated",
        "noc_id": noc_id,
        "owner_signing_link": signing_link
    }


@router.post("/applications/{forma_id}/sign-noc")
async def sign_noc(
    request: Request,
    forma_id: str,
    signature_data: str = Form(...),
    signer_type: str = Form(...)  # broker or owner
):
    """Sign NOC document"""
    user = await get_forma_user(request)
    
    application = await forma_collection.find_one({"id": forma_id})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if not application.get("noc_document"):
        raise HTTPException(status_code=400, detail="NOC not generated yet")
    
    # Save signature image
    sig_id = str(uuid4())
    sig_filename = f"{forma_id}_sig_{signer_type}_{sig_id}.png"
    sig_path = FORMA_UPLOAD_DIR / sig_filename
    
    # Decode base64 signature and save
    import base64
    if signature_data.startswith("data:image"):
        signature_data = signature_data.split(",")[1]
    
    with open(sig_path, "wb") as f:
        f.write(base64.b64decode(signature_data))
    
    sig_url = f"/api/uploads/forma/{sig_filename}"
    
    # Get client IP
    client_ip = request.client.host if request.client else "unknown"
    
    # Update NOC document
    update_fields = {
        "updated_at": datetime.utcnow().isoformat()
    }
    
    if signer_type == "broker":
        update_fields["noc_document.broker_signed"] = True
        update_fields["noc_document.broker_signature_url"] = sig_url
        update_fields["noc_document.broker_signed_at"] = datetime.utcnow().isoformat()
        activity_type = ActivityType.NOC_SIGNED_BROKER
        description = "NOC signed by broker"
    else:
        update_fields["noc_document.owner_signed"] = True
        update_fields["noc_document.owner_signature_url"] = sig_url
        update_fields["noc_document.owner_signed_at"] = datetime.utcnow().isoformat()
        update_fields["noc_document.owner_ip_address"] = client_ip
        activity_type = ActivityType.NOC_SIGNED_OWNER
        description = "NOC signed by owner"
    
    await forma_collection.update_one(
        {"id": forma_id},
        {"$set": update_fields}
    )
    
    # Check if both signed - update status
    updated_app = await forma_collection.find_one({"id": forma_id})
    noc = updated_app.get("noc_document", {})
    
    if noc.get("broker_signed") and noc.get("owner_signed"):
        await forma_collection.update_one(
            {"id": forma_id},
            {"$set": {"status": FormAStatus.READY_FOR_SUBMISSION.value}}
        )
    
    # Add activity log
    performer_id = user["user_id"] if user else "owner"
    await add_activity_log(forma_id, activity_type, description, performer_id, signer_type)
    
    return {"message": f"NOC signed by {signer_type}", "signature_url": sig_url}


# ============== DLD Submission Workflow ==============

@router.post("/applications/{forma_id}/mark-submitted")
async def mark_submitted_to_dld(
    request: Request,
    forma_id: str,
    dld_contract_number: str = Form(...)
):
    """Mark application as submitted to DLD"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$set": {
                "status": FormAStatus.SUBMITTED_TO_DLD.value,
                "dld_contract_number": dld_contract_number,
                "dld_submitted_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    # Add activity log
    await add_activity_log(
        forma_id, ActivityType.SUBMITTED_TO_DLD,
        f"Submitted to DLD - Contract #{dld_contract_number}",
        user["user_id"], "broker",
        {"dld_contract_number": dld_contract_number}
    )
    
    return {"message": "Application marked as submitted to DLD"}


@router.post("/applications/{forma_id}/mark-owner-approved")
async def mark_owner_approved(request: Request, forma_id: str):
    """Mark application as owner approved in DLD"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$set": {
                "status": FormAStatus.ACTIVE.value,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    # Add activity log
    await add_activity_log(
        forma_id, ActivityType.OWNER_APPROVED,
        "Owner approved Form A in DLD",
        user["user_id"], "broker"
    )
    
    return {"message": "Application marked as active"}


# ============== Owner Notifications ==============

@router.post("/applications/{forma_id}/send-owner-notification")
async def send_owner_notification(
    request: Request,
    forma_id: str,
    notification_type: str = Form(...)  # email, whatsapp
):
    """Send notification to owner for approval"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    owner_details = application.get("owner_details", {})
    
    # Create notification record
    notification = {
        "id": str(uuid4()),
        "forma_id": forma_id,
        "recipient_type": "owner",
        "recipient_id": owner_details.get("email"),
        "recipient_email": owner_details.get("email"),
        "recipient_phone": owner_details.get("phone"),
        "notification_type": notification_type,
        "subject": f"Form A Authorization Request - {application.get('property_details', {}).get('building_name', 'Property')}",
        "message": f"Please review and approve the Form A authorization request.",
        "status": NotificationStatus.PENDING.value,
        "created_at": datetime.utcnow().isoformat(),
        "sent_at": None,
        "delivered_at": None,
        "error_message": None
    }
    
    await forma_notifications.insert_one(notification)
    
    # Update application
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$set": {
                "owner_notification_sent": True,
                "owner_notification_sent_at": datetime.utcnow().isoformat(),
                "status": FormAStatus.AWAITING_OWNER_APPROVAL.value,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    # Add activity log
    await add_activity_log(
        forma_id, ActivityType.OWNER_APPROVAL_SENT,
        f"Owner notification sent via {notification_type}",
        user["user_id"], "broker",
        {"notification_type": notification_type}
    )
    
    # TODO: Integrate with actual email/WhatsApp service
    
    return {
        "message": f"Notification sent to owner via {notification_type}",
        "notification_id": notification["id"]
    }


# ============== Dashboard & Stats ==============

@router.get("/dashboard/stats")
async def get_dashboard_stats(request: Request):
    """Get broker dashboard statistics"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    broker_id = user["user_id"]
    
    # Calculate stats
    total = await forma_collection.count_documents({"broker_id": broker_id})
    draft = await forma_collection.count_documents({"broker_id": broker_id, "status": FormAStatus.DRAFT.value})
    pending_noc = await forma_collection.count_documents({"broker_id": broker_id, "status": FormAStatus.NOC_PENDING.value})
    pending_submission = await forma_collection.count_documents({"broker_id": broker_id, "status": FormAStatus.READY_FOR_SUBMISSION.value})
    awaiting_approval = await forma_collection.count_documents({"broker_id": broker_id, "status": FormAStatus.AWAITING_OWNER_APPROVAL.value})
    active = await forma_collection.count_documents({"broker_id": broker_id, "status": FormAStatus.ACTIVE.value})
    expired = await forma_collection.count_documents({"broker_id": broker_id, "status": FormAStatus.EXPIRED.value})
    
    # Expiring soon (within 30 days)
    thirty_days_from_now = (datetime.utcnow() + timedelta(days=30)).isoformat()
    expiring_soon = await forma_collection.count_documents({
        "broker_id": broker_id,
        "status": FormAStatus.ACTIVE.value,
        "contract_expiry_date": {"$lte": thirty_days_from_now}
    })
    
    return {
        "total_applications": total,
        "draft": draft,
        "pending_noc": pending_noc,
        "pending_submission": pending_submission,
        "awaiting_approval": awaiting_approval,
        "active": active,
        "expired": expired,
        "expiring_soon": expiring_soon
    }


# ============== Copy to Clipboard Data ==============

@router.get("/applications/{forma_id}/dld-data")
async def get_dld_copy_data(request: Request, forma_id: str):
    """Get formatted data for copying to DLD portal"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    prop = application.get("property_details", {})
    owner = application.get("owner_details", {})
    financial = application.get("financial_details", {})
    contract = application.get("contract_details", {})
    
    return {
        "dld_portal_url": get_dld_portal_url(),
        "property": {
            "title_deed_number": prop.get("title_deed_number"),
            "title_deed_year": prop.get("title_deed_year"),
            "property_type": prop.get("property_type"),
            "property_number": prop.get("property_number"),
            "building_name": prop.get("building_name"),
            "floor_number": prop.get("floor_number"),
            "size_sqm": prop.get("size_sqm"),
            "is_freehold": prop.get("is_freehold")
        },
        "owner": {
            "full_name": owner.get("full_name"),
            "emirates_id": owner.get("emirates_id"),
            "phone": owner.get("phone"),
            "email": owner.get("email")
        },
        "financial": {
            "asking_price": financial.get("asking_price") if financial else None,
            "commission": financial.get("commission_percentage") if financial else None
        },
        "contract": {
            "start_date": contract.get("contract_start_date") if contract else None,
            "end_date": contract.get("contract_end_date") if contract else None,
            "is_exclusive": contract.get("is_exclusive") if contract else None
        }
    }


# ============== Owner Portal Routes ==============

@router.post("/owner/register")
async def register_owner(owner: OwnerPortalCreate):
    """Register owner for owner portal"""
    existing = await forma_owners.find_one({"email": owner.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    owner_doc = {
        "id": str(uuid4()),
        "email": owner.email,
        "name": owner.name,
        "phone": owner.phone,
        "hashed_password": hash_password(owner.password),
        "is_active": True,
        "created_at": datetime.utcnow().isoformat()
    }
    
    await forma_owners.insert_one(owner_doc)
    
    token = await create_forma_session(
        owner_doc["id"],
        owner_doc["email"],
        "forma_owner",
        owner_doc["name"]
    )
    
    return {
        "message": "Owner registered successfully",
        "access_token": token,
        "token_type": "bearer"
    }


@router.post("/owner/login")
async def login_owner(email: str = Form(...), password: str = Form(...)):
    """Owner portal login"""
    owner = await forma_owners.find_one({"email": email})
    if not owner or not verify_password(password, owner["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = await create_forma_session(
        owner["id"],
        owner["email"],
        "forma_owner",
        owner["name"]
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "owner": {
            "id": owner["id"],
            "email": owner["email"],
            "name": owner["name"]
        }
    }


@router.get("/owner/dashboard")
async def owner_dashboard(request: Request):
    """Get owner dashboard data"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    owner_email = user.get("email")
    
    # Get applications where this owner is involved
    applications = await forma_collection.find(
        {"owner_details.email": owner_email},
        {"_id": 0}
    ).to_list(100)
    
    pending = [a for a in applications if a["status"] in [FormAStatus.NOC_PENDING.value, FormAStatus.AWAITING_OWNER_APPROVAL.value]]
    active = [a for a in applications if a["status"] == FormAStatus.ACTIVE.value]
    expired = [a for a in applications if a["status"] == FormAStatus.EXPIRED.value]
    
    return {
        "stats": {
            "pending_approvals": len(pending),
            "active_authorizations": len(active),
            "expired_authorizations": len(expired),
            "total": len(applications)
        },
        "pending_approvals": pending,
        "active_authorizations": active,
        "history": applications
    }


@router.post("/owner/approve/{forma_id}")
async def owner_approve_forma(request: Request, forma_id: str, action: OwnerApprovalAction):
    """Owner approve/reject Form A"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({
        "id": forma_id,
        "owner_details.email": user.get("email")
    })
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if action.action == "approve":
        new_status = FormAStatus.OWNER_APPROVED.value
        activity_type = ActivityType.OWNER_APPROVED
        description = "Owner approved Form A"
    else:
        new_status = FormAStatus.CANCELLED.value
        activity_type = ActivityType.OWNER_REJECTED
        description = f"Owner rejected Form A: {action.reason or 'No reason provided'}"
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$set": {
                "status": new_status,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    await add_activity_log(forma_id, activity_type, description, user["user_id"], "owner")
    
    return {"message": f"Form A {action.action}d successfully"}


# ============== Owner API Integration ==============

@router.post("/owner/api-keys")
async def create_api_key(request: Request, name: str = Form(...)):
    """Create API key for owner system integration"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    api_key = generate_api_key()
    
    key_doc = {
        "id": str(uuid4()),
        "owner_id": user["user_id"],
        "api_key": api_key,
        "name": name,
        "permissions": ["read"],
        "webhook_url": None,
        "is_active": True,
        "created_at": datetime.utcnow().isoformat(),
        "last_used_at": None
    }
    
    await forma_api_keys.insert_one(key_doc)
    
    return {
        "message": "API key created",
        "api_key": api_key,
        "key_id": key_doc["id"],
        "name": name
    }


@router.get("/owner/api-keys")
async def list_api_keys(request: Request):
    """List owner's API keys"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    keys = await forma_api_keys.find(
        {"owner_id": user["user_id"]},
        {"_id": 0, "api_key": 0}  # Don't expose full key
    ).to_list(100)
    
    return {"api_keys": keys}


@router.delete("/owner/api-keys/{key_id}")
async def revoke_api_key(request: Request, key_id: str):
    """Revoke API key"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    result = await forma_api_keys.delete_one({
        "id": key_id,
        "owner_id": user["user_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="API key not found")
    
    return {"message": "API key revoked"}


# ============== REST API for Owner Systems ==============

async def verify_api_key(api_key: str):
    """Verify API key and return owner info"""
    key_doc = await forma_api_keys.find_one({"api_key": api_key, "is_active": True})
    if not key_doc:
        return None
    
    # Update last used
    await forma_api_keys.update_one(
        {"id": key_doc["id"]},
        {"$set": {"last_used_at": datetime.utcnow().isoformat()}}
    )
    
    return key_doc


@router.get("/api/v1/authorizations")
async def api_list_authorizations(api_key: str = Query(...)):
    """REST API: List all Form A authorizations for owner"""
    key_doc = await verify_api_key(api_key)
    if not key_doc:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    owner = await forma_owners.find_one({"id": key_doc["owner_id"]})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    applications = await forma_collection.find(
        {"owner_details.email": owner["email"]},
        {"_id": 0, "activity_log": 0}
    ).to_list(1000)
    
    return {
        "authorizations": applications,
        "total": len(applications)
    }


@router.get("/api/v1/authorizations/{forma_id}")
async def api_get_authorization(forma_id: str, api_key: str = Query(...)):
    """REST API: Get single authorization details"""
    key_doc = await verify_api_key(api_key)
    if not key_doc:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    owner = await forma_owners.find_one({"id": key_doc["owner_id"]})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    application = await forma_collection.find_one(
        {"id": forma_id, "owner_details.email": owner["email"]},
        {"_id": 0}
    )
    
    if not application:
        raise HTTPException(status_code=404, detail="Authorization not found")
    
    return application


@router.post("/api/v1/authorizations/{forma_id}/approve")
async def api_approve_authorization(forma_id: str, api_key: str = Query(...)):
    """REST API: Approve authorization"""
    key_doc = await verify_api_key(api_key)
    if not key_doc:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    if "write" not in key_doc.get("permissions", []):
        raise HTTPException(status_code=403, detail="Write permission required")
    
    owner = await forma_owners.find_one({"id": key_doc["owner_id"]})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    application = await forma_collection.find_one({
        "id": forma_id,
        "owner_details.email": owner["email"]
    })
    
    if not application:
        raise HTTPException(status_code=404, detail="Authorization not found")
    
    await forma_collection.update_one(
        {"id": forma_id},
        {
            "$set": {
                "status": FormAStatus.OWNER_APPROVED.value,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    await add_activity_log(
        forma_id, ActivityType.OWNER_APPROVED,
        "Owner approved via API",
        key_doc["owner_id"], "owner_api"
    )
    
    return {"message": "Authorization approved", "status": FormAStatus.OWNER_APPROVED.value}


# ============== Payments ==============

@router.post("/payments/create")
async def create_payment(
    request: Request,
    forma_id: str = Form(...),
    amount: float = Form(...)
):
    """Create payment for Form A application"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await forma_collection.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    payment = {
        "id": str(uuid4()),
        "broker_id": user["user_id"],
        "forma_id": forma_id,
        "amount": amount,
        "currency": "AED",
        "status": PaymentStatus.PENDING.value,
        "payment_method": None,
        "transaction_id": None,
        "created_at": datetime.utcnow().isoformat(),
        "completed_at": None
    }
    
    await forma_payments.insert_one(payment)
    
    # TODO: Integrate with Stripe for actual payment
    
    return {
        "payment_id": payment["id"],
        "amount": amount,
        "currency": "AED",
        "status": "pending"
    }


@router.get("/payments")
async def list_payments(request: Request):
    """List broker's payments"""
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    payments = await forma_payments.find(
        {"broker_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"payments": payments}
