"""
Form A Dubai - Data Models
Comprehensive models for Form A application workflow
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
from uuid import uuid4


class FormAStatus(str, Enum):
    """Workflow stages for Form A application"""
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


# ============== Property Details ==============

class PropertyDetails(BaseModel):
    """Property information for Form A"""
    title_deed_number: str
    title_deed_year: str
    property_type: str  # Apartment, Villa, etc.
    property_number: Optional[str] = None
    building_number: Optional[str] = None
    building_name: Optional[str] = None
    floor_number: Optional[str] = None
    plot_number: Optional[str] = None
    size_sqm: Optional[float] = None
    is_freehold: bool = True
    num_car_parks: Optional[int] = 0
    num_floors: Optional[int] = None
    num_shops: Optional[int] = None
    facilities: List[str] = []
    additional_info: Optional[str] = None


# ============== Owner Details ==============

class OwnerDetails(BaseModel):
    """Property owner information"""
    full_name: str
    email: EmailStr
    phone: str
    emirates_id: Optional[str] = None
    passport_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    verification_type: OwnerVerificationType = OwnerVerificationType.EMIRATES_ID
    nationality: Optional[str] = None
    address: Optional[str] = None


# ============== Financial Details ==============

class FinancialDetails(BaseModel):
    """Financial terms for Form A"""
    asking_price: float
    currency: str = "AED"
    commission_percentage: Optional[float] = None
    commission_amount: Optional[float] = None
    is_seller_covering_marketing: bool = False
    noc_from_developer: bool = False


# ============== Contract Details ==============

class ContractDetails(BaseModel):
    """Form A contract terms"""
    contract_start_date: str
    contract_end_date: str
    is_exclusive: bool = False
    special_conditions: Optional[str] = None


# ============== Document Models ==============

class DocumentType(str, Enum):
    TITLE_DEED = "title_deed"
    NOC = "noc"
    EMIRATES_ID = "emirates_id"
    PASSPORT = "passport"
    POWER_OF_ATTORNEY = "power_of_attorney"
    SIGNED_FORM_A = "signed_form_a"
    OTHER = "other"


class Document(BaseModel):
    """Document attachment"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    document_type: DocumentType
    filename: str
    file_url: str
    uploaded_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    uploaded_by: str
    is_verified: bool = False


# ============== NOC Document ==============

class NOCDocument(BaseModel):
    """No Objection Certificate document"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    forma_id: str
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    pdf_url: Optional[str] = None
    owner_signed: bool = False
    owner_signature_url: Optional[str] = None
    owner_signed_at: Optional[str] = None
    owner_ip_address: Optional[str] = None
    broker_signed: bool = False
    broker_signature_url: Optional[str] = None
    broker_signed_at: Optional[str] = None


# ============== Activity Log ==============

class ActivityType(str, Enum):
    CREATED = "created"
    UPDATED = "updated"
    DOCUMENT_UPLOADED = "document_uploaded"
    NOC_GENERATED = "noc_generated"
    NOC_SIGNED_OWNER = "noc_signed_owner"
    NOC_SIGNED_BROKER = "noc_signed_broker"
    SUBMITTED_TO_DLD = "submitted_to_dld"
    DLD_CONTRACT_ENTERED = "dld_contract_entered"
    OWNER_APPROVAL_SENT = "owner_approval_sent"
    OWNER_APPROVED = "owner_approved"
    OWNER_REJECTED = "owner_rejected"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    REMINDER_SENT = "reminder_sent"


class ActivityLog(BaseModel):
    """Activity tracking for Form A"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    activity_type: ActivityType
    description: str
    performed_by: str
    performed_by_role: str  # broker, owner, system
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    metadata: Dict[str, Any] = {}


# ============== Main Form A Application ==============

class FormAApplicationCreate(BaseModel):
    """Create new Form A application"""
    property_details: PropertyDetails
    owner_details: OwnerDetails
    seller_type: SellerType = SellerType.OWNER


class FormAApplicationUpdate(BaseModel):
    """Update Form A application"""
    property_details: Optional[PropertyDetails] = None
    owner_details: Optional[OwnerDetails] = None
    financial_details: Optional[FinancialDetails] = None
    contract_details: Optional[ContractDetails] = None
    seller_type: Optional[SellerType] = None
    notes: Optional[str] = None


