"""
Tenant and Lease Models for Property Management
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime, date
from enum import Enum


class LeaseStatus(str, Enum):
    DRAFT = "draft"
    PENDING_SIGNATURE = "pending_signature"
    ACTIVE = "active"
    EXPIRED = "expired"
    TERMINATED = "terminated"


class TenantStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    PENDING = "pending"


class PaymentStatus(str, Enum):
    PENDING = "pending"
    PAID = "paid"
    OVERDUE = "overdue"
    PARTIAL = "partial"


# Tenant Models
class TenantCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    emirates_id: Optional[str] = None
    passport_number: Optional[str] = None
    nationality: Optional[str] = None
    occupation: Optional[str] = None
    employer: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    notes: Optional[str] = None


class TenantUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    emirates_id: Optional[str] = None
    passport_number: Optional[str] = None
    nationality: Optional[str] = None
    occupation: Optional[str] = None
    employer: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[TenantStatus] = None


class TenantResponse(BaseModel):
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    emirates_id: Optional[str] = None
    passport_number: Optional[str] = None
    nationality: Optional[str] = None
    occupation: Optional[str] = None
    employer: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    notes: Optional[str] = None
    status: TenantStatus = TenantStatus.ACTIVE
    created_by: str
    created_at: datetime
    updated_at: datetime


# Lease Models
class LeaseCreate(BaseModel):
    property_id: str
    tenant_id: str
    start_date: date
    end_date: date
    monthly_rent: float
    security_deposit: float
    payment_day: int = Field(default=1, ge=1, le=28)  # Day of month rent is due
    terms: Optional[str] = None  # Custom terms to include
    utilities_included: List[str] = []  # e.g., ["water", "electricity"]
    pets_allowed: bool = False
    parking_included: bool = False
    furnished: bool = False


class LeaseUpdate(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    monthly_rent: Optional[float] = None
    security_deposit: Optional[float] = None
    payment_day: Optional[int] = None
    terms: Optional[str] = None
    status: Optional[LeaseStatus] = None


class LeaseGenerateRequest(BaseModel):
    property_id: str
    tenant_id: str
    start_date: date
    end_date: date
    monthly_rent: float
    security_deposit: float
    payment_day: int = 1
    utilities_included: List[str] = []
    pets_allowed: bool = False
    parking_included: bool = False
    furnished: bool = False
    custom_terms: Optional[str] = None


class LeaseSignRequest(BaseModel):
    lease_id: str
    signature_data: str  # Base64 encoded signature image
    signer_type: str  # "landlord" or "tenant"
    signed_at: Optional[datetime] = None


class LeaseResponse(BaseModel):
    id: str
    property_id: str
    tenant_id: str
    landlord_id: str
    start_date: date
    end_date: date
    monthly_rent: float
    security_deposit: float
    payment_day: int
    status: LeaseStatus
    lease_document: Optional[str] = None  # AI-generated lease text
    utilities_included: List[str] = []
    pets_allowed: bool = False
    parking_included: bool = False
    furnished: bool = False
    landlord_signature: Optional[str] = None
    landlord_signed_at: Optional[datetime] = None
    tenant_signature: Optional[str] = None
    tenant_signed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Notification Models
class NotificationType(str, Enum):
    LEASE_EXPIRY = "lease_expiry"
    RENT_DUE = "rent_due"
    RENT_OVERDUE = "rent_overdue"
    LEASE_SIGNED = "lease_signed"
    NEW_TENANT = "new_tenant"
    MAINTENANCE = "maintenance"


class NotificationCreate(BaseModel):
    user_id: str
    type: NotificationType
    title: str
    message: str
    related_id: Optional[str] = None  # lease_id, tenant_id, etc.
    read: bool = False


class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: NotificationType
    title: str
    message: str
    related_id: Optional[str] = None
    read: bool
    created_at: datetime
