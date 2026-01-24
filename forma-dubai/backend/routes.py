"""
Form A Dubai - API Routes (Standalone)
"""

from fastapi import APIRouter, HTTPException, Request, UploadFile, File, Form, Query
from typing import Optional
from datetime import datetime, timedelta
from uuid import uuid4
from pathlib import Path
import secrets
import base64

from models import (
    FormAApplicationCreate, FormAApplicationUpdate, FormAStatus,
    ActivityType, BrokerCreate, BrokerUpdate, OwnerPortalCreate,
    OwnerApprovalAction, PaymentStatus, NotificationStatus
)
from database import db
from auth import get_current_user, hash_password, verify_password, create_session

router = APIRouter()

FORMA_UPLOAD_DIR = Path("/app/forma-dubai/backend/uploads/forma")
FORMA_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

DLD_PORTAL_URL = "https://dubailand.gov.ae/en/MyDLD/#/login"


def generate_api_key():
    return f"fa_{secrets.token_urlsafe(32)}"


async def add_activity_log(forma_id: str, activity_type: ActivityType, description: str,
                           performed_by: str, performed_by_role: str, metadata: dict = None):
    log_entry = {
        "id": str(uuid4()),
        "activity_type": activity_type.value,
        "description": description,
        "performed_by": performed_by,
        "performed_by_role": performed_by_role,
        "timestamp": datetime.utcnow().isoformat(),
        "metadata": metadata or {}
    }
    await db.forma_applications.update_one(
        {"id": forma_id},
        {"$push": {"activity_log": log_entry}, "$set": {"updated_at": datetime.utcnow().isoformat()}}
    )


# ============== Broker Authentication ==============

@router.post("/broker/register")
async def register_broker(broker: BrokerCreate):
    existing = await db.forma_brokers.find_one({"email": broker.email})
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
        "is_verified": False,
        "is_active": True,
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat()
    }
    await db.forma_brokers.insert_one(broker_doc)
    
    token = await create_session(broker_doc["id"], broker_doc["email"], "forma_broker", broker_doc["name"])
    
    return {
        "message": "Broker registered successfully",
        "access_token": token,
        "token_type": "bearer",
        "broker": {"id": broker_doc["id"], "email": broker_doc["email"], "name": broker_doc["name"], "company_name": broker_doc["company_name"]}
    }


@router.post("/broker/login")
async def login_broker(email: str = Form(...), password: str = Form(...)):
    broker = await db.forma_brokers.find_one({"email": email})
    if not broker or not verify_password(password, broker["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not broker.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is deactivated")
    
    token = await create_session(broker["id"], broker["email"], "forma_broker", broker["name"])
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "broker": {"id": broker["id"], "email": broker["email"], "name": broker["name"], "company_name": broker.get("company_name")}
    }


@router.get("/broker/profile")
async def get_broker_profile(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    broker = await db.forma_brokers.find_one({"id": user["user_id"]}, {"_id": 0, "hashed_password": 0})
    if not broker:
        raise HTTPException(status_code=404, detail="Broker not found")
    
    total = await db.forma_applications.count_documents({"broker_id": broker["id"]})
    active = await db.forma_applications.count_documents({"broker_id": broker["id"], "status": FormAStatus.ACTIVE.value})
    
    return {**broker, "total_applications": total, "active_applications": active}


@router.put("/broker/profile")
async def update_broker_profile(request: Request, update: BrokerUpdate):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    update_data = {k: v for k, v in update.dict(exclude_unset=True).items() if v is not None}
    update_data["updated_at"] = datetime.utcnow().isoformat()
    
    await db.forma_brokers.update_one({"id": user["user_id"]}, {"$set": update_data})
    return {"message": "Profile updated successfully"}


# ============== Form A Applications ==============

@router.post("/applications")
async def create_application(request: Request, application: FormAApplicationCreate):
    user = await get_current_user(request)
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
        "contract_expiry_date": None,
        "notes": None
    }
    await db.forma_applications.insert_one(forma_doc)
    
    return {"message": "Application created successfully", "application_id": forma_id, "status": FormAStatus.DRAFT.value}


