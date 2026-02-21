"""
Rent Collection Routes - Invoice, Payment, and Receipt Management
"""

from fastapi import APIRouter, HTTPException, Request, Query, Response
from typing import List, Optional
from datetime import datetime, date, timedelta, timezone
from bson import ObjectId
import uuid

from rent_collection_models import (
    InvoiceStatus, PaymentMethod, PaymentStatus, ReminderType,
    InvoiceCreate, InvoiceUpdate, InvoiceLineItem,
    PaymentCreate, ReminderCreate,
    RentCollectionStats
)
from auth_routes import get_current_user
from auth_models import UserRole
from database import db

router = APIRouter(prefix="/rent-collection", tags=["rent-collection"])

# Collections
invoices_collection = db.rent_invoices
payments_collection = db.rent_payments
reminders_collection = db.rent_reminders
tenants_collection = db.tenants
leases_collection = db.leases
properties_collection = db.properties


# ==================== HELPER FUNCTIONS ====================

async def verify_landlord_access(request: Request):
    """Verify user is a landlord (seller/agent/admin)"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    allowed_roles = [UserRole.SELLER.value, UserRole.AGENT.value, UserRole.ADMIN.value]
    if user["role"] not in allowed_roles:
        raise HTTPException(
            status_code=403,
            detail="Only Sellers, Agents, or Admins can access rent collection"
        )
    return user


def serialize_doc(doc):
    """Serialize MongoDB document"""
    if doc:
        doc["id"] = str(doc.pop("_id"))
        for key, value in doc.items():
            if isinstance(value, datetime):
                doc[key] = value.isoformat()
            elif isinstance(value, date):
                doc[key] = str(value)
    return doc


def generate_invoice_number():
    """Generate unique invoice number"""
    now = datetime.now(timezone.utc)
    return f"INV-{now.strftime('%Y%m')}-{uuid.uuid4().hex[:6].upper()}"


def generate_receipt_number():
    """Generate unique receipt number"""
    now = datetime.now(timezone.utc)
    return f"RCP-{now.strftime('%Y%m')}-{uuid.uuid4().hex[:6].upper()}"


def calculate_invoice_totals(line_items: List[dict]) -> dict:
    """Calculate invoice totals with VAT"""
    subtotal = 0
    vat_total = 0
    
    calculated_items = []
    for item in line_items:
        amount = item.get("amount", 0)
        vat_rate = item.get("vat_rate", 5.0)
        vat_amount = round(amount * (vat_rate / 100), 2)
        item_total = amount + vat_amount
        
        calculated_items.append({
            "description": item.get("description", ""),
            "amount": amount,
            "vat_rate": vat_rate,
            "vat_amount": vat_amount,
            "total": item_total
        })
        
        subtotal += amount
        vat_total += vat_amount
    
    return {
        "line_items": calculated_items,
        "subtotal": round(subtotal, 2),
        "vat_total": round(vat_total, 2),
        "total_amount": round(subtotal + vat_total, 2)
    }


# ==================== INVOICE ENDPOINTS ====================

@router.get("/invoices")
async def get_invoices(
    request: Request,
    status: Optional[InvoiceStatus] = None,
    tenant_id: Optional[str] = None,
    property_id: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    overdue_only: bool = False
):
    """Get all invoices for the current landlord"""
    user = await verify_landlord_access(request)
    
    query = {"landlord_id": user["user_id"]}
    
    if status:
        query["status"] = status.value
    if tenant_id:
        query["tenant_id"] = tenant_id
    if property_id:
        query["property_id"] = property_id
    if from_date:
        query["due_date"] = {"$gte": datetime.combine(from_date, datetime.min.time())}
    if to_date:
        if "due_date" in query:
            query["due_date"]["$lte"] = datetime.combine(to_date, datetime.max.time())
        else:
            query["due_date"] = {"$lte": datetime.combine(to_date, datetime.max.time())}
    
    if overdue_only:
        query["status"] = InvoiceStatus.OVERDUE.value
    
    invoices = await invoices_collection.find(query).sort("due_date", -1).to_list(200)
    
    # Enrich with tenant and property info
    enriched_invoices = []
    for inv in invoices:
        inv = serialize_doc(inv)
        
        # Get tenant info
        if inv.get("tenant_id"):
            tenant = await tenants_collection.find_one({
                "_id": ObjectId(inv["tenant_id"]) if ObjectId.is_valid(inv["tenant_id"]) else None
            })
            if tenant:
                inv["tenant"] = {
                    "name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}",
                    "email": tenant.get("email"),
                    "phone": tenant.get("phone")
                }
        
        # Get property info
        if inv.get("property_id") and ObjectId.is_valid(inv["property_id"]):
            prop = await properties_collection.find_one({"_id": ObjectId(inv["property_id"])})
            if prop:
                inv["property"] = {
                    "title": prop.get("title"),
                    "address": f"{prop.get('location', {}).get('area', '')}, {prop.get('location', {}).get('city', '')}"
                }
        
        enriched_invoices.append(inv)
    
    return enriched_invoices


@router.get("/invoices/{invoice_id}")
async def get_invoice(request: Request, invoice_id: str):
    """Get a specific invoice with full details"""
    user = await verify_landlord_access(request)
    
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else invoice_id,
        "landlord_id": user["user_id"]
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    invoice = serialize_doc(invoice)
    
    # Get tenant info
    if invoice.get("tenant_id"):
        tenant = await tenants_collection.find_one({
            "_id": ObjectId(invoice["tenant_id"]) if ObjectId.is_valid(invoice["tenant_id"]) else None
        })
        if tenant:
            invoice["tenant"] = serialize_doc(tenant)
    
    # Get property info
    if invoice.get("property_id") and ObjectId.is_valid(invoice["property_id"]):
        prop = await properties_collection.find_one({"_id": ObjectId(invoice["property_id"])})
        if prop:
            prop["_id"] = str(prop["_id"])
            invoice["property"] = prop
    
    # Get payments for this invoice
    payments = await payments_collection.find({"invoice_id": invoice_id}).to_list(100)
    invoice["payments"] = [serialize_doc(p) for p in payments]
    
    return invoice


@router.post("/invoices")
async def create_invoice(request: Request, invoice_data: InvoiceCreate):
    """Create a new rent invoice"""
    user = await verify_landlord_access(request)
    
    # Verify lease exists and belongs to user
    lease = await leases_collection.find_one({
        "_id": ObjectId(invoice_data.lease_id) if ObjectId.is_valid(invoice_data.lease_id) else None,
        "landlord_id": user["user_id"]
    })
    
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    
    # Calculate totals
    totals = calculate_invoice_totals([item.dict() for item in invoice_data.line_items])
    
    invoice_doc = {
        "invoice_number": generate_invoice_number(),
        "lease_id": invoice_data.lease_id,
        "tenant_id": invoice_data.tenant_id,
        "property_id": invoice_data.property_id,
        "landlord_id": user["user_id"],
        "due_date": datetime.combine(invoice_data.due_date, datetime.min.time()),
        "line_items": totals["line_items"],
        "subtotal": totals["subtotal"],
        "vat_total": totals["vat_total"],
        "total_amount": totals["total_amount"],
        "amount_paid": 0,
        "balance_due": totals["total_amount"],
        "status": InvoiceStatus.DRAFT.value,
        "notes": invoice_data.notes,
        "sent_at": None,
        "paid_at": None,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    result = await invoices_collection.insert_one(invoice_doc)
    invoice_doc["_id"] = result.inserted_id
    
    # Auto-send if requested
    if invoice_data.auto_send:
        await invoices_collection.update_one(
            {"_id": result.inserted_id},
            {"$set": {"status": InvoiceStatus.SENT.value, "sent_at": datetime.now(timezone.utc)}}
        )
        invoice_doc["status"] = InvoiceStatus.SENT.value
        invoice_doc["sent_at"] = datetime.now(timezone.utc)
        
        # Create automatic reminders
        await create_automatic_reminders(str(result.inserted_id), invoice_data.due_date)
    
    return serialize_doc(invoice_doc)


@router.put("/invoices/{invoice_id}")
async def update_invoice(request: Request, invoice_id: str, invoice_data: InvoiceUpdate):
    """Update an invoice"""
    user = await verify_landlord_access(request)
    
    # Get existing invoice
    existing = await invoices_collection.find_one({
        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else invoice_id,
        "landlord_id": user["user_id"]
    })
    
    if not existing:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Can only update draft or sent invoices
    if existing["status"] in [InvoiceStatus.PAID.value, InvoiceStatus.CANCELLED.value]:
        raise HTTPException(status_code=400, detail="Cannot update paid or cancelled invoices")
    
    update_data = {"updated_at": datetime.now(timezone.utc)}
    
    if invoice_data.due_date:
        update_data["due_date"] = datetime.combine(invoice_data.due_date, datetime.min.time())
    
    if invoice_data.line_items:
        totals = calculate_invoice_totals([item.dict() for item in invoice_data.line_items])
        update_data.update({
            "line_items": totals["line_items"],
            "subtotal": totals["subtotal"],
            "vat_total": totals["vat_total"],
            "total_amount": totals["total_amount"],
            "balance_due": totals["total_amount"] - existing.get("amount_paid", 0)
        })
    
    if invoice_data.notes is not None:
        update_data["notes"] = invoice_data.notes
    
    if invoice_data.status:
        update_data["status"] = invoice_data.status.value
        if invoice_data.status == InvoiceStatus.SENT:
            update_data["sent_at"] = datetime.now(timezone.utc)
    
    await invoices_collection.update_one(
        {"_id": ObjectId(invoice_id)},
        {"$set": update_data}
    )
    
    invoice = await invoices_collection.find_one({"_id": ObjectId(invoice_id)})
    return serialize_doc(invoice)


@router.post("/invoices/{invoice_id}/send")
async def send_invoice(request: Request, invoice_id: str):
    """Mark invoice as sent and create reminders"""
    user = await verify_landlord_access(request)
    
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else invoice_id,
        "landlord_id": user["user_id"]
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if invoice["status"] != InvoiceStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Invoice already sent")
    
    await invoices_collection.update_one(
        {"_id": ObjectId(invoice_id)},
        {
            "$set": {
                "status": InvoiceStatus.SENT.value,
                "sent_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )
    
    # Create automatic reminders
    due_date = invoice["due_date"].date() if isinstance(invoice["due_date"], datetime) else invoice["due_date"]
    await create_automatic_reminders(invoice_id, due_date)
    
    return {"success": True, "message": "Invoice sent successfully"}


@router.delete("/invoices/{invoice_id}")
async def delete_invoice(request: Request, invoice_id: str):
    """Cancel/delete an invoice"""
    user = await verify_landlord_access(request)
    
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else invoice_id,
        "landlord_id": user["user_id"]
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # If paid, cannot delete
    if invoice["status"] == InvoiceStatus.PAID.value:
        raise HTTPException(status_code=400, detail="Cannot delete paid invoices")
    
    # If has payments, mark as cancelled instead of deleting
    payments_count = await payments_collection.count_documents({"invoice_id": invoice_id})
    
    if payments_count > 0:
        await invoices_collection.update_one(
            {"_id": ObjectId(invoice_id)},
            {"$set": {"status": InvoiceStatus.CANCELLED.value, "updated_at": datetime.now(timezone.utc)}}
        )
        return {"success": True, "message": "Invoice cancelled"}
    else:
        await invoices_collection.delete_one({"_id": ObjectId(invoice_id)})
        # Also delete reminders
        await reminders_collection.delete_many({"invoice_id": invoice_id})
        return {"success": True, "message": "Invoice deleted"}


# ==================== PAYMENT ENDPOINTS ====================

@router.get("/payments")
async def get_payments(
    request: Request,
    invoice_id: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None
):
    """Get all payments"""
    user = await verify_landlord_access(request)
    
    # Get invoices for this landlord first
    landlord_invoices = await invoices_collection.find(
        {"landlord_id": user["user_id"]},
        {"_id": 1}
    ).to_list(1000)
    
    invoice_ids = [str(inv["_id"]) for inv in landlord_invoices]
    
    query = {"invoice_id": {"$in": invoice_ids}}
    
    if invoice_id:
        query["invoice_id"] = invoice_id
    
    if from_date:
        query["payment_date"] = {"$gte": datetime.combine(from_date, datetime.min.time())}
    if to_date:
        if "payment_date" in query:
            query["payment_date"]["$lte"] = datetime.combine(to_date, datetime.max.time())
        else:
            query["payment_date"] = {"$lte": datetime.combine(to_date, datetime.max.time())}
    
    payments = await payments_collection.find(query).sort("payment_date", -1).to_list(200)
    
    # Enrich with invoice info
    enriched_payments = []
    for payment in payments:
        payment = serialize_doc(payment)
        
        invoice = await invoices_collection.find_one({"_id": ObjectId(payment["invoice_id"])})
        if invoice:
            payment["invoice"] = {
                "invoice_number": invoice.get("invoice_number"),
                "total_amount": invoice.get("total_amount"),
                "due_date": invoice.get("due_date").isoformat() if invoice.get("due_date") else None
            }
            
            # Get tenant info
            if invoice.get("tenant_id"):
                tenant = await tenants_collection.find_one({
                    "_id": ObjectId(invoice["tenant_id"]) if ObjectId.is_valid(invoice["tenant_id"]) else None
                })
                if tenant:
                    payment["tenant"] = {
                        "name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}"
                    }
        
        enriched_payments.append(payment)
    
    return enriched_payments


@router.post("/payments")
async def record_payment(request: Request, payment_data: PaymentCreate):
    """Record a payment for an invoice"""
    user = await verify_landlord_access(request)
    
    # Verify invoice exists and belongs to user
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(payment_data.invoice_id) if ObjectId.is_valid(payment_data.invoice_id) else None,
        "landlord_id": user["user_id"]
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if invoice["status"] == InvoiceStatus.CANCELLED.value:
        raise HTTPException(status_code=400, detail="Cannot record payment for cancelled invoice")
    
    # Validate payment amount
    if payment_data.amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be positive")
    
    if payment_data.amount > invoice["balance_due"]:
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount exceeds balance due (AED {invoice['balance_due']})"
        )
    
    payment_doc = {
        "invoice_id": payment_data.invoice_id,
        "receipt_number": generate_receipt_number(),
        "amount": payment_data.amount,
        "payment_method": payment_data.payment_method.value,
        "payment_date": datetime.combine(payment_data.payment_date, datetime.min.time()),
        "reference_number": payment_data.reference_number,
        "status": PaymentStatus.COMPLETED.value,
        "notes": payment_data.notes,
        "recorded_by": user["user_id"],
        "created_at": datetime.now(timezone.utc)
    }
    
    result = await payments_collection.insert_one(payment_doc)
    payment_doc["_id"] = result.inserted_id
    
    # Update invoice
    new_amount_paid = invoice["amount_paid"] + payment_data.amount
    new_balance_due = invoice["total_amount"] - new_amount_paid
    
    update_data = {
        "amount_paid": new_amount_paid,
        "balance_due": new_balance_due,
        "updated_at": datetime.now(timezone.utc)
    }
    
    # Update status based on payment
    if new_balance_due <= 0:
        update_data["status"] = InvoiceStatus.PAID.value
        update_data["paid_at"] = datetime.now(timezone.utc)
    elif new_amount_paid > 0:
        update_data["status"] = InvoiceStatus.PARTIALLY_PAID.value
    
    await invoices_collection.update_one(
        {"_id": ObjectId(payment_data.invoice_id)},
        {"$set": update_data}
    )
    
    return serialize_doc(payment_doc)


@router.get("/payments/{payment_id}/receipt")
async def get_receipt(request: Request, payment_id: str):
    """Get VAT-compliant receipt for a payment"""
    user = await verify_landlord_access(request)
    
    payment = await payments_collection.find_one({
        "_id": ObjectId(payment_id) if ObjectId.is_valid(payment_id) else payment_id
    })
    
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    # Get invoice
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(payment["invoice_id"]),
        "landlord_id": user["user_id"]
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Get tenant info
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(invoice["tenant_id"]) if ObjectId.is_valid(invoice["tenant_id"]) else None
    })
    
    # Get property info
    prop = None
    if invoice.get("property_id") and ObjectId.is_valid(invoice["property_id"]):
        prop = await properties_collection.find_one({"_id": ObjectId(invoice["property_id"])})
    
    receipt_data = {
        "receipt_number": payment.get("receipt_number"),
        "invoice_number": invoice.get("invoice_number"),
        "payment_date": payment.get("payment_date").isoformat() if payment.get("payment_date") else None,
        "amount": payment.get("amount"),
        "payment_method": payment.get("payment_method"),
        "reference_number": payment.get("reference_number"),
        
        # Landlord info (user)
        "landlord_name": user.get("name", "Property Owner"),
        "landlord_email": user.get("email"),
        "landlord_phone": user.get("phone"),
        "vat_number": user.get("vat_number"),  # TRN - Tax Registration Number
        
        # Tenant info
        "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Tenant",
        "tenant_email": tenant.get("email") if tenant else None,
        "tenant_phone": tenant.get("phone") if tenant else None,
        
        # Property info
        "property_address": f"{prop.get('location', {}).get('address', '')}, {prop.get('location', {}).get('area', '')}, {prop.get('location', {}).get('city', '')}" if prop else "Property",
        
        # Invoice details
        "line_items": invoice.get("line_items", []),
        "subtotal": invoice.get("subtotal", 0),
        "vat_total": invoice.get("vat_total", 0),
        "total_amount": invoice.get("total_amount", 0),
        "amount_paid": payment.get("amount", 0),
        
        # Compliance
        "vat_rate": 5.0,
        "currency": "AED",
        "generated_at": datetime.now(timezone.utc).isoformat()
    }
    
    return receipt_data


# ==================== REMINDER ENDPOINTS ====================

async def create_automatic_reminders(invoice_id: str, due_date: date):
    """Create automatic payment reminders for an invoice"""
    reminders = [
        # 7 days before due date
        {
            "invoice_id": invoice_id,
            "reminder_type": ReminderType.UPCOMING.value,
            "scheduled_date": datetime.combine(due_date - timedelta(days=7), datetime.min.time()),
            "sent": False,
            "message": "Your rent payment is due in 7 days.",
            "created_at": datetime.now(timezone.utc)
        },
        # 3 days before due date
        {
            "invoice_id": invoice_id,
            "reminder_type": ReminderType.UPCOMING.value,
            "scheduled_date": datetime.combine(due_date - timedelta(days=3), datetime.min.time()),
            "sent": False,
            "message": "Your rent payment is due in 3 days.",
            "created_at": datetime.now(timezone.utc)
        },
        # On due date
        {
            "invoice_id": invoice_id,
            "reminder_type": ReminderType.DUE_TODAY.value,
            "scheduled_date": datetime.combine(due_date, datetime.min.time()),
            "sent": False,
            "message": "Your rent payment is due today.",
            "created_at": datetime.now(timezone.utc)
        },
        # 3 days after due date (overdue)
        {
            "invoice_id": invoice_id,
            "reminder_type": ReminderType.OVERDUE.value,
            "scheduled_date": datetime.combine(due_date + timedelta(days=3), datetime.min.time()),
            "sent": False,
            "message": "Your rent payment is overdue. Please pay immediately.",
            "created_at": datetime.now(timezone.utc)
        },
        # 7 days after due date (final notice)
        {
            "invoice_id": invoice_id,
            "reminder_type": ReminderType.FINAL_NOTICE.value,
            "scheduled_date": datetime.combine(due_date + timedelta(days=7), datetime.min.time()),
            "sent": False,
            "message": "FINAL NOTICE: Your rent payment is significantly overdue.",
            "created_at": datetime.now(timezone.utc)
        }
    ]
    
    # Only create reminders for future dates
    today = datetime.now(timezone.utc).date()
    future_reminders = [r for r in reminders if r["scheduled_date"].date() >= today]
    
    if future_reminders:
        await reminders_collection.insert_many(future_reminders)


@router.get("/reminders")
async def get_reminders(
    request: Request,
    invoice_id: Optional[str] = None,
    pending_only: bool = False
):
    """Get payment reminders"""
    user = await verify_landlord_access(request)
    
    # Get invoices for this landlord
    landlord_invoices = await invoices_collection.find(
        {"landlord_id": user["user_id"]},
        {"_id": 1}
    ).to_list(1000)
    
    invoice_ids = [str(inv["_id"]) for inv in landlord_invoices]
    
    query = {"invoice_id": {"$in": invoice_ids}}
    
    if invoice_id:
        query["invoice_id"] = invoice_id
    
    if pending_only:
        query["sent"] = False
        query["scheduled_date"] = {"$lte": datetime.now(timezone.utc)}
    
    reminders = await reminders_collection.find(query).sort("scheduled_date", 1).to_list(200)
    return [serialize_doc(r) for r in reminders]


@router.post("/reminders/{reminder_id}/send")
async def send_reminder(request: Request, reminder_id: str):
    """Mark a reminder as sent"""
    user = await verify_landlord_access(request)
    
    reminder = await reminders_collection.find_one({
        "_id": ObjectId(reminder_id) if ObjectId.is_valid(reminder_id) else reminder_id
    })
    
    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")
    
    # Verify invoice belongs to user
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(reminder["invoice_id"]),
        "landlord_id": user["user_id"]
    })
    
    if not invoice:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await reminders_collection.update_one(
        {"_id": ObjectId(reminder_id)},
        {"$set": {"sent": True, "sent_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "message": "Reminder marked as sent"}


# ==================== STATISTICS ENDPOINTS ====================

@router.get("/statistics")
async def get_rent_statistics(
    request: Request,
    year: Optional[int] = None,
    month: Optional[int] = None
):
    """Get rent collection statistics"""
    user = await verify_landlord_access(request)
    
    base_query = {"landlord_id": user["user_id"]}
    
    # Get all invoices
    all_invoices = await invoices_collection.find(base_query).to_list(1000)
    
    # Calculate totals
    total_invoiced = sum(inv.get("total_amount", 0) for inv in all_invoices if inv["status"] != InvoiceStatus.CANCELLED.value)
    total_collected = sum(inv.get("amount_paid", 0) for inv in all_invoices)
    total_outstanding = sum(inv.get("balance_due", 0) for inv in all_invoices if inv["status"] not in [InvoiceStatus.PAID.value, InvoiceStatus.CANCELLED.value])
    
    # Overdue invoices
    today = datetime.now(timezone.utc)
    overdue_invoices = [inv for inv in all_invoices if 
                       inv["status"] not in [InvoiceStatus.PAID.value, InvoiceStatus.CANCELLED.value] and
                       inv.get("due_date") and inv["due_date"] < today]
    
    overdue_count = len(overdue_invoices)
    overdue_amount = sum(inv.get("balance_due", 0) for inv in overdue_invoices)
    
    # Update overdue statuses
    for inv in overdue_invoices:
        if inv["status"] != InvoiceStatus.OVERDUE.value:
            await invoices_collection.update_one(
                {"_id": inv["_id"]},
                {"$set": {"status": InvoiceStatus.OVERDUE.value}}
            )
    
    # Upcoming due (next 30 days)
    thirty_days = today + timedelta(days=30)
    upcoming_invoices = [inv for inv in all_invoices if
                        inv["status"] == InvoiceStatus.SENT.value and
                        inv.get("due_date") and today <= inv["due_date"] <= thirty_days]
    upcoming_due = sum(inv.get("balance_due", 0) for inv in upcoming_invoices)
    
    # Collection rate
    collection_rate = (total_collected / total_invoiced * 100) if total_invoiced > 0 else 0
    
    # Monthly breakdown (last 12 months)
    monthly_breakdown = []
    for i in range(12):
        month_date = today - timedelta(days=30 * i)
        month_start = month_date.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if month_date.month == 12:
            month_end = month_start.replace(year=month_start.year + 1, month=1)
        else:
            month_end = month_start.replace(month=month_start.month + 1)
        
        month_invoices = [inv for inv in all_invoices if
                        inv.get("due_date") and month_start <= inv["due_date"] < month_end]
        
        month_invoiced = sum(inv.get("total_amount", 0) for inv in month_invoices if inv["status"] != InvoiceStatus.CANCELLED.value)
        month_collected = sum(inv.get("amount_paid", 0) for inv in month_invoices)
        
        monthly_breakdown.append({
            "month": month_start.strftime("%Y-%m"),
            "month_name": month_start.strftime("%B %Y"),
            "invoiced": round(month_invoiced, 2),
            "collected": round(month_collected, 2),
            "outstanding": round(month_invoiced - month_collected, 2)
        })
    
    monthly_breakdown.reverse()  # Oldest first
    
    return {
        "total_invoiced": round(total_invoiced, 2),
        "total_collected": round(total_collected, 2),
        "total_outstanding": round(total_outstanding, 2),
        "collection_rate": round(collection_rate, 1),
        "overdue_count": overdue_count,
        "overdue_amount": round(overdue_amount, 2),
        "upcoming_due": round(upcoming_due, 2),
        "monthly_breakdown": monthly_breakdown
    }


# ==================== BULK INVOICE GENERATION ====================

@router.post("/invoices/generate-recurring")
async def generate_recurring_invoices(request: Request):
    """Generate recurring invoices for all active leases"""
    user = await verify_landlord_access(request)
    
    # Get all active leases
    active_leases = await leases_collection.find({
        "landlord_id": user["user_id"],
        "status": "active"
    }).to_list(100)
    
    created_invoices = []
    today = datetime.now(timezone.utc).date()
    
    for lease in active_leases:
        # Check if invoice already exists for this month
        month_start = today.replace(day=1)
        existing = await invoices_collection.find_one({
            "lease_id": str(lease["_id"]),
            "due_date": {"$gte": datetime.combine(month_start, datetime.min.time())}
        })
        
        if existing:
            continue  # Invoice already exists for this month
        
        # Determine due date based on lease payment_day
        payment_day = lease.get("payment_day", 1)
        due_date = today.replace(day=min(payment_day, 28))  # Handle months with fewer days
        
        if due_date < today:
            # Move to next month if payment day has passed
            if due_date.month == 12:
                due_date = due_date.replace(year=due_date.year + 1, month=1)
            else:
                due_date = due_date.replace(month=due_date.month + 1)
        
        # Create invoice
        monthly_rent = lease.get("monthly_rent", 0)
        line_items = [{
            "description": f"Monthly Rent - {due_date.strftime('%B %Y')}",
            "amount": monthly_rent,
            "vat_rate": 0  # Residential rent is VAT exempt in UAE
        }]
        
        totals = calculate_invoice_totals(line_items)
        
        invoice_doc = {
            "invoice_number": generate_invoice_number(),
            "lease_id": str(lease["_id"]),
            "tenant_id": lease["tenant_id"],
            "property_id": lease["property_id"],
            "landlord_id": user["user_id"],
            "due_date": datetime.combine(due_date, datetime.min.time()),
            "line_items": totals["line_items"],
            "subtotal": totals["subtotal"],
            "vat_total": totals["vat_total"],
            "total_amount": totals["total_amount"],
            "amount_paid": 0,
            "balance_due": totals["total_amount"],
            "status": InvoiceStatus.DRAFT.value,
            "notes": None,
            "sent_at": None,
            "paid_at": None,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        result = await invoices_collection.insert_one(invoice_doc)
        invoice_doc["_id"] = result.inserted_id
        created_invoices.append(serialize_doc(invoice_doc))
    
    return {
        "success": True,
        "message": f"Generated {len(created_invoices)} invoice(s)",
        "invoices": created_invoices
    }