class FormAApplication(BaseModel):
    """Complete Form A application"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    broker_id: str
    status: FormAStatus = FormAStatus.DRAFT
    
    # Core details
    seller_type: SellerType = SellerType.OWNER
    property_details: PropertyDetails
    owner_details: OwnerDetails
    financial_details: Optional[FinancialDetails] = None
    contract_details: Optional[ContractDetails] = None
    
    # DLD Integration
    dld_contract_number: Optional[str] = None
    dld_submitted_at: Optional[str] = None
    
    # Documents
    documents: List[Document] = []
    noc_document: Optional[NOCDocument] = None
    
    # Activity tracking
    activity_log: List[ActivityLog] = []
    
    # Timestamps
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    
    # Notifications
    owner_notification_sent: bool = False
    owner_notification_sent_at: Optional[str] = None
    owner_approval_link: Optional[str] = None
    
    # Expiry tracking
    contract_expiry_date: Optional[str] = None
    expiry_reminder_sent: bool = False
    
    # Notes
    notes: Optional[str] = None


# ============== Broker Models ==============

class BrokerCreate(BaseModel):
    """Create broker account (Form A Dubai standalone)"""
    email: EmailStr
    password: str
    name: str
    phone: str
    company_name: Optional[str] = None
    rera_license: Optional[str] = None
    broker_card_number: Optional[str] = None


class BrokerUpdate(BaseModel):
    """Update broker profile"""
    name: Optional[str] = None
    phone: Optional[str] = None
    company_name: Optional[str] = None
    rera_license: Optional[str] = None
    broker_card_number: Optional[str] = None
    profile_picture: Optional[str] = None


class BrokerProfile(BaseModel):
    """Broker profile response"""
    id: str
    email: str
    name: str
    phone: str
    company_name: Optional[str] = None
    rera_license: Optional[str] = None
    broker_card_number: Optional[str] = None
    profile_picture: Optional[str] = None
    is_verified: bool = False
    created_at: str
    total_applications: int = 0
    active_applications: int = 0


# ============== Owner Portal Models ==============

class OwnerPortalCreate(BaseModel):
    """Create owner portal account"""
    email: EmailStr
    password: str
    name: str
    phone: str


class OwnerPortalProfile(BaseModel):
    """Owner portal profile"""
    id: str
    email: str
    name: str
    phone: str
    created_at: str
    pending_approvals: int = 0
    total_properties: int = 0


class OwnerApprovalRequest(BaseModel):
    """Owner approval request details"""
    forma_id: str
    broker_name: str
    broker_company: Optional[str]
    broker_phone: str
    broker_email: str
    property_details: PropertyDetails
    financial_details: Optional[FinancialDetails]
    contract_details: Optional[ContractDetails]
    noc_document_url: Optional[str]
    status: str
    requested_at: str


class OwnerApprovalAction(BaseModel):
    """Owner approval/rejection action"""
    forma_id: str
    action: str  # approve, reject
    reason: Optional[str] = None  # Required for rejection


# ============== Payment Models ==============

class PaymentStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"


class Payment(BaseModel):
    """Payment record for Form A application"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    broker_id: str
    forma_id: str
    amount: float
    currency: str = "AED"
    status: PaymentStatus = PaymentStatus.PENDING
    payment_method: Optional[str] = None
    transaction_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    completed_at: Optional[str] = None


# ============== Notification Models ==============

class NotificationType(str, Enum):
    EMAIL = "email"
    WHATSAPP = "whatsapp"
    SMS = "sms"


class NotificationStatus(str, Enum):
    PENDING = "pending"
    SENT = "sent"
    DELIVERED = "delivered"
    FAILED = "failed"


class Notification(BaseModel):
    """Notification record"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    forma_id: str
    recipient_type: str  # broker, owner
    recipient_id: str
    recipient_email: Optional[str] = None
    recipient_phone: Optional[str] = None
    notification_type: NotificationType
    subject: str
    message: str
    status: NotificationStatus = NotificationStatus.PENDING
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    sent_at: Optional[str] = None
    delivered_at: Optional[str] = None
    error_message: Optional[str] = None


# ============== API Integration Models ==============

class OwnerAPIKey(BaseModel):
    """API key for owner system integration"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    owner_id: str
    api_key: str
    name: str
    permissions: List[str] = ["read"]  # read, write, webhook
    webhook_url: Optional[str] = None
    is_active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    last_used_at: Optional[str] = None


class WebhookEvent(BaseModel):
    """Webhook event payload"""
    event_type: str
    forma_id: str
    timestamp: str
    data: Dict[str, Any]


# ============== Dashboard Stats ==============

class BrokerDashboardStats(BaseModel):
    """Broker dashboard statistics"""
    total_applications: int = 0
    draft: int = 0
    pending_noc: int = 0
    pending_submission: int = 0
    awaiting_approval: int = 0
    active: int = 0
    expired: int = 0
    expiring_soon: int = 0  # Within 30 days


class OwnerDashboardStats(BaseModel):
    """Owner dashboard statistics"""
    pending_approvals: int = 0
    active_authorizations: int = 0
    expired_authorizations: int = 0
    total_properties: int = 0