@router.get("/applications")
async def list_applications(request: Request, status: Optional[str] = None, limit: int = Query(default=50, le=100), skip: int = 0):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    query = {"broker_id": user["user_id"]}
    if status:
        query["status"] = status
    
    total = await db.forma_applications.count_documents(query)
    cursor = db.forma_applications.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    applications = await cursor.to_list(length=limit)
    
    return {"applications": applications, "total": total, "limit": limit}


@router.get("/applications/{forma_id}")
async def get_application(request: Request, forma_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]}, {"_id": 0})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    application["dld_portal_url"] = DLD_PORTAL_URL
    return application


@router.put("/applications/{forma_id}")
async def update_application(request: Request, forma_id: str, update: FormAApplicationUpdate):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    update_doc = {"updated_at": datetime.utcnow().isoformat()}
    if update.property_details:
        update_doc["property_details"] = update.property_details.dict()
    if update.owner_details:
        update_doc["owner_details"] = update.owner_details.dict()
    if update.financial_details:
        update_doc["financial_details"] = update.financial_details.dict()
    if update.contract_details:
        update_doc["contract_details"] = update.contract_details.dict()
        update_doc["contract_expiry_date"] = update.contract_details.contract_end_date
    if update.seller_type:
        update_doc["seller_type"] = update.seller_type.value
    if update.notes is not None:
        update_doc["notes"] = update.notes
    
    await db.forma_applications.update_one({"id": forma_id}, {"$set": update_doc})
    await add_activity_log(forma_id, ActivityType.UPDATED, "Application details updated", user["user_id"], "broker")
    
    return {"message": "Application updated successfully"}


