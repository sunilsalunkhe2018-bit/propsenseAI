"""
Lead Scoring Models for PropSense AI
Pydantic models for leads, scores, and API management
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class LeadStatus(str, Enum):
    NEW = "new"
    CONTACTED = "contacted"
    QUALIFIED = "qualified"
    NEGOTIATING = "negotiating"
    WON = "won"
    LOST = "lost"


class LeadSource(str, Enum):
    WEBSITE = "website"
    REFERRAL = "referral"
    SOCIAL_MEDIA = "social_media"
    DIRECT = "direct"
    API = "api"


class EngagementType(str, Enum):
    VIEW = "view"
    SAVE = "save"
    INQUIRY = "inquiry"
    CALLBACK_REQUEST = "callback_request"
    TOUR_SCHEDULED = "tour_scheduled"


# Buyer Profile
class BuyerProfile(BaseModel):
    id: Optional[str] = None
    name: str
    email: str
    phone: Optional[str] = None
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    preferred_areas: List[str] = []
    preferred_property_types: List[str] = []
    bedrooms_min: Optional[int] = None
    bedrooms_max: Optional[int] = None
    pre_approved: bool = False
    investment_timeline: Optional[str] = None  # immediate, 1-3 months, 3-6 months, 6+ months
    buyer_type: Optional[str] = None  # first_time, investor, upgrade, relocating


# Communication Record
class CommunicationRecord(BaseModel):
    id: Optional[str] = None
    lead_id: str
    type: str  # email, call, message, meeting
    direction: str  # inbound, outbound
    subject: Optional[str] = None
    content: str
    sentiment: Optional[str] = None  # positive, neutral, negative
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    response_time_hours: Optional[float] = None


# Engagement Record
class EngagementRecord(BaseModel):
    property_id: str
    engagement_type: EngagementType
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    duration_seconds: Optional[int] = None  # for views


# Lead
class Lead(BaseModel):
    id: Optional[str] = None
    agent_id: str
    property_id: str
    buyer: BuyerProfile
    source: LeadSource = LeadSource.WEBSITE
    status: LeadStatus = LeadStatus.NEW
    communications: List[CommunicationRecord] = []
    engagements: List[EngagementRecord] = []
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    last_contact_at: Optional[datetime] = None


# Score Components
class ScoreBreakdown(BaseModel):
    market_trend_score: float = Field(ge=0, le=100, description="Score based on market conditions")
    buyer_profile_score: float = Field(ge=0, le=100, description="Score based on buyer fit")
    communication_score: float = Field(ge=0, le=100, description="Score based on engagement quality")
    property_match_score: float = Field(ge=0, le=100, description="Score based on property-buyer fit")
    engagement_score: float = Field(ge=0, le=100, description="Score based on buyer actions")
    financial_readiness_score: float = Field(ge=0, le=100, description="Score based on financial indicators")


# Next Step Recommendation
class NextStep(BaseModel):
    priority: int = Field(ge=1, le=5, description="1 is highest priority")
    action: str
    reasoning: str
    timing: str  # immediate, within_24h, within_week
    script_suggestion: Optional[str] = None


# Lead Score Result
class LeadScore(BaseModel):
    id: Optional[str] = None
    lead_id: str
    total_score: float = Field(ge=0, le=100)
    score_label: str  # hot, warm, cold
    breakdown: ScoreBreakdown
    next_steps: List[NextStep] = []
    ai_insights: str
    conversion_probability: float = Field(ge=0, le=100)
    recommended_priority: int = Field(ge=1, le=5)
    scored_at: datetime = Field(default_factory=datetime.utcnow)


# API Key for external PropTech companies
class APIKey(BaseModel):
    id: Optional[str] = None
    company_name: str
    api_key: str
    email: str
    is_active: bool = True
    rate_limit_per_minute: int = 60
    rate_limit_per_day: int = 10000
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_used_at: Optional[datetime] = None


# API Usage Record
class APIUsageRecord(BaseModel):
    api_key_id: str
    endpoint: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    response_time_ms: int
    status_code: int


# Request/Response Models for API
class LeadScoreRequest(BaseModel):
    buyer_profile: BuyerProfile
    property_id: str
    property_details: Optional[Dict[str, Any]] = None
    communication_history: List[Dict[str, Any]] = []
    engagement_history: List[Dict[str, Any]] = []
    market_context: Optional[Dict[str, Any]] = None


class LeadScoreResponse(BaseModel):
    success: bool
    score: Optional[LeadScore] = None
    error: Optional[str] = None
    request_id: str
    processing_time_ms: int


class APIKeyCreateRequest(BaseModel):
    company_name: str
    email: str
    rate_limit_per_minute: int = 60
    rate_limit_per_day: int = 10000


class APIKeyResponse(BaseModel):
    success: bool
    api_key: Optional[str] = None
    message: str
