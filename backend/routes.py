from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Form, Request
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
import random
import os
import shutil
from pathlib import Path

from models import (
    Property, PropertyCreate, PropertyUpdate,
    FavoriteCreate, Favorite,
    ValuationRequest, ValuationResponse,
    ContactRequest
)
from database import properties_collection, favorites_collection
from ai_services import (
    ai_valuation_service, 
    ai_recommendation_service,
    ai_market_insights_service,
    ai_comparative_service
)
from auth_routes import get_current_user
from auth_models import UserRole

router = APIRouter()

# Create uploads directory
UPLOAD_DIR = Path("/app/backend/uploads/properties")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# Helper function to convert MongoDB document to Property
def property_helper(property_data) -> dict:
    if property_data:
        property_data["_id"] = str(property_data["_id"])
        return property_data
    return None


# PROPERTIES ENDPOINTS

@router.get("/properties")
async def get_properties(
    type: Optional[str] = None,
    city: Optional[str] = None,
    area: Optional[str] = None,
    property_type: Optional[str] = None,
    bedrooms: Optional[int] = None,
    min_price: Optional[int] = None,
    max_price: Optional[int] = None,
    sort_by: str = "newest",
    limit: int = 50,
    skip: int = 0,
    include_pending: bool = False,
    request: Request = None
):
    """Get all properties with optional filters"""
    query = {}
    
    # By default, only show approved properties (or those without status for legacy data)
    if not include_pending:
        query["$or"] = [
            {"status": "approved"},
            {"status": {"$exists": False}}  # Legacy properties without status
        ]
    else:
        # Check if user is admin/agent to see pending
        if request:
            user = await get_current_user(request)
            if user and user.get("role") in [UserRole.ADMIN.value, UserRole.AGENT.value]:
                pass  # Allow seeing all
            else:
                query["$or"] = [
                    {"status": "approved"},
                    {"status": {"$exists": False}}
                ]
    
    if type:
        query["type"] = type
    if city:
        query["location.city"] = city
    if area:
        query["location.area"] = area
    if property_type:
        query["property_type"] = property_type
    if bedrooms is not None:
        if bedrooms >= 5:
            query["bedrooms"] = {"$gte": 5}
        else:
            query["bedrooms"] = bedrooms
    if min_price:
        query["price"] = query.get("price", {})
        query["price"]["$gte"] = min_price
    if max_price:
        query["price"] = query.get("price", {})
        query["price"]["$lte"] = max_price
    
    # Sorting
    sort_options = {
        "newest": [("posted_date", -1)],
        "price_asc": [("price", 1)],
        "price_desc": [("price", -1)],
        "area_desc": [("area", -1)]
    }
    sort = sort_options.get(sort_by, [("posted_date", -1)])
    
    total = await properties_collection.count_documents(query)
    properties_cursor = properties_collection.find(query).sort(sort).skip(skip).limit(limit)
    properties = await properties_cursor.to_list(length=limit)
    
    return {
        "properties": [property_helper(prop) for prop in properties],
        "total": total,
        "page": skip // limit + 1 if limit > 0 else 1,
        "limit": limit
    }


