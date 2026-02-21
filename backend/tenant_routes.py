"""
Tenant Management and Lease Routes
"""

from fastapi import APIRouter, HTTPException, Request, Query
from typing import List, Optional
from datetime import datetime, date, timedelta
from bson import ObjectId
import uuid

from tenant_models import (
    TenantCreate, TenantUpdate, TenantResponse, TenantStatus,
    LeaseCreate, LeaseUpdate, LeaseResponse, LeaseStatus,
    LeaseGenerateRequest, LeaseSignRequest,
    NotificationCreate, NotificationResponse, NotificationType
)
from lease_service import lease_generation_service
from auth_routes import get_current_user
from auth_models import UserRole
from database import db, properties_collection

router = APIRouter(prefix="/property-management", tags=["property-management"])

# Collections
tenants_collection = db.tenants
leases_collection = db.leases
notifications_collection = db.notifications


# Helper to verify landlord/agent access
async def verify_landlord_access(request: Request):
    """Verify user is a landlord (seller/agent/admin)"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    allowed_roles = [UserRole.SELLER.value, UserRole.AGENT.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(
            status_code=403,
            detail="Only Sellers, Agents, or Admins can access property management"
        )
    return user


def serialize_doc(doc):
    """Serialize MongoDB document"""
    if doc:
        doc["id"] = str(doc.pop("_id"))
        # Convert date objects to strings
        for key, value in doc.items():
            if isinstance(value, (datetime, date)):
                doc[key] = value.isoformat() if isinstance(value, datetime) else str(value)
    return doc


# ==================== TENANT ENDPOINTS ====================

@router.get("/tenants", response_model=List[dict])
async def get_tenants(
    request: Request,
    status: Optional[TenantStatus] = None,
    search: Optional[str] = None
):
    """Get all tenants for the current landlord"""
    user = await verify_landlord_access(request)
    
    query = {"created_by": user["user_id"]}
    
    if status:
        query["status"] = status.value
    
    if search:
        query["$or"] = [
            {"first_name": {"$regex": search, "$options": "i"}},
            {"last_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    
    tenants = await tenants_collection.find(query).sort("created_at", -1).to_list(100)
    return [serialize_doc(t) for t in tenants]


@router.get("/tenants/{tenant_id}")
async def get_tenant(request: Request, tenant_id: str):
    """Get a specific tenant"""
    user = await verify_landlord_access(request)
    
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(tenant_id) if ObjectId.is_valid(tenant_id) else tenant_id,
        "created_by": user["user_id"]
    })
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    return serialize_doc(tenant)


@router.post("/tenants")
async def create_tenant(request: Request, tenant_data: TenantCreate):
    """Create a new tenant"""
    user = await verify_landlord_access(request)
    
    # Check if tenant with same email already exists for this landlord
    existing = await tenants_collection.find_one({
        "email": tenant_data.email,
        "created_by": user["user_id"]
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Tenant with this email already exists")
    
    tenant_doc = {
        **tenant_data.dict(),
        "status": TenantStatus.ACTIVE.value,
        "created_by": user["user_id"],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await tenants_collection.insert_one(tenant_doc)
    tenant_doc["_id"] = result.inserted_id
    
    # Create notification
    await create_notification(
        user["user_id"],
        NotificationType.NEW_TENANT,
        "New Tenant Added",
        f"Tenant {tenant_data.first_name} {tenant_data.last_name} has been added.",
        str(result.inserted_id)
    )
    
    return serialize_doc(tenant_doc)


@router.put("/tenants/{tenant_id}")
async def update_tenant(request: Request, tenant_id: str, tenant_data: TenantUpdate):
    """Update a tenant"""
    user = await verify_landlord_access(request)
    
    update_data = {k: v for k, v in tenant_data.dict(exclude_unset=True).items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    result = await tenants_collection.update_one(
        {
            "_id": ObjectId(tenant_id) if ObjectId.is_valid(tenant_id) else tenant_id,
            "created_by": user["user_id"]
        },
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    tenant = await tenants_collection.find_one({"_id": ObjectId(tenant_id)})
    return serialize_doc(tenant)


@router.delete("/tenants/{tenant_id}")
async def delete_tenant(request: Request, tenant_id: str):
    """Delete a tenant"""
    user = await verify_landlord_access(request)
    
    # Check if tenant has active leases
    active_lease = await leases_collection.find_one({
        "tenant_id": tenant_id,
        "status": {"$in": [LeaseStatus.ACTIVE.value, LeaseStatus.PENDING_SIGNATURE.value]}
    })
    
    if active_lease:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete tenant with active or pending leases"
        )
    
    result = await tenants_collection.delete_one({
        "_id": ObjectId(tenant_id) if ObjectId.is_valid(tenant_id) else tenant_id,
        "created_by": user["user_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    return {"message": "Tenant deleted successfully"}


# ==================== LEASE ENDPOINTS ====================

@router.get("/leases")
async def get_leases(
    request: Request,
    status: Optional[LeaseStatus] = None,
    property_id: Optional[str] = None,
    tenant_id: Optional[str] = None
):
    """Get all leases for the current landlord"""
    user = await verify_landlord_access(request)
    
    query = {"landlord_id": user["user_id"]}
    
    if status:
        query["status"] = status.value
    if property_id:
        query["property_id"] = property_id
    if tenant_id:
        query["tenant_id"] = tenant_id
    
    leases = await leases_collection.find(query).sort("created_at", -1).to_list(100)
    
    # Enrich with property and tenant data
    enriched_leases = []
    for lease in leases:
        lease = serialize_doc(lease)
        
        # Get property info
        if lease.get("property_id") and ObjectId.is_valid(lease["property_id"]):
            prop = await properties_collection.find_one({"_id": ObjectId(lease["property_id"])})
            if prop:
                lease["property"] = {
                    "title": prop.get("title"),
                    "address": f"{prop.get('location', {}).get('address', '')}, {prop.get('location', {}).get('area', '')}",
                    "type": prop.get("property_type")
                }
        
        # Get tenant info
        tenant = await tenants_collection.find_one({"_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease["tenant_id"]) else lease["tenant_id"]})
        if tenant:
            lease["tenant"] = {
                "name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}",
                "email": tenant.get("email"),
                "phone": tenant.get("phone")
            }
        
        enriched_leases.append(lease)
    
    return enriched_leases


@router.get("/leases/{lease_id}")
async def get_lease(request: Request, lease_id: str):
    """Get a specific lease with full details"""
    user = await verify_landlord_access(request)
    
    lease = await leases_collection.find_one({
        "_id": ObjectId(lease_id) if ObjectId.is_valid(lease_id) else lease_id,
        "landlord_id": user["user_id"]
    })
    
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    
    lease = serialize_doc(lease)
    
    # Get full property info
    if lease.get("property_id") and ObjectId.is_valid(lease["property_id"]):
        prop = await properties_collection.find_one({"_id": ObjectId(lease["property_id"])})
        if prop:
            prop["_id"] = str(prop["_id"])
            lease["property"] = prop
    
    # Get full tenant info
    tenant = await tenants_collection.find_one({"_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease["tenant_id"]) else lease["tenant_id"]})
    if tenant:
        lease["tenant"] = serialize_doc(tenant)
    
    # Regenerate the lease document HTML with signatures if they exist
    if lease.get("landlord_signature") or lease.get("tenant_signature"):
        lease_data = {
            "property": lease.get("property", {}),
            "tenant": lease.get("tenant", {}),
            "landlord": {
                "name": user.get("name", "Landlord"),
                "email": user.get("email"),
                "phone": user.get("phone", "")
            },
            "start_date": str(lease.get("start_date", ""))[:10],
            "end_date": str(lease.get("end_date", ""))[:10],
            "monthly_rent": lease.get("monthly_rent", 0),
            "security_deposit": lease.get("security_deposit", 0),
            "payment_day": lease.get("payment_day", 1),
            "utilities_included": lease.get("utilities_included", []),
            "pets_allowed": lease.get("pets_allowed", False),
            "parking_included": lease.get("parking_included", False),
            "furnished": lease.get("furnished", False),
            "custom_terms": lease.get("custom_terms", "")
        }
        lease["lease_document"] = await lease_generation_service.generate_lease(
            lease_data, 
            lease.get("landlord_signature"), 
            lease.get("tenant_signature")
        )
    
    return lease


@router.post("/leases/generate")
async def generate_lease(request: Request, data: LeaseGenerateRequest):
    """Generate a lease agreement using AI"""
    user = await verify_landlord_access(request)
    
    # Verify property ownership
    if not ObjectId.is_valid(data.property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(data.property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Verify property is for rent or belongs to user
    if property_data.get("listed_by") != user["user_id"] and user["role"] != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="You can only create leases for your own properties")
    
    # Verify tenant exists and belongs to user
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(data.tenant_id) if ObjectId.is_valid(data.tenant_id) else data.tenant_id,
        "created_by": user["user_id"]
    })
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Prepare data for lease generation
    lease_data = {
        "property": {
            "location": property_data.get("location", {}),
            "property_type": property_data.get("property_type"),
            "bedrooms": property_data.get("bedrooms"),
            "bathrooms": property_data.get("bathrooms"),
            "area": property_data.get("area")
        },
        "tenant": {
            "first_name": tenant.get("first_name"),
            "last_name": tenant.get("last_name"),
            "email": tenant.get("email"),
            "phone": tenant.get("phone"),
            "emirates_id": tenant.get("emirates_id"),
            "passport_number": tenant.get("passport_number")
        },
        "landlord": {
            "name": user.get("name", "Landlord"),
            "email": user.get("email"),
            "phone": user.get("phone", "")
        },
        "start_date": str(data.start_date),
        "end_date": str(data.end_date),
        "monthly_rent": data.monthly_rent,
        "security_deposit": data.security_deposit,
        "payment_day": data.payment_day,
        "utilities_included": data.utilities_included,
        "pets_allowed": data.pets_allowed,
        "parking_included": data.parking_included,
        "furnished": data.furnished,
        "custom_terms": data.custom_terms
    }
    
    # Generate lease document using AI
    lease_document = await lease_generation_service.generate_lease(lease_data)
    
    # Create lease record
    lease_doc = {
        "property_id": data.property_id,
        "tenant_id": data.tenant_id,
        "landlord_id": user["user_id"],
        "start_date": datetime.combine(data.start_date, datetime.min.time()),
        "end_date": datetime.combine(data.end_date, datetime.min.time()),
        "monthly_rent": data.monthly_rent,
        "security_deposit": data.security_deposit,
        "payment_day": data.payment_day,
        "utilities_included": data.utilities_included,
        "pets_allowed": data.pets_allowed,
        "parking_included": data.parking_included,
        "furnished": data.furnished,
        "lease_document": lease_document,
        "status": LeaseStatus.DRAFT.value,
        "landlord_signature": None,
        "landlord_signed_at": None,
        "tenant_signature": None,
        "tenant_signed_at": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await leases_collection.insert_one(lease_doc)
    lease_doc["_id"] = result.inserted_id
    
    return {
        "success": True,
        "lease": serialize_doc(lease_doc),
        "message": "Lease agreement generated successfully"
    }


@router.post("/leases/{lease_id}/sign")
async def sign_lease(request: Request, lease_id: str, sign_data: LeaseSignRequest):
    """Sign a lease agreement"""
    user = await verify_landlord_access(request)
    
    lease = await leases_collection.find_one({
        "_id": ObjectId(lease_id) if ObjectId.is_valid(lease_id) else lease_id
    })
    
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    
    # Verify user can sign
    if sign_data.signer_type == "landlord":
        if lease["landlord_id"] != user["user_id"] and user["role"] != UserRole.ADMIN.value:
            raise HTTPException(status_code=403, detail="Not authorized to sign as landlord")
        
        update_data = {
            "landlord_signature": sign_data.signature_data,
            "landlord_signed_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
    else:  # tenant
        # For now, landlord can sign on behalf of tenant (in-person signing)
        if lease["landlord_id"] != user["user_id"] and user["role"] != UserRole.ADMIN.value:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        update_data = {
            "tenant_signature": sign_data.signature_data,
            "tenant_signed_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
    
    await leases_collection.update_one(
        {"_id": ObjectId(lease_id)},
        {"$set": update_data}
    )
    
    # Check if both parties have signed
    updated_lease = await leases_collection.find_one({"_id": ObjectId(lease_id)})
    
    if updated_lease.get("landlord_signature") and updated_lease.get("tenant_signature"):
        # Both signed - activate lease
        await leases_collection.update_one(
            {"_id": ObjectId(lease_id)},
            {"$set": {"status": LeaseStatus.ACTIVE.value}}
        )
        
        # Create notification
        await create_notification(
            user["user_id"],
            NotificationType.LEASE_SIGNED,
            "Lease Activated",
            "The lease agreement has been signed by both parties and is now active.",
            lease_id
        )
    elif updated_lease.get("landlord_signature") or updated_lease.get("tenant_signature"):
        # One party signed - update to pending
        await leases_collection.update_one(
            {"_id": ObjectId(lease_id)},
            {"$set": {"status": LeaseStatus.PENDING_SIGNATURE.value}}
        )
    
    return {
        "success": True,
        "message": f"{sign_data.signer_type.capitalize()} signature recorded",
        "status": updated_lease.get("status")
    }


@router.put("/leases/{lease_id}/status")
async def update_lease_status(request: Request, lease_id: str, status: LeaseStatus):
    """Update lease status"""
    user = await verify_landlord_access(request)
    
    result = await leases_collection.update_one(
        {
            "_id": ObjectId(lease_id) if ObjectId.is_valid(lease_id) else lease_id,
            "landlord_id": user["user_id"]
        },
        {"$set": {"status": status.value, "updated_at": datetime.utcnow()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Lease not found")
    
    return {"success": True, "message": f"Lease status updated to {status.value}"}


# ==================== RENTAL PROPERTIES ====================

@router.get("/rental-properties")
async def get_rental_properties(request: Request):
    """Get all rental properties owned by the current user"""
    user = await verify_landlord_access(request)
    
    query = {
        "type": "rent",
        "$or": [
            {"listed_by": user["user_id"]},
            {"agent.email": user.get("email")}
        ]
    }
    
    # Admin can see all rental properties
    if user["role"] == UserRole.ADMIN.value:
        query = {"type": "rent"}
    
    properties = await properties_collection.find(query).to_list(100)
    
    # Add lease info to each property
    for prop in properties:
        prop["_id"] = str(prop["_id"])
        
        # Get active lease for this property
        active_lease = await leases_collection.find_one({
            "property_id": str(prop["_id"]),
            "status": LeaseStatus.ACTIVE.value
        })
        
        if active_lease:
            tenant = await tenants_collection.find_one({"_id": ObjectId(active_lease["tenant_id"]) if ObjectId.is_valid(active_lease["tenant_id"]) else active_lease["tenant_id"]})
            prop["current_lease"] = {
                "id": str(active_lease["_id"]),
                "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Unknown",
                "end_date": active_lease["end_date"].isoformat() if active_lease.get("end_date") else None,
                "monthly_rent": active_lease.get("monthly_rent")
            }
        else:
            prop["current_lease"] = None
    
    return properties


# ==================== NOTIFICATIONS ====================

async def create_notification(user_id: str, notif_type: NotificationType, title: str, message: str, related_id: str = None):
    """Create a notification"""
    notif_doc = {
        "user_id": user_id,
        "type": notif_type.value,
        "title": title,
        "message": message,
        "related_id": related_id,
        "read": False,
        "created_at": datetime.utcnow()
    }
    await notifications_collection.insert_one(notif_doc)


@router.get("/notifications")
async def get_notifications(request: Request, unread_only: bool = False):
    """Get notifications for the current user"""
    user = await verify_landlord_access(request)
    
    query = {"user_id": user["user_id"]}
    if unread_only:
        query["read"] = False
    
    notifications = await notifications_collection.find(query).sort("created_at", -1).to_list(50)
    return [serialize_doc(n) for n in notifications]


@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(request: Request, notification_id: str):
    """Mark a notification as read"""
    user = await verify_landlord_access(request)
    
    await notifications_collection.update_one(
        {
            "_id": ObjectId(notification_id) if ObjectId.is_valid(notification_id) else notification_id,
            "user_id": user["user_id"]
        },
        {"$set": {"read": True}}
    )
    
    return {"success": True}


@router.put("/notifications/mark-all-read")
async def mark_all_notifications_read(request: Request):
    """Mark all notifications as read"""
    user = await verify_landlord_access(request)
    
    await notifications_collection.update_many(
        {"user_id": user["user_id"], "read": False},
        {"$set": {"read": True}}
    )
    
    return {"success": True}


# ==================== DASHBOARD STATS ====================

@router.get("/dashboard-stats")
async def get_dashboard_stats(request: Request):
    """Get dashboard statistics for property management"""
    user = await verify_landlord_access(request)
    
    user_id = user["user_id"]
    
    # Count tenants
    total_tenants = await tenants_collection.count_documents({"created_by": user_id})
    active_tenants = await tenants_collection.count_documents({"created_by": user_id, "status": TenantStatus.ACTIVE.value})
    
    # Count leases
    total_leases = await leases_collection.count_documents({"landlord_id": user_id})
    active_leases = await leases_collection.count_documents({"landlord_id": user_id, "status": LeaseStatus.ACTIVE.value})
    pending_leases = await leases_collection.count_documents({"landlord_id": user_id, "status": LeaseStatus.PENDING_SIGNATURE.value})
    
    # Count rental properties
    rental_properties = await properties_collection.count_documents({
        "type": "rent",
        "listed_by": user_id
    })
    
    # Leases expiring soon (within 30 days)
    thirty_days_later = datetime.utcnow() + timedelta(days=30)
    expiring_soon = await leases_collection.count_documents({
        "landlord_id": user_id,
        "status": LeaseStatus.ACTIVE.value,
        "end_date": {"$lte": thirty_days_later, "$gte": datetime.utcnow()}
    })
    
    # Unread notifications
    unread_notifications = await notifications_collection.count_documents({
        "user_id": user_id,
        "read": False
    })
    
    # Calculate total monthly income from active leases
    active_leases_list = await leases_collection.find({
        "landlord_id": user_id,
        "status": LeaseStatus.ACTIVE.value
    }).to_list(100)
    
    total_monthly_income = sum(lease.get("monthly_rent", 0) for lease in active_leases_list)
    
    return {
        "tenants": {
            "total": total_tenants,
            "active": active_tenants
        },
        "leases": {
            "total": total_leases,
            "active": active_leases,
            "pending": pending_leases,
            "expiring_soon": expiring_soon
        },
        "properties": {
            "rental": rental_properties
        },
        "income": {
            "monthly": total_monthly_income
        },
        "notifications": {
            "unread": unread_notifications
        }
    }


# ==================== TENANT VERIFICATION ====================

@router.put("/tenants/{tenant_id}/verification")
async def update_tenant_verification(request: Request, tenant_id: str, verification_data: dict):
    """Update tenant verification status"""
    user = await verify_landlord_access(request)
    
    # Get tenant
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(tenant_id) if ObjectId.is_valid(tenant_id) else tenant_id,
        "created_by": user["user_id"]
    })
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Update verification status
    current_verification = tenant.get("verification_status", {})
    updated_verification = {
        **current_verification,
        **verification_data,
        "last_updated": datetime.utcnow().isoformat(),
        "verified_by": user["user_id"]
    }
    
    # Check if all verifications are complete
    all_verified = all([
        updated_verification.get("emirates_id_verified", False),
        updated_verification.get("passport_verified", False),
        updated_verification.get("employment_verified", False)
    ])
    
    # Update tenant status based on verification
    new_status = TenantStatus.ACTIVE.value if all_verified else TenantStatus.PENDING.value
    
    await tenants_collection.update_one(
        {"_id": ObjectId(tenant_id)},
        {
            "$set": {
                "verification_status": updated_verification,
                "status": new_status,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    if all_verified:
        await create_notification(
            user["user_id"],
            NotificationType.NEW_TENANT,
            "Tenant Verified",
            f"Tenant verification completed. You can now create a lease agreement.",
            tenant_id
        )
    
    return {
        "success": True,
        "verification_status": updated_verification,
        "tenant_status": new_status,
        "message": "Tenant verified successfully. Ready for lease creation." if all_verified else "Verification updated."
    }


@router.get("/tenants/{tenant_id}/verification")
async def get_tenant_verification(request: Request, tenant_id: str):
    """Get tenant verification status"""
    user = await verify_landlord_access(request)
    
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(tenant_id) if ObjectId.is_valid(tenant_id) else tenant_id,
        "created_by": user["user_id"]
    })
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    verification = tenant.get("verification_status", {
        "emirates_id_verified": False,
        "passport_verified": False,
        "employment_verified": False,
        "references_verified": False
    })
    
    return {
        "tenant_id": tenant_id,
        "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}",
        "verification_status": verification,
        "is_fully_verified": all([
            verification.get("emirates_id_verified", False),
            verification.get("passport_verified", False),
            verification.get("employment_verified", False)
        ])
    }


# ==================== SEND LEASE TO TENANT ====================

@router.post("/leases/{lease_id}/send")
async def send_lease_to_tenant(request: Request, lease_id: str):
    """Send lease agreement to tenant for review and signature"""
    user = await verify_landlord_access(request)
    
    # Get lease with tenant info
    lease = await leases_collection.find_one({
        "_id": ObjectId(lease_id) if ObjectId.is_valid(lease_id) else lease_id,
        "landlord_id": user["user_id"]
    })
    
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    
    # Get tenant
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease["tenant_id"]) else lease["tenant_id"]
    })
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Get property
    property_data = await properties_collection.find_one({"_id": ObjectId(lease["property_id"])})
    property_title = property_data.get("title", "Property") if property_data else "Property"
    
    # Update lease status to sent/pending signature
    await leases_collection.update_one(
        {"_id": ObjectId(lease_id)},
        {
            "$set": {
                "status": LeaseStatus.PENDING_SIGNATURE.value,
                "sent_at": datetime.utcnow(),
                "sent_by": user["user_id"],
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    # Create notification for landlord
    await create_notification(
        user["user_id"],
        NotificationType.LEASE_SIGNED,
        "Lease Sent",
        f"Lease agreement for {property_title} has been sent to {tenant.get('first_name', '')} {tenant.get('last_name', '')}.",
        lease_id
    )
    
    # In a real implementation, this would send an email to the tenant
    # For now, we'll just update the status and create a notification
    tenant_email = tenant.get("email", "")
    
    return {
        "success": True,
        "message": f"Lease sent to {tenant.get('first_name', '')} {tenant.get('last_name', '')} at {tenant_email}",
        "lease_status": LeaseStatus.PENDING_SIGNATURE.value,
        "tenant_portal_link": f"/tenant/lease/{lease_id}"  # This would be a real link in production
    }


# ==================== WORKFLOW PIPELINE ====================

@router.get("/workflow/rental-pipeline")
async def get_rental_workflow_pipeline(request: Request):
    """Get the complete rental workflow pipeline for the agent"""
    user = await verify_landlord_access(request)
    user_id = user["user_id"]
    
    pipeline = {
        "listings": [],
        "leads": [],
        "pending_verification": [],
        "verified_tenants": [],
        "pending_lease": [],
        "pending_signature": [],
        "active_leases": [],
        "rent_collection": []
    }
    
    # 1. Get rental listings
    properties = await properties_collection.find({
        "type": "rent",
        "listed_by": user_id
    }).to_list(100)
    
    for prop in properties:
        prop["_id"] = str(prop["_id"])
        pipeline["listings"].append({
            "id": prop["_id"],
            "title": prop.get("title"),
            "area": prop.get("location", {}).get("area"),
            "price": prop.get("price"),
            "status": prop.get("approval_status", "pending")
        })
    
    # 2. Get leads (from leads collection)
    from database import db
    leads = await db.leads.find({
        "agent_id": user_id,
        "status": {"$nin": ["won", "lost"]}
    }).sort("created_at", -1).to_list(50)
    
    for lead in leads:
        pipeline["leads"].append({
            "id": lead.get("id"),
            "name": lead.get("buyer", {}).get("name"),
            "email": lead.get("buyer", {}).get("email"),
            "property_id": lead.get("property_id"),
            "status": lead.get("status"),
            "created_at": lead.get("created_at")
        })
    
    # 3. Get pending verification tenants
    pending_tenants = await tenants_collection.find({
        "created_by": user_id,
        "status": TenantStatus.PENDING.value
    }).to_list(50)
    
    for tenant in pending_tenants:
        verification = tenant.get("verification_status", {})
        pipeline["pending_verification"].append({
            "id": str(tenant["_id"]),
            "name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}",
            "email": tenant.get("email"),
            "verification": verification,
            "progress": sum([
                verification.get("emirates_id_verified", False),
                verification.get("passport_verified", False),
                verification.get("employment_verified", False)
            ]) * 33  # Percentage
        })
    
    # 4. Get verified tenants without active lease
    verified_tenants = await tenants_collection.find({
        "created_by": user_id,
        "status": TenantStatus.ACTIVE.value
    }).to_list(50)
    
    for tenant in verified_tenants:
        # Check if they have an active lease
        has_lease = await leases_collection.find_one({
            "tenant_id": str(tenant["_id"]),
            "status": {"$in": [LeaseStatus.ACTIVE.value, LeaseStatus.PENDING_SIGNATURE.value, LeaseStatus.DRAFT.value]}
        })
        
        if not has_lease:
            pipeline["verified_tenants"].append({
                "id": str(tenant["_id"]),
                "name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}",
                "email": tenant.get("email"),
                "property_id": tenant.get("property_id")
            })
    
    # 5. Get draft leases (pending lease creation completion)
    draft_leases = await leases_collection.find({
        "landlord_id": user_id,
        "status": LeaseStatus.DRAFT.value
    }).to_list(50)
    
    for lease in draft_leases:
        tenant = await tenants_collection.find_one({"_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease["tenant_id"]) else lease["tenant_id"]})
        pipeline["pending_lease"].append({
            "id": str(lease["_id"]),
            "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Unknown",
            "monthly_rent": lease.get("monthly_rent"),
            "created_at": lease.get("created_at")
        })
    
    # 6. Get pending signature leases
    pending_sig_leases = await leases_collection.find({
        "landlord_id": user_id,
        "status": LeaseStatus.PENDING_SIGNATURE.value
    }).to_list(50)
    
    for lease in pending_sig_leases:
        tenant = await tenants_collection.find_one({"_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease["tenant_id"]) else lease["tenant_id"]})
        pipeline["pending_signature"].append({
            "id": str(lease["_id"]),
            "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Unknown",
            "landlord_signed": bool(lease.get("landlord_signature")),
            "tenant_signed": bool(lease.get("tenant_signature")),
            "sent_at": lease.get("sent_at")
        })
    
    # 7. Get active leases
    active_leases = await leases_collection.find({
        "landlord_id": user_id,
        "status": LeaseStatus.ACTIVE.value
    }).to_list(50)
    
    for lease in active_leases:
        tenant = await tenants_collection.find_one({"_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease["tenant_id"]) else lease["tenant_id"]})
        pipeline["active_leases"].append({
            "id": str(lease["_id"]),
            "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Unknown",
            "monthly_rent": lease.get("monthly_rent"),
            "end_date": lease.get("end_date")
        })
    
    return {
        "pipeline": pipeline,
        "summary": {
            "listings": len(pipeline["listings"]),
            "leads": len(pipeline["leads"]),
            "pending_verification": len(pipeline["pending_verification"]),
            "verified_tenants": len(pipeline["verified_tenants"]),
            "pending_lease": len(pipeline["pending_lease"]),
            "pending_signature": len(pipeline["pending_signature"]),
            "active_leases": len(pipeline["active_leases"])
        }
    }

