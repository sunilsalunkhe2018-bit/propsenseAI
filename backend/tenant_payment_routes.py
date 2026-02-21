"""
Tenant Payment Routes - Stripe payment integration for rent collection
"""

from fastapi import APIRouter, HTTPException, Request
from typing import Optional
from datetime import datetime, timezone
from bson import ObjectId
import os
from dotenv import load_dotenv

load_dotenv()

from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, 
    CheckoutSessionResponse, 
    CheckoutStatusResponse, 
    CheckoutSessionRequest
)
from database import db

router = APIRouter(prefix="/tenant-payments", tags=["tenant-payments"])

# Collections
invoices_collection = db.rent_invoices
payments_collection = db.rent_payments
payment_transactions = db.payment_transactions
tenants_collection = db.tenants

# Stripe API Key
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")


def serialize_doc(doc):
    """Serialize MongoDB document"""
    if doc:
        doc["id"] = str(doc.pop("_id"))
        for key, value in doc.items():
            if isinstance(value, datetime):
                doc[key] = value.isoformat()
    return doc


@router.get("/invoice/{invoice_id}")
async def get_invoice_for_payment(invoice_id: str, token: Optional[str] = None):
    """Get invoice details for tenant payment (public endpoint with token validation)"""
    
    # Find invoice
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else None
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Check if invoice can be paid
    if invoice["status"] in ["paid", "cancelled"]:
        raise HTTPException(
            status_code=400, 
            detail=f"Invoice is already {invoice['status']}"
        )
    
    # Get tenant info
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(invoice["tenant_id"]) if ObjectId.is_valid(invoice["tenant_id"]) else None
    })
    
    return {
        "id": str(invoice["_id"]),
        "invoice_number": invoice.get("invoice_number"),
        "total_amount": invoice.get("total_amount"),
        "balance_due": invoice.get("balance_due"),
        "due_date": invoice.get("due_date").isoformat() if invoice.get("due_date") else None,
        "status": invoice.get("status"),
        "line_items": invoice.get("line_items", []),
        "tenant_name": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Tenant",
        "can_pay": invoice.get("balance_due", 0) > 0
    }


