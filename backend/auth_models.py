"""
Authentication Models for PropertySense AI
Supports JWT + Google OAuth with Role-Based Access Control
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class UserRole(str, Enum):
    BUYER = "buyer"
    SELLER = "seller"
    AGENT = "agent"
    ADMIN = "admin"


class UserBase(BaseModel):
    email: EmailStr
    name: str
    picture: Optional[str] = None


# Agent-specific details
class AgencyDetails(BaseModel):
    agency_name: str
    agency_license: Optional[str] = None  # RERA license number
    registered_address: str
    city: str = "Dubai"
    country: str = "UAE"


class BillingContact(BaseModel):
    name: str
    email: EmailStr
    phone: str


class UserCreate(UserBase):
    password: str
    role: UserRole = UserRole.BUYER
    # Agent-specific fields (optional, required only for agent role)
    agency_details: Optional[AgencyDetails] = None
    billing_contact: Optional[BillingContact] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(UserBase):
    user_id: str
    role: UserRole
    is_active: bool = True
    created_at: datetime

    class Config:
        from_attributes = True


class UserInDB(UserResponse):
    hashed_password: Optional[str] = None  # None for OAuth users
    auth_provider: str = "local"  # "local" or "google"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class SessionCreate(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime


class PropertyStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class PropertyApproval(BaseModel):
    property_id: str
    status: PropertyStatus
    admin_notes: Optional[str] = None
