"""
Agent Dashboard Routes
Provides dashboard data for real estate agents
"""

from fastapi import APIRouter, HTTPException, Request
from datetime import datetime, timezone, timedelta
from database import db
from auth_routes import get_current_user
from auth_models import UserRole

router = APIRouter(prefix="/agent", tags=["Agent Dashboard"])


@router.get("/dashboard")
async def get_agent_dashboard(request: Request):
    """Get dashboard data for the logged-in agent"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    # Allow agents, sellers, and admins to access
    allowed_roles = [UserRole.AGENT.value, UserRole.SELLER.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(status_code=403, detail="Access denied. Agent or Seller role required.")
    
    user_id = user["user_id"]
    
    # Get properties listed by this user
    properties_cursor = db.properties.find(
        {"listed_by": user_id},
        {"_id": 1, "title": 1, "price": 1, "type": 1, "status": 1, "images": 1, 
         "location": 1, "property_type": 1, "bedrooms": 1, "posted_date": 1}
    ).sort("posted_date", -1).limit(10)
    properties = await properties_cursor.to_list(length=10)
    
    # Convert ObjectId to string
    for prop in properties:
        prop["_id"] = str(prop["_id"])
    
    # Count properties by status and type
    all_properties = await db.properties.find({"listed_by": user_id}).to_list(length=1000)
    
    total_properties = len(all_properties)
    for_sale = sum(1 for p in all_properties if p.get("type") == "sale" and p.get("status") != "sold")
    for_rent = sum(1 for p in all_properties if p.get("type") == "rent" and p.get("status") != "rented")
    sold = sum(1 for p in all_properties if p.get("status") == "sold")
    rented = sum(1 for p in all_properties if p.get("status") == "rented")
    pending_approval = sum(1 for p in all_properties if p.get("status") == "pending")
    
    # Get leads for this agent
    leads_cursor = db.leads.find(
        {"agent_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(10)
    leads = await leads_cursor.to_list(length=10)
    
    # Get lead scores
    for lead in leads:
        if lead.get("id"):
            score = await db.lead_scores.find_one(
                {"lead_id": lead["id"]},
                {"_id": 0}
            )
            lead["score"] = score
    
    total_leads = await db.leads.count_documents({"agent_id": user_id})
    
    # Count new leads (created in last 7 days)
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    new_leads = await db.leads.count_documents({
        "agent_id": user_id,
        "created_at": {"$gte": seven_days_ago.isoformat()}
    })
    
    # Get contact inquiries for this agent's properties
    property_ids = [str(p["_id"]) if "_id" in p else p.get("id") for p in all_properties]
    total_inquiries = await db.contact_requests.count_documents({
        "property_id": {"$in": property_ids}
    }) if property_ids else 0
    
    # Calculate total views (mock for now - could be tracked separately)
    total_views = total_properties * 45  # Mock average views per property
    
    # This month's stats
    first_of_month = datetime.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    return {
        "stats": {
            "total_properties": total_properties,
            "for_sale": for_sale,
            "for_rent": for_rent,
            "sold": sold,
            "rented": rented,
            "pending_approval": pending_approval,
            "total_leads": total_leads,
            "new_leads": new_leads,
            "total_views": total_views,
            "total_inquiries": total_inquiries,
            "this_month_revenue": 0  # Can be calculated based on sold/rented properties
        },
        "recent_properties": properties,
        "recent_leads": leads,
        "user": {
            "name": user.get("name"),
            "email": user.get("email"),
            "role": user.get("role"),
            "agency_details": user.get("agency_details"),
            "billing_contact": user.get("billing_contact")
        }
    }


@router.get("/properties")
async def get_agent_properties(
    request: Request,
    status: str = None,
    type: str = None,
    limit: int = 50,
    skip: int = 0
):
    """Get all properties for the logged-in agent with optional filters"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    allowed_roles = [UserRole.AGENT.value, UserRole.SELLER.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(status_code=403, detail="Access denied")
    
    query = {"listed_by": user["user_id"]}
    
    if status:
        query["status"] = status
    if type:
        query["type"] = type
    
    total = await db.properties.count_documents(query)
    properties_cursor = db.properties.find(query).sort("posted_date", -1).skip(skip).limit(limit)
    properties = await properties_cursor.to_list(length=limit)
    
    # Convert ObjectId to string
    for prop in properties:
        prop["_id"] = str(prop["_id"])
    
    return {
        "properties": properties,
        "total": total,
        "page": skip // limit + 1 if limit > 0 else 1,
        "limit": limit
    }


@router.put("/properties/{property_id}/status")
async def update_property_status(
    request: Request,
    property_id: str,
    status: str
):
    """Update property status (sold, rented, etc.)"""
    from bson import ObjectId
    
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    allowed_roles = [UserRole.AGENT.value, UserRole.SELLER.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(status_code=403, detail="Access denied")
    
    valid_statuses = ["approved", "pending", "sold", "rented", "inactive"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    # Check ownership (unless admin)
    if user["role"] != UserRole.ADMIN.value:
        property_doc = await db.properties.find_one({"_id": ObjectId(property_id)})
        if not property_doc or property_doc.get("listed_by") != user["user_id"]:
            raise HTTPException(status_code=403, detail="You can only update your own properties")
    
    result = await db.properties.update_one(
        {"_id": ObjectId(property_id)},
        {"$set": {
            "status": status,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    return {"message": f"Property status updated to {status}"}