@router.post("/checkout/{invoice_id}")
async def create_payment_checkout(
    invoice_id: str,
    request: Request,
    origin_url: Optional[str] = None
):
    """Create Stripe checkout session for invoice payment"""
    
    # Get invoice
    invoice = await invoices_collection.find_one({
        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else None
    })
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Validate invoice can be paid
    if invoice["status"] in ["paid", "cancelled"]:
        raise HTTPException(
            status_code=400, 
            detail=f"Invoice is already {invoice['status']}"
        )
    
    if invoice.get("balance_due", 0) <= 0:
        raise HTTPException(status_code=400, detail="No balance due on this invoice")
    
    # Get origin URL from request or parameter
    if not origin_url:
        origin_url = str(request.base_url).rstrip('/')
        # Convert to frontend URL
        if '/api' in origin_url:
            origin_url = origin_url.replace('/api', '')
    
    # Build success and cancel URLs
    success_url = f"{origin_url}/pay/success?session_id={{CHECKOUT_SESSION_ID}}&invoice_id={invoice_id}"
    cancel_url = f"{origin_url}/pay/{invoice_id}"
    
    # Initialize Stripe checkout
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    # Get amount from invoice (NEVER from frontend)
    amount = float(invoice["balance_due"])
    
    # Get tenant info for metadata
    tenant = await tenants_collection.find_one({
        "_id": ObjectId(invoice["tenant_id"]) if ObjectId.is_valid(invoice["tenant_id"]) else None
    })
    
    # Create checkout session request
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency="aed",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "invoice_id": invoice_id,
            "invoice_number": invoice.get("invoice_number", ""),
            "tenant_id": invoice.get("tenant_id", ""),
            "tenant_email": tenant.get("email", "") if tenant else "",
            "type": "rent_payment"
        }
    )
    
    try:
        # Create Stripe checkout session
        session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create payment transaction record
        transaction_doc = {
            "session_id": session.session_id,
            "invoice_id": invoice_id,
            "invoice_number": invoice.get("invoice_number"),
            "tenant_id": invoice.get("tenant_id"),
            "amount": amount,
            "currency": "AED",
            "payment_status": "pending",
            "status": "initiated",
            "metadata": checkout_request.metadata,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        await payment_transactions.insert_one(transaction_doc)
        
        return {
            "checkout_url": session.url,
            "session_id": session.session_id
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create checkout session: {str(e)}")


@router.get("/checkout/status/{session_id}")
async def get_payment_status(session_id: str, request: Request):
    """Check payment status and update invoice if paid"""
    
    # Get transaction record
    transaction = await payment_transactions.find_one({"session_id": session_id})
    
    if not transaction:
        raise HTTPException(status_code=404, detail="Payment transaction not found")
    
    # If already processed, return current status
    if transaction.get("payment_status") == "paid":
        return {
            "status": "complete",
            "payment_status": "paid",
            "message": "Payment already processed"
        }
    
    # Initialize Stripe checkout
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        # Get checkout status from Stripe
        checkout_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction status
        update_data = {
            "status": checkout_status.status,
            "payment_status": checkout_status.payment_status,
            "updated_at": datetime.now(timezone.utc)
        }
        
        await payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": update_data}
        )
        
        # If payment is successful and not already processed
        if checkout_status.payment_status == "paid" and transaction.get("payment_status") != "paid":
            # Record payment in rent_payments
            invoice_id = transaction.get("invoice_id")
            
            # Get invoice
            invoice = await invoices_collection.find_one({
                "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else None
            })
            
            if invoice and invoice.get("balance_due", 0) > 0:
                # Generate receipt number
                from rent_collection_routes import generate_receipt_number
                
                payment_doc = {
                    "invoice_id": invoice_id,
                    "receipt_number": generate_receipt_number(),
                    "amount": transaction.get("amount"),
                    "payment_method": "online",
                    "payment_date": datetime.now(timezone.utc),
                    "reference_number": session_id,
                    "status": "completed",
                    "notes": "Online payment via Stripe",
                    "stripe_session_id": session_id,
                    "created_at": datetime.now(timezone.utc)
                }
                
                await payments_collection.insert_one(payment_doc)
                
                # Update invoice
                new_amount_paid = invoice.get("amount_paid", 0) + transaction.get("amount")
                new_balance_due = invoice.get("total_amount", 0) - new_amount_paid
                
                invoice_update = {
                    "amount_paid": new_amount_paid,
                    "balance_due": max(0, new_balance_due),
                    "updated_at": datetime.now(timezone.utc)
                }
                
                if new_balance_due <= 0:
                    invoice_update["status"] = "paid"
                    invoice_update["paid_at"] = datetime.now(timezone.utc)
                else:
                    invoice_update["status"] = "partially_paid"
                
                await invoices_collection.update_one(
                    {"_id": ObjectId(invoice_id)},
                    {"$set": invoice_update}
                )
        
        return {
            "status": checkout_status.status,
            "payment_status": checkout_status.payment_status,
            "amount": checkout_status.amount_total / 100,  # Convert from cents
            "currency": checkout_status.currency.upper()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to check payment status: {str(e)}")


@router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhook events"""
    
    try:
        # Get webhook payload
        payload = await request.body()
        sig_header = request.headers.get("Stripe-Signature")
        
        # Initialize Stripe checkout
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        # Handle webhook
        webhook_response = await stripe_checkout.handle_webhook(payload, sig_header)
        
        if webhook_response.payment_status == "paid":
            # Find and update transaction
            transaction = await payment_transactions.find_one({
                "session_id": webhook_response.session_id
            })
            
            if transaction and transaction.get("payment_status") != "paid":
                # Update transaction
                await payment_transactions.update_one(
                    {"session_id": webhook_response.session_id},
                    {
                        "$set": {
                            "payment_status": "paid",
                            "status": "complete",
                            "updated_at": datetime.now(timezone.utc)
                        }
                    }
                )
                
                # Process payment (same logic as status check)
                invoice_id = webhook_response.metadata.get("invoice_id")
                if invoice_id:
                    invoice = await invoices_collection.find_one({
                        "_id": ObjectId(invoice_id) if ObjectId.is_valid(invoice_id) else None
                    })
                    
                    if invoice and invoice.get("balance_due", 0) > 0:
                        from rent_collection_routes import generate_receipt_number
                        
                        payment_doc = {
                            "invoice_id": invoice_id,
                            "receipt_number": generate_receipt_number(),
                            "amount": transaction.get("amount"),
                            "payment_method": "online",
                            "payment_date": datetime.now(timezone.utc),
                            "reference_number": webhook_response.session_id,
                            "status": "completed",
                            "notes": "Online payment via Stripe (webhook)",
                            "stripe_session_id": webhook_response.session_id,
                            "created_at": datetime.now(timezone.utc)
                        }
                        
                        await payments_collection.insert_one(payment_doc)
                        
                        # Update invoice
                        new_amount_paid = invoice.get("amount_paid", 0) + transaction.get("amount")
                        new_balance_due = invoice.get("total_amount", 0) - new_amount_paid
                        
                        invoice_update = {
                            "amount_paid": new_amount_paid,
                            "balance_due": max(0, new_balance_due),
                            "updated_at": datetime.now(timezone.utc)
                        }
                        
                        if new_balance_due <= 0:
                            invoice_update["status"] = "paid"
                            invoice_update["paid_at"] = datetime.now(timezone.utc)
                        else:
                            invoice_update["status"] = "partially_paid"
                        
                        await invoices_collection.update_one(
                            {"_id": ObjectId(invoice_id)},
                            {"$set": invoice_update}
                        )
        
        return {"status": "success"}
        
    except Exception as e:
        print(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}
