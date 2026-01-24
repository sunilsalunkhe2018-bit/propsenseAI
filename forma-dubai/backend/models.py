"""
Form A Dubai - Data Models
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
from uuid import uuid4


class FormAStatus(str, Enum):
    DRAFT = "draft"
    DOCUMENTS_PENDING = "documents_pending"
    NOC_PENDING = "noc_pending"
    READY_FOR_SUBMISSION = "ready_for_submission"
    SUBMITTED_TO_DLD = "submitted_to_dld"
    AWAITING_OWNER_APPROVAL = "awaiting_owner_approval"
    OWNER_APPROVED = "owner_approved"
    ACTIVE = "active"
    EXPIRED = "expired"
    CANCELLED = "cancelled"


class SellerType(str, Enum):
    OWNER = "owner"
    COMPANY = "company"


class OwnerVerificationType(str, Enum):
    EMIRATES_ID = "emirates_id"
    DATE_OF_BIRTH = "date_of_birth"
    PASSPORT = "passport"


class PropertyDetails(BaseModel):
    title_deed_number: str
    title_deed_year: str
    property_type: str
    property_number: Optional[str] = None
    building_number: Optional[str] = None
    building_name: Optional[str] = None
    floor_number: Optional[str] = None
    plot_number: Optional[str] = None
    size_sqm: Optional[float] = None
    is_freehold: bool = True
    num_car_parks: Optional[int] = 0
    num_floors: Optional[int] = None
    facilities: List[str] = []
    additional_info: Optional[str] = None


class OwnerDetails(BaseModel):
    full_name: str
    email: EmailStr
    phone: str
    emirates_id: Optional[str] = None
    passport_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    verification_type: OwnerVerificationType = OwnerVerificationType.EMIRATES_ID
    nationality: Optional[str] = None
    address: Optional[str] = None


class FinancialDetails(BaseModel):
    asking_price: float
    currency: str = "AED"
    commission_percentage: Optional[float] = None
    commission_amount: Optional[float] = None


class ContractDetails(BaseModel):
    contract_start_date: str
    contract_end_date: str
    is_exclusive: bool = False
    special_conditions: Optional[str] = None


class DocumentType(str, Enum):
    TITLE_DEED = "title_deed"
    NOC = "noc"
    EMIRATES_ID = "emirates_id"
    PASSPORT = "passport"
    POWER_OF_ATTORNEY = "power_of_attorney"
    SIGNED_FORM_A = "signed_form_a"
    OTHER = "other"


class ActivityType(str, Enum):
    CREATED = "created"
    UPDATED = "updated"
    DOCUMENT_UPLOADED = "document_uploaded"
    NOC_GENERATED = "noc_generated"
    NOC_SIGNED_OWNER = "noc_signed_owner"
    NOC_SIGNED_BROKER = "noc_signed_broker"
    SUBMITTED_TO_DLD = "submitted_to_dld"
    OWNER_APPROVAL_SENT = "owner_approval_sent"
    OWNER_APPROVED = "owner_approved"
    OWNER_REJECTED = "owner_rejected"
    STATUS_CHANGED = "status_changed"


# Request/Response Models
class BrokerCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str
    company_name: Optional[str] = None
    rera_license: Optional[str] = None
    broker_card_number: Optional[str] = None


class BrokerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    company_name: Optional[str] = None
    rera_license: Optional[str] = None
    broker_card_number: Optional[str] = None


class OwnerPortalCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str


class FormAApplicationCreate(BaseModel):
    property_details: PropertyDetails
    owner_details: OwnerDetails
    seller_type: SellerType = SellerType.OWNER


class FormAApplicationUpdate(BaseModel):
    property_details: Optional[PropertyDetails] = None
    owner_details: Optional[OwnerDetails] = None
    financial_details: Optional[FinancialDetails] = None
    contract_details: Optional[ContractDetails] = None
    seller_type: Optional[SellerType] = None
    notes: Optional[str] = None


class OwnerApprovalAction(BaseModel):
    forma_id: str
    action: str  # approve, reject
    reason: Optional[str] = None


class PaymentStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"


class NotificationType(str, Enum):
    EMAIL = "email"
    WHATSAPP = "whatsapp"
    SMS = "sms"


class NotificationStatus(str, Enum):
    PENDING = "pending"
    SENT = "sent"
    DELIVERED = "delivered"
    FAILED = "failed"
