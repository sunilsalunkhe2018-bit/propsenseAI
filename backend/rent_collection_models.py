"""
Rent Collection Models - Invoice, Payment, and Receipt Models
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date
from enum import Enum


class InvoiceStatus(str, Enum):
    DRAFT = "draft"
    SENT = "sent"
    PAID = "paid"
    PARTIALLY_PAID = "partially_paid"
    OVERDUE = "overdue"
    CANCELLED = "cancelled"


class PaymentMethod(str, Enum):
    BANK_TRANSFER = "bank_transfer"
    CASH = "cash"
    CHEQUE = "cheque"
    CARD = "card"
    ONLINE = "online"


class PaymentStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"


class ReminderType(str, Enum):
    UPCOMING = "upcoming"  # Before due date
    DUE_TODAY = "due_today"
    OVERDUE = "overdue"
    FINAL_NOTICE = "final_notice"


# ==================== INVOICE MODELS ====================

class InvoiceLineItem(BaseModel):
    description: str
    amount: float
    vat_rate: float = 5.0  # UAE VAT rate is 5%
    vat_amount: Optional[float] = None
    total: Optional[float] = None


class InvoiceCreate(BaseModel):
    lease_id: str
    tenant_id: str
    property_id: str
    due_date: date
    line_items: List[InvoiceLineItem]
    notes: Optional[str] = None
    auto_send: bool = False


class InvoiceUpdate(BaseModel):
    due_date: Optional[date] = None
    line_items: Optional[List[InvoiceLineItem]] = None
    notes: Optional[str] = None
    status: Optional[InvoiceStatus] = None


class InvoiceResponse(BaseModel):
    id: str
    invoice_number: str
    lease_id: str
    tenant_id: str
    property_id: str
    landlord_id: str
    due_date: str
    subtotal: float
    vat_total: float
    total_amount: float
    amount_paid: float
    balance_due: float
    line_items: List[dict]
    status: str
    sent_at: Optional[str] = None
    paid_at: Optional[str] = None
    notes: Optional[str] = None
    created_at: str
    updated_at: str


# ==================== PAYMENT MODELS ====================

class PaymentCreate(BaseModel):
    invoice_id: str
    amount: float
    payment_method: PaymentMethod
    payment_date: date
    reference_number: Optional[str] = None
    notes: Optional[str] = None


class PaymentResponse(BaseModel):
    id: str
    invoice_id: str
    receipt_number: str
    amount: float
    payment_method: str
    payment_date: str
    reference_number: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: str


# ==================== RECEIPT MODELS ====================

class ReceiptData(BaseModel):
    receipt_number: str
    invoice_number: str
    payment_date: str
    amount: float
    payment_method: str
    vat_number: Optional[str] = None
    
    # Landlord info
    landlord_name: str
    landlord_address: Optional[str] = None
    landlord_phone: Optional[str] = None
    landlord_email: Optional[str] = None
    
    # Tenant info
    tenant_name: str
    tenant_address: Optional[str] = None
    
    # Property info
    property_address: str
    
    # Payment details
    line_items: List[dict]
    subtotal: float
    vat_total: float
    total_amount: float


# ==================== REMINDER MODELS ====================

class ReminderCreate(BaseModel):
    invoice_id: str
    reminder_type: ReminderType
    scheduled_date: date
    message: Optional[str] = None


class ReminderResponse(BaseModel):
    id: str
    invoice_id: str
    reminder_type: str
    scheduled_date: str
    sent: bool
    sent_at: Optional[str] = None
    message: Optional[str] = None
    created_at: str


# ==================== STATISTICS MODELS ====================

class RentCollectionStats(BaseModel):
    total_invoiced: float
    total_collected: float
    total_outstanding: float
    collection_rate: float
    overdue_count: int
    overdue_amount: float
    upcoming_due: float
    monthly_breakdown: List[dict]