@router.delete("/applications/{forma_id}")
async def delete_application(request: Request, forma_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if application["status"] != FormAStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Only draft applications can be deleted")
    
    await db.forma_applications.delete_one({"id": forma_id})
    return {"message": "Application deleted successfully"}


# ============== Document Management ==============

@router.post("/applications/{forma_id}/documents")
async def upload_document(request: Request, forma_id: str, document_type: str = Form(...), file: UploadFile = File(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    allowed_extensions = [".pdf", ".jpg", ".jpeg", ".png"]
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Only PDF, JPG, PNG files allowed")
    
    file_content = await file.read()
    if len(file_content) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be under 2MB")
    
    doc_id = str(uuid4())
    filename = f"{forma_id}_{doc_id}{file_ext}"
    file_path = FORMA_UPLOAD_DIR / filename
    
    with open(file_path, "wb") as f:
        f.write(file_content)
    
    file_url = f"/uploads/forma/{filename}"
    doc_record = {
        "id": doc_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_url": file_url,
        "uploaded_at": datetime.utcnow().isoformat(),
        "uploaded_by": user["user_id"],
        "is_verified": False
    }
    
    await db.forma_applications.update_one({"id": forma_id}, {"$push": {"documents": doc_record}, "$set": {"updated_at": datetime.utcnow().isoformat()}})
    await add_activity_log(forma_id, ActivityType.DOCUMENT_UPLOADED, f"Document uploaded: {document_type}", user["user_id"], "broker")
    
    return {"message": "Document uploaded successfully", "document": doc_record}


@router.delete("/applications/{forma_id}/documents/{doc_id}")
async def delete_document(request: Request, forma_id: str, doc_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    await db.forma_applications.update_one({"id": forma_id}, {"$pull": {"documents": {"id": doc_id}}, "$set": {"updated_at": datetime.utcnow().isoformat()}})
    return {"message": "Document deleted successfully"}


# ============== NOC Generation & Signing ==============

@router.post("/applications/{forma_id}/generate-noc")
async def generate_noc(request: Request, forma_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    noc_id = str(uuid4())
    signing_token = secrets.token_urlsafe(32)
    
    noc_doc = {
        "id": noc_id,
        "forma_id": forma_id,
        "generated_at": datetime.utcnow().isoformat(),
        "pdf_url": None,
        "owner_signed": False,
        "owner_signature_url": None,
        "broker_signed": False,
        "broker_signature_url": None
    }
    
    await db.forma_applications.update_one(
        {"id": forma_id},
        {"$set": {"noc_document": noc_doc, "status": FormAStatus.NOC_PENDING.value, "owner_approval_link": f"/sign/{forma_id}?token={signing_token}", "updated_at": datetime.utcnow().isoformat()}}
    )
    
    await add_activity_log(forma_id, ActivityType.NOC_GENERATED, "NOC document generated", user["user_id"], "broker")
    
    return {"message": "NOC document generated", "noc_id": noc_id, "owner_signing_link": f"/sign/{forma_id}?token={signing_token}"}


@router.post("/applications/{forma_id}/sign-noc")
async def sign_noc(request: Request, forma_id: str, signature_data: str = Form(...), signer_type: str = Form(...)):
    application = await db.forma_applications.find_one({"id": forma_id})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if not application.get("noc_document"):
        raise HTTPException(status_code=400, detail="NOC not generated yet")
    
    sig_id = str(uuid4())
    sig_filename = f"{forma_id}_sig_{signer_type}_{sig_id}.png"
    sig_path = FORMA_UPLOAD_DIR / sig_filename
    
    if signature_data.startswith("data:image"):
        signature_data = signature_data.split(",")[1]
    
    with open(sig_path, "wb") as f:
        f.write(base64.b64decode(signature_data))
    
    sig_url = f"/uploads/forma/{sig_filename}"
    update_fields = {"updated_at": datetime.utcnow().isoformat()}
    
    if signer_type == "broker":
        update_fields["noc_document.broker_signed"] = True
        update_fields["noc_document.broker_signature_url"] = sig_url
        update_fields["noc_document.broker_signed_at"] = datetime.utcnow().isoformat()
    else:
        update_fields["noc_document.owner_signed"] = True
        update_fields["noc_document.owner_signature_url"] = sig_url
        update_fields["noc_document.owner_signed_at"] = datetime.utcnow().isoformat()
    
    await db.forma_applications.update_one({"id": forma_id}, {"$set": update_fields})
    
    updated_app = await db.forma_applications.find_one({"id": forma_id})
    noc = updated_app.get("noc_document", {})
    
    if noc.get("broker_signed") and noc.get("owner_signed"):
        await db.forma_applications.update_one({"id": forma_id}, {"$set": {"status": FormAStatus.READY_FOR_SUBMISSION.value}})
    
    return {"message": f"NOC signed by {signer_type}", "signature_url": sig_url}


# ============== DLD Workflow ==============

@router.post("/applications/{forma_id}/mark-submitted")
async def mark_submitted_to_dld(request: Request, forma_id: str, dld_contract_number: str = Form(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    await db.forma_applications.update_one(
        {"id": forma_id, "broker_id": user["user_id"]},
        {"$set": {"status": FormAStatus.SUBMITTED_TO_DLD.value, "dld_contract_number": dld_contract_number, "dld_submitted_at": datetime.utcnow().isoformat(), "updated_at": datetime.utcnow().isoformat()}}
    )
    
    await add_activity_log(forma_id, ActivityType.SUBMITTED_TO_DLD, f"Submitted to DLD - Contract #{dld_contract_number}", user["user_id"], "broker")
    return {"message": "Application marked as submitted to DLD"}


@router.post("/applications/{forma_id}/mark-owner-approved")
async def mark_owner_approved(request: Request, forma_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    await db.forma_applications.update_one({"id": forma_id, "broker_id": user["user_id"]}, {"$set": {"status": FormAStatus.ACTIVE.value, "updated_at": datetime.utcnow().isoformat()}})
    await add_activity_log(forma_id, ActivityType.OWNER_APPROVED, "Owner approved Form A in DLD", user["user_id"], "broker")
    
    return {"message": "Application marked as active"}


@router.post("/applications/{forma_id}/send-owner-notification")
async def send_owner_notification(request: Request, forma_id: str, notification_type: str = Form(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    owner_details = application.get("owner_details", {})
    notification = {
        "id": str(uuid4()),
        "forma_id": forma_id,
        "recipient_type": "owner",
        "recipient_email": owner_details.get("email"),
        "recipient_phone": owner_details.get("phone"),
        "notification_type": notification_type,
        "subject": f"Form A Authorization Request",
        "message": "Please review and approve the Form A authorization request.",
        "status": NotificationStatus.PENDING.value,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.forma_notifications.insert_one(notification)
    
    await db.forma_applications.update_one(
        {"id": forma_id},
        {"$set": {"owner_notification_sent": True, "owner_notification_sent_at": datetime.utcnow().isoformat(), "status": FormAStatus.AWAITING_OWNER_APPROVAL.value, "updated_at": datetime.utcnow().isoformat()}}
    )
    
    await add_activity_log(forma_id, ActivityType.OWNER_APPROVAL_SENT, f"Owner notification sent via {notification_type}", user["user_id"], "broker")
    
    return {"message": f"Notification sent to owner via {notification_type}", "notification_id": notification["id"]}


# ============== Dashboard & Stats ==============

@router.get("/dashboard/stats")
async def get_dashboard_stats(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    broker_id = user["user_id"]
    
    total = await db.forma_applications.count_documents({"broker_id": broker_id})
    draft = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.DRAFT.value})
    pending_noc = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.NOC_PENDING.value})
    pending_submission = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.READY_FOR_SUBMISSION.value})
    awaiting_approval = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.AWAITING_OWNER_APPROVAL.value})
    active = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.ACTIVE.value})
    expired = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.EXPIRED.value})
    
    thirty_days = (datetime.utcnow() + timedelta(days=30)).isoformat()
    expiring_soon = await db.forma_applications.count_documents({"broker_id": broker_id, "status": FormAStatus.ACTIVE.value, "contract_expiry_date": {"$lte": thirty_days}})
    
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