@router.get("/properties/{property_id}")
async def get_property(property_id: str):
    """Get a single property by ID"""
    if not ObjectId.is_valid(property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    return property_helper(property_data)


@router.post("/properties")
async def create_property(
    request: Request,
    title: str = Form(...),
    description: str = Form(...),
    price: str = Form(...),
    type: str = Form(...),
    property_type: str = Form(...),
    bedrooms: str = Form(...),
    bathrooms: str = Form(...),
    area: str = Form(...),
    city: str = Form(...),
    area_location: str = Form(...),
    address: str = Form(""),
    features: str = Form("[]"),  # JSON string
    agent_name: str = Form(...),
    agent_phone: str = Form(...),
    agent_email: str = Form(...),
    featured: str = Form("false"),
    images: List[UploadFile] = File([])
):
    """Create a new property with image upload (requires Seller/Agent/Admin role)"""
    import json
    
    # Parse numeric fields (accept strings from form data)
    try:
        price_int = int(price)
        bedrooms_int = int(bedrooms)
        bathrooms_int = int(bathrooms)
        area_int = int(area)
    except (ValueError, TypeError) as e:
        raise HTTPException(status_code=422, detail=f"Invalid numeric field: {str(e)}")
    
    # Parse featured as boolean
    featured_bool = featured.lower() in ('true', '1', 'yes')
    
    # Check authentication
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required to list properties")
    
    # Check role - only Seller, Agent, Admin can list
    allowed_roles = [UserRole.SELLER.value, UserRole.AGENT.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(
            status_code=403, 
            detail="Only Sellers, Agents, or Admins can list properties"
        )
    
    # Parse features JSON
    try:
        features_list = json.loads(features)
    except:
        features_list = []
    
    # Save uploaded images
    image_urls = []
    for image in images:
        if image.filename:
            # Generate unique filename
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"{timestamp}_{image.filename}"
            file_path = UPLOAD_DIR / filename
            
            # Save file
            with file_path.open("wb") as buffer:
                shutil.copyfileobj(image.file, buffer)
            
            # Store relative URL with /api prefix for Kubernetes ingress routing
            image_urls.append(f"/api/uploads/properties/{filename}")
    
    # Determine initial status based on role
    # Admin, Agent, and Seller listings are auto-approved
    # Only buyer role (if allowed to list) would need approval
    auto_approve_roles = [UserRole.ADMIN.value, UserRole.AGENT.value, UserRole.SELLER.value]
    initial_status = "approved" if user["role"] in auto_approve_roles else "pending"
    is_verified = user["role"] in [UserRole.ADMIN.value, UserRole.AGENT.value]
    
    # Create property document
    property_doc = {
        "title": title,
        "description": description,
        "price": price_int,
        "currency": "AED",
        "type": type,
        "property_type": property_type,
        "bedrooms": bedrooms_int,
        "bathrooms": bathrooms_int,
        "area": area_int,
        "location": {
            "city": city,
            "area": area_location,
            "address": address
        },
        "images": image_urls,
        "features": features_list,
        "agent": {
            "name": agent_name,
            "phone": agent_phone,
            "email": agent_email
        },
        "featured": featured_bool,
        "verified": is_verified,
        "status": initial_status,
        "listed_by": user["user_id"],
        "listed_by_role": user["role"],
        "posted_date": datetime.utcnow(),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await properties_collection.insert_one(property_doc)
    property_doc["_id"] = result.inserted_id
    
    response = property_helper(property_doc)
    
    # Add message about approval status
    if initial_status == "pending":
        response["_message"] = "Property submitted successfully. Pending admin approval."
    else:
        response["_message"] = "Property listed successfully and is now live!"
    
    return response


@router.put("/properties/{property_id}")
async def update_property(property_id: str, property_update: PropertyUpdate):
    """Update a property"""
    if not ObjectId.is_valid(property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    update_data = {k: v for k, v in property_update.dict(exclude_unset=True).items()}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.utcnow()
    
    result = await properties_collection.update_one(
        {"_id": ObjectId(property_id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    updated_property = await properties_collection.find_one({"_id": ObjectId(property_id)})
    return property_helper(updated_property)


@router.delete("/properties/{property_id}")
async def delete_property(property_id: str):
    """Delete a property"""
    if not ObjectId.is_valid(property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    result = await properties_collection.delete_one({"_id": ObjectId(property_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    return {"message": "Property deleted successfully"}


# FAVORITES ENDPOINTS

@router.get("/favorites")
async def get_favorites(user_id: str = Query(...)):
    """Get all favorites for a user"""
    favorites_cursor = favorites_collection.find({"user_id": user_id})
    favorites = await favorites_cursor.to_list(length=100)
    
    # Get property details for each favorite
    property_ids = [ObjectId(fav["property_id"]) for fav in favorites if ObjectId.is_valid(fav["property_id"])]
    properties_cursor = properties_collection.find({"_id": {"$in": property_ids}})
    properties = await properties_cursor.to_list(length=100)
    
    return {
        "favorites": [property_helper(prop) for prop in properties]
    }


@router.post("/favorites")
async def add_favorite(favorite: FavoriteCreate):
    """Add a property to favorites"""
    # Check if already exists
    existing = await favorites_collection.find_one({
        "user_id": favorite.user_id,
        "property_id": favorite.property_id
    })
    
    if existing:
        return property_helper(existing)
    
    favorite_doc = {
        "user_id": favorite.user_id,
        "property_id": favorite.property_id,
        "created_at": datetime.utcnow()
    }
    
    result = await favorites_collection.insert_one(favorite_doc)
    favorite_doc["_id"] = result.inserted_id
    
    return property_helper(favorite_doc)


@router.delete("/favorites/{property_id}")
async def remove_favorite(property_id: str, user_id: str = Query(...)):
    """Remove a property from favorites"""
    result = await favorites_collection.delete_one({
        "user_id": user_id,
        "property_id": property_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Favorite not found")
    
    return {"message": "Favorite removed successfully"}


# VALUATION ENDPOINT

@router.post("/valuation", response_model=ValuationResponse)
async def property_valuation(request: ValuationRequest):
    """AI-powered property valuation using LLM"""
    try:
        # Use AI service for valuation
        valuation_data = await ai_valuation_service.get_valuation({
            'city': request.city,
            'area': request.area,
            'property_type': request.property_type,
            'bedrooms': request.bedrooms,
            'bathrooms': request.bathrooms,
            'sqft': request.sqft
        })
        
        return ValuationResponse(**valuation_data)
    except Exception as e:
        print(f"Valuation error: {str(e)}")
        # Fallback to mock if AI fails
        base_price = random.randint(1000000, 5000000)
        return ValuationResponse(
            current_value=base_price,
            six_month_forecast=int(base_price * 1.05),
            rental_value=int(base_price * 0.06),
            price_per_sqft=int(base_price / request.sqft),
            market_trend="up",
            trend_percentage=5.0
        )


# CONTACT ENDPOINT

@router.post("/contact")
async def contact_agent(request: ContactRequest):
    """Send contact request to property agent and auto-create lead"""
    from uuid import uuid4
    from datetime import timezone
    from database import db
    
    if not ObjectId.is_valid(request.property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(request.property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Get the agent/owner ID from the property - check multiple possible field names
    agent_id = property_data.get("owner_id") or property_data.get("agent_id") or property_data.get("listed_by")
    
    # Auto-create a lead for this inquiry
    lead_id = str(uuid4())
    lead_data = {
        "id": lead_id,
        "agent_id": agent_id,
        "property_id": request.property_id,
        "buyer": {
            "name": request.name,
            "email": request.email,
            "phone": request.phone,
        },
        "source": "property_inquiry",
        "status": "new",
        "communications": [{
            "id": str(uuid4()),
            "lead_id": lead_id,
            "type": "message",
            "direction": "inbound",
            "subject": "Property Inquiry",
            "content": request.message or f"Interested in: {property_data.get('title', 'Property')}",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }],
        "engagements": [{
            "property_id": request.property_id,
            "engagement_type": "inquiry",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }],
        "notes": f"Auto-generated from property inquiry for: {property_data.get('title', 'Property')}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "last_contact_at": datetime.now(timezone.utc).isoformat(),
        "property_title": property_data.get("title"),
        "property_image": property_data.get("images", [])[0] if property_data.get("images") else None,
        "property_price": property_data.get("price"),
        "property_location": property_data.get("location", {}).get("area")
    }
    
    # Only create lead if agent_id exists
    if agent_id:
        await db.leads.insert_one(lead_data)
    
    return {
        "message": "Contact request sent successfully",
        "agent_email": property_data["agent"]["email"],
        "lead_created": agent_id is not None,
        "lead_id": lead_id if agent_id else None
    }


@router.post("/express-interest")
async def express_interest(
    property_id: str,
    request: Request
):
    """Quick express interest in a property - auto-creates lead"""
    from uuid import uuid4
    from datetime import timezone
    from database import db
    
    if not ObjectId.is_valid(property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    # Get current user
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Please login to express interest")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Get the agent/owner ID from the property - check multiple possible field names
    agent_id = property_data.get("owner_id") or property_data.get("agent_id") or property_data.get("listed_by")
    
    if not agent_id:
        raise HTTPException(status_code=400, detail="Property has no assigned agent")
    
    # Check if lead already exists for this user + property combo
    existing_lead = await db.leads.find_one({
        "buyer.email": user.get("email"),
        "property_id": property_id
    })
    
    if existing_lead:
        # Update engagement
        await db.leads.update_one(
            {"id": existing_lead["id"]},
            {
                "$push": {
                    "engagements": {
                        "property_id": property_id,
                        "engagement_type": "save",
                        "timestamp": datetime.now(timezone.utc).isoformat()
                    }
                },
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        return {
            "message": "Interest recorded",
            "lead_id": existing_lead["id"],
            "is_new": False
        }
    
    # Create new lead
    lead_id = str(uuid4())
    lead_data = {
        "id": lead_id,
        "agent_id": agent_id,
        "property_id": property_id,
        "buyer": {
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "phone": user.get("phone", ""),
        },
        "source": "quick_interest",
        "status": "new",
        "communications": [],
        "engagements": [{
            "property_id": property_id,
            "engagement_type": "save",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }],
        "notes": f"Expressed interest in: {property_data.get('title', 'Property')}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "last_contact_at": None,
        "property_title": property_data.get("title"),
        "property_image": property_data.get("images", [])[0] if property_data.get("images") else None,
        "property_price": property_data.get("price"),
        "property_location": property_data.get("location", {}).get("area")
    }
    
    await db.leads.insert_one(lead_data)
    
    return {
        "message": "Interest expressed successfully! The agent will contact you.",
        "lead_id": lead_id,
        "is_new": True
    }


@router.get("/leads/notifications")
async def get_lead_notifications(request: Request):
    """Get lead notifications for current user (agent/seller)"""
    from database import db
    
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    user_id = user.get("user_id") or user.get("id")
    
    # Get count of new leads (not contacted yet)
    new_leads_count = await db.leads.count_documents({
        "agent_id": user_id,
        "status": "new"
    })
    
    # Get recent leads (last 5)
    recent_leads = await db.leads.find(
        {"agent_id": user_id},
        {"_id": 0, "id": 1, "buyer": 1, "source": 1, "status": 1, "property_title": 1, "created_at": 1}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "new_leads_count": new_leads_count,
        "recent_leads": recent_leads
    }


# AI RECOMMENDATIONS ENDPOINT

@router.post("/ai/recommendations")
async def get_ai_recommendations(user_profile: dict):
    """Get AI-powered property recommendations"""
    try:
        # Get all properties for recommendation
        properties_cursor = properties_collection.find({}).limit(50)
        properties = await properties_cursor.to_list(length=50)
        
        # Get AI recommendations
        recommendations = await ai_recommendation_service.get_recommendations(
            user_profile, properties
        )
        
        # Enrich recommendations with full property data
        enriched_recs = []
        for rec in recommendations.get('recommendations', []):
            prop_id = rec['property_id']
            if ObjectId.is_valid(prop_id):
                prop_data = await properties_collection.find_one({"_id": ObjectId(prop_id)})
                if prop_data:
                    enriched_recs.append({
                        **rec,
                        "property": property_helper(prop_data)
                    })
        
        return {
            "recommendations": enriched_recs,
            "insights": recommendations.get('insights', '')
        }
    except Exception as e:
        print(f"Recommendation error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate recommendations")


# AI MARKET INSIGHTS ENDPOINT

@router.get("/ai/market-insights")
async def get_market_insights(location: Optional[str] = None):
    """Get AI-powered market insights and analytics"""
    try:
        # Get properties for analysis
        query = {}
        if location:
            query["$or"] = [
                {"location.city": location},
                {"location.area": location}
            ]
        
        properties_cursor = properties_collection.find(query).limit(100)
        properties = await properties_cursor.to_list(length=100)
        
        if not properties:
            raise HTTPException(status_code=404, detail="No properties found for analysis")
        
        # Get AI insights
        insights = await ai_market_insights_service.get_insights(properties, location)
        
        return insights
    except HTTPException:
        raise
    except Exception as e:
        print(f"Market insights error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate market insights")


# AI COMPARATIVE ANALYSIS ENDPOINT

@router.post("/ai/compare")
async def compare_properties(property_ids: list[str]):
    """Compare properties with AI analysis"""
    try:
        if len(property_ids) < 2:
            raise HTTPException(status_code=400, detail="Need at least 2 properties to compare")
        
        # Get all properties
        properties_cursor = properties_collection.find({})
        properties = await properties_cursor.to_list(length=1000)
        
        # Get AI comparison
        comparison = await ai_comparative_service.compare(property_ids, properties)
        
        if "error" in comparison:
            raise HTTPException(status_code=400, detail=comparison["error"])
        
        # Enrich with full property data
        enriched_matrix = []
        for item in comparison.get('comparison_matrix', []):
            prop_id = item['property_id']
            if ObjectId.is_valid(prop_id):
                prop_data = await properties_collection.find_one({"_id": ObjectId(prop_id)})
                if prop_data:
                    enriched_matrix.append({
                        **item,
                        "property": property_helper(prop_data)
                    })
        
        comparison['comparison_matrix'] = enriched_matrix
        return comparison
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Comparison error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to compare properties")


# LOCATION INSIGHTS ENDPOINT

@router.get("/location-insights/{area}")
async def get_location_insights_api(area: str):
    """Get location insights including schools, hospitals, shopping, and transport"""
    from location_service import get_location_insights
    
    try:
        insights = get_location_insights(area)
        return {
            "area": area,
            "insights": insights
        }
    except Exception as e:
        print(f"Location insights error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get location insights")


@router.get("/market-insights/{area}")
async def get_market_insights_api(
    area: str,
    property_type: str = "Apartment",
    bedrooms: int = 2,
    transaction_type: str = "sale"
):
    """Get market insights and comparable sales/rental data from DLD transactions"""
    from location_service import get_market_insights
    
    try:
        insights = get_market_insights(area, property_type, bedrooms, transaction_type)
        return {
            "area": area,
            "property_type": property_type,
            "bedrooms": bedrooms,
            "transaction_type": transaction_type,
            "insights": insights
        }
    except Exception as e:
        print(f"Market insights error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get market insights")
