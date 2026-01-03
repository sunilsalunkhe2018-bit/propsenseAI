"""
External Lead Scoring API for PropTech Companies
Public API with authentication and rate limiting
"""

from fastapi import APIRouter, HTTPException, Header, Request
from typing import Optional
from datetime import datetime, timezone, timedelta
from uuid import uuid4
import time

from database import db
from lead_models import LeadScoreRequest, LeadScoreResponse
from lead_scoring_service import lead_scoring_service

router = APIRouter(prefix="/api/v1/lead-scoring", tags=["Lead Scoring API"])


async def verify_api_key(api_key: str) -> dict:
    """Verify API key and check rate limits"""
    if not api_key or not api_key.startswith("ps_live_"):
        raise HTTPException(
            status_code=401,
            detail="Invalid API key format. Keys should start with 'ps_live_'"
        )
    
    # Find API key
    key_data = await db.api_keys.find_one({"api_key": api_key, "is_active": True})
    
    if not key_data:
        raise HTTPException(
            status_code=401,
            detail="Invalid or inactive API key"
        )
    
    # Check rate limits
    now = datetime.now(timezone.utc)
    minute_ago = now - timedelta(minutes=1)
    day_ago = now - timedelta(days=1)
    
    # Count recent requests
    minute_count = await db.api_usage.count_documents({
        "api_key_id": key_data["id"],
        "timestamp": {"$gte": minute_ago.isoformat()}
    })
    
    day_count = await db.api_usage.count_documents({
        "api_key_id": key_data["id"],
        "timestamp": {"$gte": day_ago.isoformat()}
    })
    
    if minute_count >= key_data.get("rate_limit_per_minute", 60):
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait before making more requests."
        )
    
    if day_count >= key_data.get("rate_limit_per_day", 10000):
        raise HTTPException(
            status_code=429,
            detail="Daily rate limit exceeded. Please try again tomorrow."
        )
    
    return key_data


async def log_api_usage(api_key_id: str, endpoint: str, response_time_ms: int, status_code: int):
    """Log API usage for analytics and rate limiting"""
    await db.api_usage.insert_one({
        "api_key_id": api_key_id,
        "endpoint": endpoint,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "response_time_ms": response_time_ms,
        "status_code": status_code
    })
    
    # Update last used timestamp and total requests
    await db.api_keys.update_one(
        {"id": api_key_id},
        {
            "$set": {"last_used_at": datetime.now(timezone.utc).isoformat()},
            "$inc": {"total_requests": 1}
        }
    )


@router.post("/score", response_model=LeadScoreResponse)
async def score_lead_api(
    request: LeadScoreRequest,
    x_api_key: str = Header(..., description="Your PropSense API key")
):
    """
    Score a lead using AI-powered analysis.
    
    This endpoint analyzes buyer profiles, property details, communication history,
    and engagement data to generate a lead score (0-100) with actionable next steps.
    
    ## Authentication
    Include your API key in the `X-API-Key` header.
    
    ## Rate Limits
    - 60 requests per minute
    - 10,000 requests per day
    
    ## Response
    Returns a lead score with breakdown, AI insights, and recommended next steps.
    """
    start_time = time.time()
    request_id = str(uuid4())
    
    try:
        # Verify API key
        key_data = await verify_api_key(x_api_key)
        
        # Get property details if property_id provided
        property_details = request.property_details or {}
        if request.property_id and not property_details:
            property_data = await db.properties.find_one(
                {"id": request.property_id},
                {"_id": 0}
            )
            if property_data:
                property_details = property_data
        
        # Get market context if available
        market_context = request.market_context
        if not market_context and property_details.get('location', {}).get('area'):
            from location_service import get_market_insights
            try:
                market_context = get_market_insights(
                    property_details['location']['area'],
                    property_details.get('property_type', 'Apartment'),
                    property_details.get('bedrooms', 2)
                )
            except Exception:
                pass
        
        # Score the lead
        score = await lead_scoring_service.score_lead(
            buyer_profile=request.buyer_profile.dict(),
            property_details=property_details,
            communication_history=request.communication_history,
            engagement_history=request.engagement_history,
            market_context=market_context
        )
        
        # Calculate processing time
        processing_time = int((time.time() - start_time) * 1000)
        
        # Log usage
        await log_api_usage(
            api_key_id=key_data["id"],
            endpoint="/score",
            response_time_ms=processing_time,
            status_code=200
        )
        
        # Prepare score for response
        score_dict = score.dict()
        score_dict["next_steps"] = [step.dict() for step in score.next_steps]
        score_dict["breakdown"] = score.breakdown.dict()
        
        return LeadScoreResponse(
            success=True,
            score=score,
            error=None,
            request_id=request_id,
            processing_time_ms=processing_time
        )
    
    except HTTPException as e:
        processing_time = int((time.time() - start_time) * 1000)
        return LeadScoreResponse(
            success=False,
            score=None,
            error=e.detail,
            request_id=request_id,
            processing_time_ms=processing_time
        )
    
    except Exception as e:
        processing_time = int((time.time() - start_time) * 1000)
        return LeadScoreResponse(
            success=False,
            score=None,
            error=str(e),
            request_id=request_id,
            processing_time_ms=processing_time
        )


@router.get("/health")
async def health_check():
    """Check API health status"""
    return {
        "status": "healthy",
        "service": "PropSense Lead Scoring API",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@router.get("/usage")
async def get_usage_stats(
    x_api_key: str = Header(..., description="Your PropSense API key")
):
    """
    Get your API usage statistics.
    
    Returns request counts, rate limit status, and usage history.
    """
    try:
        key_data = await verify_api_key(x_api_key)
        
        now = datetime.now(timezone.utc)
        minute_ago = now - timedelta(minutes=1)
        hour_ago = now - timedelta(hours=1)
        day_ago = now - timedelta(days=1)
        
        # Get usage counts
        minute_count = await db.api_usage.count_documents({
            "api_key_id": key_data["id"],
            "timestamp": {"$gte": minute_ago.isoformat()}
        })
        
        hour_count = await db.api_usage.count_documents({
            "api_key_id": key_data["id"],
            "timestamp": {"$gte": hour_ago.isoformat()}
        })
        
        day_count = await db.api_usage.count_documents({
            "api_key_id": key_data["id"],
            "timestamp": {"$gte": day_ago.isoformat()}
        })
        
        # Get average response time
        pipeline = [
            {"$match": {"api_key_id": key_data["id"], "timestamp": {"$gte": day_ago.isoformat()}}},
            {"$group": {"_id": None, "avg_response_time": {"$avg": "$response_time_ms"}}}
        ]
        avg_result = await db.api_usage.aggregate(pipeline).to_list(1)
        avg_response_time = avg_result[0]["avg_response_time"] if avg_result else 0
        
        return {
            "company_name": key_data.get("company_name"),
            "usage": {
                "last_minute": minute_count,
                "last_hour": hour_count,
                "last_24_hours": day_count,
                "total_all_time": key_data.get("total_requests", 0)
            },
            "rate_limits": {
                "per_minute": key_data.get("rate_limit_per_minute", 60),
                "per_day": key_data.get("rate_limit_per_day", 10000),
                "remaining_minute": max(0, key_data.get("rate_limit_per_minute", 60) - minute_count),
                "remaining_day": max(0, key_data.get("rate_limit_per_day", 10000) - day_count)
            },
            "performance": {
                "avg_response_time_ms": round(avg_response_time, 2)
            },
            "last_used_at": key_data.get("last_used_at")
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
