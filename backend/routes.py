from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Form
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
    skip: int = 0
):
    """Get all properties with optional filters"""
    query = {}
    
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
    title: str = Form(...),
    description: str = Form(...),
    price: int = Form(...),
    type: str = Form(...),
    property_type: str = Form(...),
    bedrooms: int = Form(...),
    bathrooms: int = Form(...),
    area: int = Form(...),
    city: str = Form(...),
    area_location: str = Form(...),
    address: str = Form(""),
    features: str = Form("[]"),  # JSON string
    agent_name: str = Form(...),
    agent_phone: str = Form(...),
    agent_email: str = Form(...),
    featured: bool = Form(False),
    images: List[UploadFile] = File([])
):
    """Create a new property with image upload"""
    import json
    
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
            
            # Store relative URL
            image_urls.append(f"/uploads/properties/{filename}")
    
    # Create property document
    property_doc = {
        "title": title,
        "description": description,
        "price": price,
        "currency": "AED",
        "type": type,
        "property_type": property_type,
        "bedrooms": bedrooms,
        "bathrooms": bathrooms,
        "area": area,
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
        "featured": featured,
        "verified": True,
        "posted_date": datetime.utcnow(),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await properties_collection.insert_one(property_doc)
    property_doc["_id"] = result.inserted_id
    
    return property_helper(property_doc)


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
    """AI-powered property valuation (mock)"""
    # Mock valuation calculation
    base_price = random.randint(1000000, 5000000)
    current_value = base_price
    six_month_forecast = int(base_price * (1 + random.uniform(-0.05, 0.1)))
    rental_value = int(current_value * 0.06)
    price_per_sqft = int(current_value / request.sqft)
    market_trend = "up" if six_month_forecast > current_value else "down"
    trend_percentage = abs((six_month_forecast - current_value) / current_value * 100)
    
    return ValuationResponse(
        current_value=current_value,
        six_month_forecast=six_month_forecast,
        rental_value=rental_value,
        price_per_sqft=price_per_sqft,
        market_trend=market_trend,
        trend_percentage=round(trend_percentage, 1)
    )


# CONTACT ENDPOINT

@router.post("/contact")
async def contact_agent(request: ContactRequest):
    """Send contact request to property agent"""
    # In a real app, this would send an email to the agent
    # For now, just return success
    
    if not ObjectId.is_valid(request.property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(request.property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Here you would send email to property_data["agent"]["email"]
    
    return {
        "message": "Contact request sent successfully",
        "agent_email": property_data["agent"]["email"]
    }