@router.get("/applications/{forma_id}/dld-data")
async def get_dld_copy_data(request: Request, forma_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "broker_id": user["user_id"]})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    prop = application.get("property_details", {})
    owner = application.get("owner_details", {})
    financial = application.get("financial_details", {})
    contract = application.get("contract_details", {})
    
    return {
        "dld_portal_url": DLD_PORTAL_URL,
        "property": {
            "title_deed_number": prop.get("title_deed_number"),
            "title_deed_year": prop.get("title_deed_year"),
            "property_type": prop.get("property_type"),
            "building_name": prop.get("building_name"),
            "size_sqm": prop.get("size_sqm")
        },
        "owner": {
            "full_name": owner.get("full_name"),
            "emirates_id": owner.get("emirates_id"),
            "phone": owner.get("phone"),
            "email": owner.get("email")
        },
        "financial": {"asking_price": financial.get("asking_price") if financial else None},
        "contract": {"start_date": contract.get("contract_start_date") if contract else None, "end_date": contract.get("contract_end_date") if contract else None}
    }


# ============== Owner Portal ==============

@router.post("/owner/register")
async def register_owner(owner: OwnerPortalCreate):
    existing = await db.forma_owners.find_one({"email": owner.email})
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
    await db.forma_owners.insert_one(owner_doc)
    
    token = await create_session(owner_doc["id"], owner_doc["email"], "forma_owner", owner_doc["name"])
    
    return {"message": "Owner registered successfully", "access_token": token, "token_type": "bearer"}


