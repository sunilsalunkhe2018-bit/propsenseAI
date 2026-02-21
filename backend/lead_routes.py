"""
Lead Management Routes for PropSense AI
Internal API endpoints for managing leads and scoring
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional
from datetime import datetime, timezone
from uuid import uuid4
import secrets

from database import db
from lead_models import (
    Lead, LeadScore, LeadStatus, LeadSource,
    BuyerProfile, CommunicationRecord, EngagementRecord,
    LeadScoreRequest, LeadScoreResponse,
    APIKey, APIKeyCreateRequest, APIKeyResponse
)
from lead_scoring_service import lead_scoring_service

router = APIRouter(prefix="/leads", tags=["Lead Management"], redirect_slashes=False)


# ============ LEAD MANAGEMENT ============

@router.post("")
@router.post("/")
async def create_lead(
    lead_data: dict,
    agent_id: str = Query(..., description="Agent/Seller ID")
):
    """Create a new lead"""
    try:
        lead_id = str(uuid4())
        
        lead = {
            "id": lead_id,
            "agent_id": agent_id,
            "property_id": lead_data.get("property_id"),
            "buyer": lead_data.get("buyer", {}),
            "source": lead_data.get("source", "website"),
            "status": "new",
            "communications": [],
            "engagements": [],
            "notes": lead_data.get("notes"),
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "last_contact_at": None
        }
        
        await db.leads.insert_one(lead)
        
        return {"success": True, "lead_id": lead_id, "message": "Lead created successfully"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("")
@router.get("/")
async def get_leads(
    agent_id: str = Query(..., description="Agent/Seller ID"),
    status: Optional[str] = None,
    limit: int = Query(50, le=100),
    skip: int = 0
):
    """Get all leads for an agent with their latest scores"""
    try:
        query = {"agent_id": agent_id}
        if status:
            query["status"] = status
        
        leads = await db.leads.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
        total = await db.leads.count_documents(query)
        
        # Fetch latest score for each lead
        for lead in leads:
            score = await db.lead_scores.find_one(
                {"lead_id": lead["id"]},
                {"_id": 0},
                sort=[("scored_at", -1)]
            )
            if score:
                lead["score"] = score
        
        return {
            "leads": leads,
            "total": total,
            "limit": limit,
            "skip": skip
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{lead_id}")
async def get_lead(lead_id: str):
    """Get a specific lead by ID"""
    try:
        lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        # Get latest score if available
        score = await db.lead_scores.find_one(
            {"lead_id": lead_id},
            {"_id": 0}
        )
        if score:
            score = dict(score)
            score.pop('_id', None)
        
        return {"lead": lead, "score": score}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{lead_id}")
async def update_lead(lead_id: str, updates: dict):
    """Update a lead"""
    try:
        updates["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        result = await db.leads.update_one(
            {"id": lead_id},
            {"$set": updates}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        return {"success": True, "message": "Lead updated successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{lead_id}")
async def delete_lead(lead_id: str):
    """Delete a lead"""
    try:
        result = await db.leads.delete_one({"id": lead_id})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        # Also delete associated scores
        await db.lead_scores.delete_many({"lead_id": lead_id})
        
        return {"success": True, "message": "Lead deleted successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ COMMUNICATION MANAGEMENT ============

@router.post("/{lead_id}/communications")
async def add_communication(lead_id: str, comm_data: dict):
    """Add a communication record to a lead"""
    try:
        comm_id = str(uuid4())
        
        communication = {
            "id": comm_id,
            "lead_id": lead_id,
            "type": comm_data.get("type", "message"),
            "direction": comm_data.get("direction", "inbound"),
            "subject": comm_data.get("subject"),
            "content": comm_data.get("content", ""),
            "sentiment": comm_data.get("sentiment"),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "response_time_hours": comm_data.get("response_time_hours")
        }
        
        result = await db.leads.update_one(
            {"id": lead_id},
            {
                "$push": {"communications": communication},
                "$set": {
                    "last_contact_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        return {"success": True, "communication_id": comm_id}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ ENGAGEMENT TRACKING ============

@router.post("/{lead_id}/engagements")
async def add_engagement(lead_id: str, engagement_data: dict):
    """Track a buyer engagement"""
    try:
        engagement = {
            "property_id": engagement_data.get("property_id"),
            "engagement_type": engagement_data.get("engagement_type", "view"),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "duration_seconds": engagement_data.get("duration_seconds")
        }
        
        result = await db.leads.update_one(
            {"id": lead_id},
            {
                "$push": {"engagements": engagement},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        return {"success": True, "message": "Engagement recorded"}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ LEAD SCORING ============

@router.post("/{lead_id}/score")
async def score_lead(lead_id: str):
    """Score a lead using AI analysis"""
    try:
        # Get lead data
        lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        # Get property details
        property_data = await db.properties.find_one(
            {"id": lead.get("property_id")},
            {"_id": 0}
        )
        if not property_data:
            # Try with _id field
            property_data = await db.properties.find_one(
                {"_id": lead.get("property_id")},
                {"_id": 0}
            )
        
        property_details = property_data or {}
        
        # Get market context
        market_context = None
        if property_details.get('location', {}).get('area'):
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
            buyer_profile=lead.get("buyer", {}),
            property_details=property_details,
            communication_history=lead.get("communications", []),
            engagement_history=lead.get("engagements", []),
            market_context=market_context
        )
        
        # Save score
        score_dict = score.dict()
        score_dict["id"] = str(uuid4())
        score_dict["lead_id"] = lead_id
        score_dict["scored_at"] = datetime.now(timezone.utc).isoformat()
        
        # Convert NextStep objects to dicts
        score_dict["next_steps"] = [step.dict() for step in score.next_steps]
        score_dict["breakdown"] = score.breakdown.dict()
        
        await db.lead_scores.insert_one(score_dict)
        
        # Remove _id for response
        score_dict.pop('_id', None)
        
        return {"success": True, "score": score_dict}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Scoring error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{lead_id}/score")
async def get_lead_score(lead_id: str):
    """Get the latest score for a lead"""
    try:
        score = await db.lead_scores.find_one(
            {"lead_id": lead_id},
            {"_id": 0},
            sort=[("scored_at", -1)]
        )
        
        if not score:
            raise HTTPException(status_code=404, detail="No score found for this lead")
        
        return {"score": score}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{lead_id}/score/history")
async def get_score_history(lead_id: str, limit: int = 10):
    """Get scoring history for a lead"""
    try:
        scores = await db.lead_scores.find(
            {"lead_id": lead_id},
            {"_id": 0}
        ).sort("scored_at", -1).limit(limit).to_list(limit)
        
        return {"scores": scores, "count": len(scores)}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ DASHBOARD STATS ============

@router.get("/dashboard/stats")
async def get_dashboard_stats(agent_id: str = Query(...)):
    """Get lead dashboard statistics"""
    try:
        # Total leads
        total_leads = await db.leads.count_documents({"agent_id": agent_id})
        
        # Leads by status
        pipeline = [
            {"$match": {"agent_id": agent_id}},
            {"$group": {"_id": "$status", "count": {"$sum": 1}}}
        ]
        status_counts = {}
        async for doc in db.leads.aggregate(pipeline):
            status_counts[doc["_id"]] = doc["count"]
        
        # Get scored leads with their scores
        scored_leads = await db.lead_scores.find(
            {},
            {"_id": 0, "lead_id": 1, "total_score": 1, "score_label": 1}
        ).to_list(1000)
        
        # Count by score label for this agent's leads
        hot_leads = 0
        warm_leads = 0
        cold_leads = 0
        
        agent_lead_ids = set()
        async for lead in db.leads.find({"agent_id": agent_id}, {"id": 1}):
            agent_lead_ids.add(lead["id"])
        
        for score in scored_leads:
            if score.get("lead_id") in agent_lead_ids:
                label = score.get("score_label", "cold")
                if label == "hot":
                    hot_leads += 1
                elif label == "warm":
                    warm_leads += 1
                else:
                    cold_leads += 1
        
        # Recent leads
        recent_leads = await db.leads.find(
            {"agent_id": agent_id},
            {"_id": 0}
        ).sort("created_at", -1).limit(5).to_list(5)
        
        return {
            "total_leads": total_leads,
            "by_status": status_counts,
            "by_score": {
                "hot": hot_leads,
                "warm": warm_leads,
                "cold": cold_leads
            },
            "recent_leads": recent_leads,
            "conversion_rate": round(
                (status_counts.get("won", 0) / total_leads * 100) if total_leads > 0 else 0,
                1
            )
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ API KEY MANAGEMENT (Admin Only) ============

@router.post("/api-keys")
async def create_api_key(request: APIKeyCreateRequest):
    """Create a new API key for external PropTech companies"""
    try:
        # Generate secure API key
        api_key = f"ps_live_{secrets.token_urlsafe(32)}"
        key_id = str(uuid4())
        
        key_data = {
            "id": key_id,
            "company_name": request.company_name,
            "api_key": api_key,
            "email": request.email,
            "is_active": True,
            "rate_limit_per_minute": request.rate_limit_per_minute,
            "rate_limit_per_day": request.rate_limit_per_day,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "last_used_at": None,
            "total_requests": 0
        }
        
        await db.api_keys.insert_one(key_data)
        
        return APIKeyResponse(
            success=True,
            api_key=api_key,
            message=f"API key created for {request.company_name}. Keep this key secure!"
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api-keys")
async def list_api_keys():
    """List all API keys (admin only)"""
    try:
        keys = await db.api_keys.find(
            {},
            {"_id": 0, "api_key": 0}  # Don't expose full API key
        ).to_list(100)
        
        # Mask API keys
        for key in keys:
            if "api_key" in key:
                key["api_key_preview"] = key["api_key"][:10] + "..."
        
        return {"api_keys": keys}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/api-keys/{key_id}")
async def revoke_api_key(key_id: str):
    """Revoke an API key"""
    try:
        result = await db.api_keys.update_one(
            {"id": key_id},
            {"$set": {"is_active": False}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="API key not found")
        
        return {"success": True, "message": "API key revoked"}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ LEAD TO TENANT CONVERSION ============

@router.post("/{lead_id}/convert-to-tenant")
async def convert_lead_to_tenant(lead_id: str, agent_id: str = Query(...)):
    """Convert a qualified lead to a tenant (for rental properties)"""
    try:
        # Get the lead
        lead = await db.leads.find_one({"id": lead_id, "agent_id": agent_id})
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found")
        
        buyer = lead.get("buyer", {})
        
        # Check if tenant already exists with this email
        existing = await db.tenants.find_one({"email": buyer.get("email")})
        if existing:
            raise HTTPException(status_code=400, detail="A tenant with this email already exists")
        
        # Parse name into first/last
        full_name = buyer.get("name", "").strip()
        name_parts = full_name.split(" ", 1)
        first_name = name_parts[0] if name_parts else "Unknown"
        last_name = name_parts[1] if len(name_parts) > 1 else ""
        
        # Create tenant record
        tenant_data = {
            "first_name": first_name,
            "last_name": last_name,
            "email": buyer.get("email", ""),
            "phone": buyer.get("phone", ""),
            "nationality": None,
            "emirates_id": None,
            "passport_number": None,
            "occupation": None,
            "employer": None,
            "emergency_contact_name": None,
            "emergency_contact_phone": None,
            "notes": f"Converted from lead. Original lead ID: {lead_id}",
            "status": "pending",  # Pending verification
            "verification_status": {
                "emirates_id_verified": False,
                "passport_verified": False,
                "employment_verified": False,
                "references_verified": False
            },
            "lead_id": lead_id,  # Link back to original lead
            "property_id": lead.get("property_id"),
            "created_by": agent_id,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        result = await db.tenants.insert_one(tenant_data)
        tenant_id = str(result.inserted_id)
        
        # Update lead status to "won"
        await db.leads.update_one(
            {"id": lead_id},
            {
                "$set": {
                    "status": "won",
                    "converted_to_tenant_id": tenant_id,
                    "converted_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {
            "success": True,
            "tenant_id": tenant_id,
            "message": "Lead successfully converted to tenant. Please complete tenant verification."
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pipeline")
async def get_pipeline_view(agent_id: str = Query(...)):
    """Get pipeline view of all leads organized by status for rental flow"""
    try:
        pipeline_stages = {
            "new_leads": [],
            "contacted": [],
            "qualified": [],
            "negotiating": [],
            "won": [],
            "lost": []
        }
        
        # Get all leads for agent
        leads = await db.leads.find(
            {"agent_id": agent_id},
            {"_id": 0}
        ).sort("updated_at", -1).to_list(500)
        
        # Get scores for leads
        lead_scores = {}
        scores = await db.lead_scores.find({}, {"_id": 0}).to_list(1000)
        for score in scores:
            lead_scores[score.get("lead_id")] = score
        
        # Get property details
        property_ids = list(set([lead.get("property_id") for lead in leads if lead.get("property_id")]))
        properties = {}
        if property_ids:
            for pid in property_ids:
                try:
                    prop = await db.properties.find_one({"_id": ObjectId(pid)})
                    if prop:
                        prop["_id"] = str(prop["_id"])
                        properties[pid] = prop
                except Exception:
                    pass
        
        # Organize leads by status
        for lead in leads:
            status = lead.get("status", "new")
            stage_key = f"{status}_leads" if status == "new" else status
            
            if stage_key not in pipeline_stages:
                stage_key = "new_leads"
            
            # Add score and property info
            lead["score"] = lead_scores.get(lead["id"])
            lead["property"] = properties.get(lead.get("property_id"))
            
            pipeline_stages[stage_key].append(lead)
        
        return {
            "pipeline": pipeline_stages,
            "summary": {
                "total": len(leads),
                "new": len(pipeline_stages["new_leads"]),
                "contacted": len(pipeline_stages["contacted"]),
                "qualified": len(pipeline_stages["qualified"]),
                "negotiating": len(pipeline_stages["negotiating"]),
                "won": len(pipeline_stages["won"]),
                "lost": len(pipeline_stages["lost"])
            }
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Import ObjectId for pipeline
from bson import ObjectId
