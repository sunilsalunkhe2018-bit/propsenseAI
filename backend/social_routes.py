"""
Social Publishing Routes for PropSense AI
API endpoints for social media publishing feature
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime
import os

from social_publishing_service import social_publishing_service, PLATFORM_CONFIGS
from auth_routes import get_current_user
from auth_models import UserRole
from database import properties_collection, users_collection
from bson import ObjectId

router = APIRouter(prefix="/social", tags=["social"])


# Request/Response Models
class GenerateCaptionsRequest(BaseModel):
    property_id: str
    platforms: List[str]  # ["facebook", "instagram", "twitter", "whatsapp"]


class PublishRequest(BaseModel):
    property_id: str
    platforms: List[str]
    captions: Dict[str, str]  # {"facebook": "caption...", ...}
    selected_images: List[str]  # List of image URLs to include


class UserSocialConfig(BaseModel):
    auto_override: bool = False  # If true, user can edit AI captions by default
    default_platforms: List[str] = ["facebook", "instagram", "twitter", "whatsapp"]
    custom_hashtags: List[str] = []


# Helper to verify seller/agent access
async def verify_seller_agent_access(request: Request, property_id: str = None):
    """Verify user is seller/agent and optionally owns the property"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    allowed_roles = [UserRole.SELLER.value, UserRole.AGENT.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(
            status_code=403, 
            detail="Only Sellers, Agents, or Admins can use social publishing"
        )
    
    # If property_id provided, verify ownership (except for admins)
    if property_id and user["role"] != UserRole.ADMIN.value:
        if not ObjectId.is_valid(property_id):
            raise HTTPException(status_code=400, detail="Invalid property ID")
        
        property_data = await properties_collection.find_one({"_id": ObjectId(property_id)})
        if not property_data:
            raise HTTPException(status_code=404, detail="Property not found")
        
        # Check if user owns the property
        if property_data.get("listed_by") != user["user_id"]:
            # Agents can publish properties they're assigned to
            if user["role"] != UserRole.AGENT.value:
                raise HTTPException(
                    status_code=403, 
                    detail="You can only publish your own properties"
                )
    
    return user


@router.get("/platforms")
async def get_available_platforms(request: Request):
    """Get list of available social platforms and their configurations"""
    await verify_seller_agent_access(request)
    
    return {
        "platforms": [
            {
                "id": key,
                "name": config["name"],
                "max_chars": config["max_chars"],
                "max_images": config["image_count"],
                "supports_hashtags": config["supports_hashtags"],
                "supports_emojis": config["supports_emojis"],
                "requires_api": key != "whatsapp"  # WhatsApp uses share link
            }
            for key, config in PLATFORM_CONFIGS.items()
        ]
    }


@router.post("/generate-captions")
async def generate_captions(request: Request, data: GenerateCaptionsRequest):
    """Generate AI-powered captions for selected platforms"""
    user = await verify_seller_agent_access(request, data.property_id)
    
    # Get property data
    if not ObjectId.is_valid(data.property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(data.property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Convert ObjectId to string
    property_data["_id"] = str(property_data["_id"])
    
    # Validate platforms
    valid_platforms = [p for p in data.platforms if p in PLATFORM_CONFIGS]
    if not valid_platforms:
        raise HTTPException(status_code=400, detail="No valid platforms selected")
    
    try:
        # Generate captions using AI service
        captions = await social_publishing_service.generate_captions(property_data, valid_platforms)
        
        # Add WhatsApp share link if whatsapp is selected
        frontend_url = os.environ.get('FRONTEND_URL', 'https://propsense.ai')
        if 'whatsapp' in valid_platforms:
            captions['whatsapp']['share_link'] = social_publishing_service.generate_whatsapp_share_link(
                property_data, frontend_url
            )
        
        return {
            "success": True,
            "property_id": data.property_id,
            "property_title": property_data.get("title", "Property"),
            "captions": captions,
            "images": property_data.get("images", []),
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        print(f"Caption generation error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate captions")


@router.post("/publish")
async def publish_to_social(request: Request, data: PublishRequest):
    """Publish property to selected social platforms (MOCKED)"""
    user = await verify_seller_agent_access(request, data.property_id)
    
    # Get property data
    if not ObjectId.is_valid(data.property_id):
        raise HTTPException(status_code=400, detail="Invalid property ID")
    
    property_data = await properties_collection.find_one({"_id": ObjectId(data.property_id)})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # MOCKED: Simulate publishing to each platform
    results = {}
    frontend_url = os.environ.get('FRONTEND_URL', 'https://propsense.ai')
    
    for platform in data.platforms:
        if platform not in PLATFORM_CONFIGS:
            continue
        
        caption = data.captions.get(platform, "")
        
        if platform == "whatsapp":
            # WhatsApp uses share link (real functionality)
            property_data["_id"] = str(property_data["_id"])
            share_link = social_publishing_service.generate_whatsapp_share_link(
                property_data, frontend_url
            )
            results[platform] = {
                "status": "success",
                "message": "WhatsApp share link generated",
                "share_link": share_link,
                "is_mocked": False
            }
        else:
            # MOCKED: Simulate success for other platforms
            results[platform] = {
                "status": "success",
                "message": f"Successfully published to {PLATFORM_CONFIGS[platform]['name']} (MOCKED)",
                "post_id": f"mock_{platform}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
                "is_mocked": True
            }
    
    # Log the publish activity (for future analytics)
    publish_log = {
        "property_id": data.property_id,
        "user_id": user["user_id"],
        "platforms": data.platforms,
        "images_count": len(data.selected_images),
        "published_at": datetime.utcnow(),
        "results": results
    }
    
    # In production, you would save this to a publish_logs collection
    print(f"Social publish log: {publish_log}")
    
    return {
        "success": True,
        "property_id": data.property_id,
        "results": results,
        "published_at": datetime.utcnow().isoformat(),
        "note": "Facebook, Instagram, and Twitter publishing is currently in demo mode. Connect your social accounts to enable live publishing."
    }


@router.get("/user-config")
async def get_user_social_config(request: Request):
    """Get user's social publishing configuration"""
    user = await verify_seller_agent_access(request)
    
    # Get user's config from database (or return defaults)
    user_data = await users_collection.find_one({"user_id": user["user_id"]})
    
    config = user_data.get("social_config", {}) if user_data else {}
    
    return {
        "auto_override": config.get("auto_override", False),
        "default_platforms": config.get("default_platforms", ["facebook", "instagram", "twitter", "whatsapp"]),
        "custom_hashtags": config.get("custom_hashtags", [])
    }


@router.put("/user-config")
async def update_user_social_config(request: Request, config: UserSocialConfig):
    """Update user's social publishing configuration"""
    user = await verify_seller_agent_access(request)
    
    # Update user's config in database
    await users_collection.update_one(
        {"user_id": user["user_id"]},
        {
            "$set": {
                "social_config": {
                    "auto_override": config.auto_override,
                    "default_platforms": config.default_platforms,
                    "custom_hashtags": config.custom_hashtags,
                    "updated_at": datetime.utcnow()
                }
            }
        },
        upsert=True
    )
    
    return {
        "success": True,
        "message": "Social publishing configuration updated",
        "config": {
            "auto_override": config.auto_override,
            "default_platforms": config.default_platforms,
            "custom_hashtags": config.custom_hashtags
        }
    }