@router.post("/owner/login")
async def login_owner(email: str = Form(...), password: str = Form(...)):
    owner = await db.forma_owners.find_one({"email": email})
    if not owner or not verify_password(password, owner["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = await create_session(owner["id"], owner["email"], "forma_owner", owner["name"])
    
    return {"access_token": token, "token_type": "bearer", "owner": {"id": owner["id"], "email": owner["email"], "name": owner["name"]}}


@router.get("/owner/dashboard")
async def owner_dashboard(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    applications = await db.forma_applications.find({"owner_details.email": user.get("email")}, {"_id": 0}).to_list(100)
    
    pending = [a for a in applications if a["status"] in [FormAStatus.NOC_PENDING.value, FormAStatus.AWAITING_OWNER_APPROVAL.value]]
    active = [a for a in applications if a["status"] == FormAStatus.ACTIVE.value]
    expired = [a for a in applications if a["status"] == FormAStatus.EXPIRED.value]
    
    return {
        "stats": {"pending_approvals": len(pending), "active_authorizations": len(active), "expired_authorizations": len(expired), "total": len(applications)},
        "pending_approvals": pending,
        "active_authorizations": active,
        "history": applications
    }


@router.post("/owner/approve/{forma_id}")
async def owner_approve_forma(request: Request, forma_id: str, action: OwnerApprovalAction):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    application = await db.forma_applications.find_one({"id": forma_id, "owner_details.email": user.get("email")})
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
    
    await db.forma_applications.update_one({"id": forma_id}, {"$set": {"status": new_status, "updated_at": datetime.utcnow().isoformat()}})
    await add_activity_log(forma_id, activity_type, description, user["user_id"], "owner")
    
    return {"message": f"Form A {action.action}d successfully"}


# ============== Owner API Keys ==============

@router.post("/owner/api-keys")
async def create_api_key_endpoint(request: Request, name: str = Form(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    api_key = generate_api_key()
    key_doc = {
        "id": str(uuid4()),
        "owner_id": user["user_id"],
        "api_key": api_key,
        "name": name,
        "permissions": ["read"],
        "is_active": True,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.forma_api_keys.insert_one(key_doc)
    
    return {"message": "API key created", "api_key": api_key, "key_id": key_doc["id"], "name": name}


@router.get("/owner/api-keys")
async def list_api_keys(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    keys = await db.forma_api_keys.find({"owner_id": user["user_id"]}, {"_id": 0, "api_key": 0}).to_list(100)
    return {"api_keys": keys}


@router.delete("/owner/api-keys/{key_id}")
async def revoke_api_key(request: Request, key_id: str):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    result = await db.forma_api_keys.delete_one({"id": key_id, "owner_id": user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="API key not found")
    
    return {"message": "API key revoked"}


# ============== REST API for Owner Systems ==============

async def verify_api_key(api_key: str):
    key_doc = await db.forma_api_keys.find_one({"api_key": api_key, "is_active": True})
    if key_doc:
        await db.forma_api_keys.update_one({"id": key_doc["id"]}, {"$set": {"last_used_at": datetime.utcnow().isoformat()}})
    return key_doc


@router.get("/api/v1/authorizations")
async def api_list_authorizations(api_key: str = Query(...)):
    key_doc = await verify_api_key(api_key)
    if not key_doc:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    owner = await db.forma_owners.find_one({"id": key_doc["owner_id"]})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    applications = await db.forma_applications.find({"owner_details.email": owner["email"]}, {"_id": 0, "activity_log": 0}).to_list(1000)
    return {"authorizations": applications, "total": len(applications)}


@router.get("/api/v1/authorizations/{forma_id}")
async def api_get_authorization(forma_id: str, api_key: str = Query(...)):
    key_doc = await verify_api_key(api_key)
    if not key_doc:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    owner = await db.forma_owners.find_one({"id": key_doc["owner_id"]})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    application = await db.forma_applications.find_one({"id": forma_id, "owner_details.email": owner["email"]}, {"_id": 0})
    if not application:
        raise HTTPException(status_code=404, detail="Authorization not found")
    
    return application


@router.post("/api/v1/authorizations/{forma_id}/approve")
async def api_approve_authorization(forma_id: str, api_key: str = Query(...)):
    key_doc = await verify_api_key(api_key)
    if not key_doc:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    if "write" not in key_doc.get("permissions", []):
        raise HTTPException(status_code=403, detail="Write permission required")
    
    owner = await db.forma_owners.find_one({"id": key_doc["owner_id"]})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    application = await db.forma_applications.find_one({"id": forma_id, "owner_details.email": owner["email"]})
    if not application:
        raise HTTPException(status_code=404, detail="Authorization not found")
    
    await db.forma_applications.update_one({"id": forma_id}, {"$set": {"status": FormAStatus.OWNER_APPROVED.value, "updated_at": datetime.utcnow().isoformat()}})
    await add_activity_log(forma_id, ActivityType.OWNER_APPROVED, "Owner approved via API", key_doc["owner_id"], "owner_api")
    
    return {"message": "Authorization approved", "status": FormAStatus.OWNER_APPROVED.value}


# ============== Payments ==============

@router.post("/payments/create")
async def create_payment(request: Request, forma_id: str = Form(...), amount: float = Form(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    payment = {
        "id": str(uuid4()),
        "broker_id": user["user_id"],
        "forma_id": forma_id,
        "amount": amount,
        "currency": "AED",
        "status": PaymentStatus.PENDING.value,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.forma_payments.insert_one(payment)
    
    return {"payment_id": payment["id"], "amount": amount, "currency": "AED", "status": "pending"}


@router.get("/payments")
async def list_payments(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    payments = await db.forma_payments.find({"broker_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"payments": payments}
