"""
Admin Routes for PropertySense AI
Handles property approval, user management, and admin dashboard data
"""

from fastapi import APIRouter, HTTPException, Request
from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId

from database import db
from auth_routes import get_current_user
from auth_models import UserRole, PropertyStatus

router = APIRouter(prefix="/admin", tags=["Admin"])


async def require_admin(request: Request) -> dict:
    """Verify admin access"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if user["role"] != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


@router.get("/dashboard")
async def get_dashboard_stats(request: Request):
    """Get admin dashboard statistics"""
    await require_admin(request)
    
    # Get counts
    total_users = await db.users.count_documents({})
    total_properties = await db.properties.count_documents({})
    pending_properties = await db.properties.count_documents({"status": PropertyStatus.PENDING.value})
    approved_properties = await db.properties.count_documents({"status": PropertyStatus.APPROVED.value})
    
    # Users by role
    buyers = await db.users.count_documents({"role": UserRole.BUYER.value})
    sellers = await db.users.count_documents({"role": UserRole.SELLER.value})
    agents = await db.users.count_documents({"role": UserRole.AGENT.value})
    admins = await db.users.count_documents({"role": UserRole.ADMIN.value})
    
    # Recent activity
    recent_users = await db.users.find(
        {}, {"_id": 0, "hashed_password": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    recent_properties = await db.properties.find(
        {}, {"_id": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "stats": {
            "total_users": total_users,
            "total_properties": total_properties,
            "pending_approvals": pending_properties,
            "approved_properties": approved_properties
        },
        "users_by_role": {
            "buyers": buyers,
            "sellers": sellers,
            "agents": agents,
            "admins": admins
        },
        "recent_users": recent_users,
        "recent_properties": recent_properties
    }


@router.get("/properties/pending")
async def get_pending_properties(request: Request):
    """Get all pending properties for approval"""
    await require_admin(request)
    
    properties = await db.properties.find(
        {"status": PropertyStatus.PENDING.value}
    ).to_list(100)
    
    # Convert ObjectId to string
    for prop in properties:
        prop["_id"] = str(prop["_id"])
    
    return {"properties": properties}


@router.put("/properties/{property_id}/approve")
async def approve_property(property_id: str, request: Request):
    """Approve a property listing"""
    admin = await require_admin(request)
    
    if not ObjectId.is_valid(property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    result = await db.properties.update_one(
        {"_id": ObjectId(property_id)},
        {
            "$set": {
                "status": PropertyStatus.APPROVED.value,
                "approved_by": admin["user_id"],
                "approved_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    return {"message": "Property approved successfully"}


@router.put("/properties/{property_id}/reject")
async def reject_property(property_id: str, reason: Optional[str], request: Request):
    """Reject a property listing"""
    admin = await require_admin(request)
    
    if not ObjectId.is_valid(property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    result = await db.properties.update_one(
        {"_id": ObjectId(property_id)},
        {
            "$set": {
                "status": PropertyStatus.REJECTED.value,
                "rejected_by": admin["user_id"],
                "rejected_at": datetime.now(timezone.utc).isoformat(),
                "rejection_reason": reason or "Does not meet listing guidelines"
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    return {"message": "Property rejected"}


@router.get("/users")
async def list_all_users(request: Request, role: Optional[str] = None):
    """List all users with optional role filter"""
    await require_admin(request)
    
    query = {}
    if role:
        query["role"] = role
    
    users = await db.users.find(
        query, {"_id": 0, "hashed_password": 0}
    ).to_list(1000)
    
    return {"users": users}


@router.put("/users/{user_id}/role")
async def update_user_role(user_id: str, role: str, request: Request):
    """Update a user's role"""
    await require_admin(request)
    
    valid_roles = [r.value for r in UserRole]
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {valid_roles}")
    
    result = await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"role": role}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": f"User role updated to {role}"}


@router.delete("/users/{user_id}")
async def delete_user(user_id: str, request: Request):
    """Delete a user"""
    admin = await require_admin(request)
    
    # Prevent self-deletion
    if admin["user_id"] == user_id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    # Delete user's sessions
    await db.user_sessions.delete_many({"user_id": user_id})
    
    # Delete user
    result = await db.users.delete_one({"user_id": user_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User deleted successfully"}
