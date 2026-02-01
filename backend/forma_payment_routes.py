"""
Form A Dubai - Payment Routes
Handles Stripe payments for Form A applications
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, Dict
from datetime import datetime, timezone
import os
import logging

from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, 
    CheckoutSessionResponse, 
    CheckoutStatusResponse, 
    CheckoutSessionRequest
)
from database import db

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/forma/payments", tags=["Form A Payments"])

# Payment configuration - can be updated by admin
PAYMENT_CONFIG = {
    "forma_application": {
        "amount": 50.00,  # AED 50 per application
        "currency": "aed",
        "name": "Form A Application Fee",
        "description": "Fee for creating a new Form A application"
    }
}

# Collections
payment_transactions = db.forma_payment_transactions
forma_settings = db.forma_settings


class PaymentInitRequest(BaseModel):
    origin_url: str
    application_type: str = "forma_application"
    metadata: Optional[Dict[str, str]] = None


class AdminPricingUpdate(BaseModel):
    amount: float
    currency: str = "aed"


async def get_payment_pricing():
    """Get current pricing from database or use default"""
    settings = await forma_settings.find_one({"key": "payment_pricing"})
    if settings:
        return settings["value"]
    return PAYMENT_CONFIG["forma_application"]


@router.get("/pricing")
async def get_pricing():
    """Get current pricing for Form A applications"""
    pricing = await get_payment_pricing()
    return {
        "amount": pricing["amount"],
        "currency": pricing["currency"],
        "name": pricing.get("name", "Form A Application Fee"),
        "description": pricing.get("description", "Fee for creating a new Form A application")
    }


@router.put("/pricing")
async def update_pricing(pricing: AdminPricingUpdate):
    """Admin endpoint to update pricing"""
    # TODO: Add admin authentication check
    
    updated_pricing = {
        "amount": pricing.amount,
        "currency": pricing.currency,
        "name": "Form A Application Fee",
        "description": "Fee for creating a new Form A application"
    }
    
    await forma_settings.update_one(
        {"key": "payment_pricing"},
        {"$set": {"key": "payment_pricing", "value": updated_pricing}},
        upsert=True
    )
    
    logger.info(f"Pricing updated to {pricing.amount} {pricing.currency}")
    return {"status": "success", "pricing": updated_pricing}


@router.post("/initiate")
async def initiate_payment(request: Request, payment_request: PaymentInitRequest):
    """
    Initiate a Stripe checkout session for Form A payment
    Payment must be completed before creating an application
    """
    try:
        # Get API key and initialize Stripe
        api_key = os.environ.get("STRIPE_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="Payment system not configured")
        
        # Get current pricing from database
        pricing = await get_payment_pricing()
        
        # Build URLs from frontend origin
        origin_url = payment_request.origin_url.rstrip('/')
        success_url = f"{origin_url}/forma/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin_url}/forma/new"
        
        # Initialize Stripe checkout
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
        
        # Prepare metadata
        metadata = payment_request.metadata or {}
        metadata["payment_type"] = "forma_application"
        metadata["timestamp"] = datetime.now(timezone.utc).isoformat()
        
        # Create checkout session
        checkout_request = CheckoutSessionRequest(
            amount=float(pricing["amount"]),
            currency=pricing["currency"],
            success_url=success_url,
            cancel_url=cancel_url,
            metadata=metadata
        )
        
        session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create payment transaction record
        transaction_doc = {
            "session_id": session.session_id,
            "amount": pricing["amount"],
            "currency": pricing["currency"],
            "payment_status": "pending",
            "status": "initiated",
            "metadata": metadata,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        await payment_transactions.insert_one(transaction_doc)
        logger.info(f"Payment initiated: session_id={session.session_id}")
        
        return {
            "checkout_url": session.url,
            "session_id": session.session_id,
            "amount": pricing["amount"],
            "currency": pricing["currency"]
        }
        
    except Exception as e:
        logger.error(f"Payment initiation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Payment initiation failed: {str(e)}")


@router.post("/mock-payment")
async def create_mock_payment(request: Request):
    """
    Create a mock payment for testing purposes
    This bypasses Stripe and creates a 'paid' payment session
    """
    import uuid
    
    # Get current pricing
    pricing = await get_payment_pricing()
    
    # Generate mock session ID
    mock_session_id = f"mock_{uuid.uuid4().hex[:24]}"
    
    # Create paid payment transaction
    transaction_doc = {
        "session_id": mock_session_id,
        "amount": pricing["amount"],
        "currency": pricing["currency"],
        "payment_status": "paid",
        "status": "complete",
        "is_mock": True,
        "metadata": {
            "payment_type": "forma_application",
            "mock": True,
            "timestamp": datetime.now(timezone.utc).isoformat()
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await payment_transactions.insert_one(transaction_doc)
    logger.info(f"Mock payment created: session_id={mock_session_id}")
    
    return {
        "session_id": mock_session_id,
        "amount": pricing["amount"],
        "currency": pricing["currency"],
        "payment_status": "paid",
        "message": "Mock payment created for testing"
    }


@router.get("/status/{session_id}")
async def get_payment_status(request: Request, session_id: str):
    """
    Check the status of a payment session
    Used for polling after redirect from Stripe
    """
    try:
        api_key = os.environ.get("STRIPE_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="Payment system not configured")
        
        # Initialize Stripe checkout
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
        
        # Get status from Stripe
        status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction in database
        update_data = {
            "payment_status": status.payment_status,
            "status": status.status,
            "amount_total": status.amount_total,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Only update if not already completed (prevent double processing)
        existing = await payment_transactions.find_one({"session_id": session_id})
        if existing and existing.get("payment_status") != "paid":
            await payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": update_data}
            )
        
        # Return status
        return {
            "session_id": session_id,
            "status": status.status,
            "payment_status": status.payment_status,
            "amount": status.amount_total / 100 if status.amount_total else 0,  # Convert from cents
            "currency": status.currency,
            "metadata": status.metadata,
            "can_create_application": status.payment_status == "paid"
        }
        
    except Exception as e:
        logger.error(f"Payment status check failed: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to check payment status: {str(e)}")


@router.get("/verify/{session_id}")
async def verify_payment_for_application(session_id: str):
    """
    Verify that a payment session is valid and paid
    Called before allowing application creation
    """
    transaction = await payment_transactions.find_one({"session_id": session_id})
    
    if not transaction:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    if transaction.get("payment_status") != "paid":
        raise HTTPException(status_code=400, detail="Payment not completed")
    
    if transaction.get("used_for_application"):
        raise HTTPException(status_code=400, detail="Payment already used for an application")
    
    return {
        "valid": True,
        "session_id": session_id,
        "amount": transaction.get("amount"),
        "currency": transaction.get("currency")
    }


@router.post("/mark-used/{session_id}")
async def mark_payment_used(session_id: str, application_id: str):
    """
    Mark a payment as used for an application
    Called after application is successfully created
    """
    result = await payment_transactions.update_one(
        {"session_id": session_id, "used_for_application": {"$exists": False}},
        {
            "$set": {
                "used_for_application": application_id,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Payment already used or not found")
    
    return {"status": "success", "application_id": application_id}


@router.get("/history")
async def get_payment_history(request: Request, limit: int = 20, skip: int = 0):
    """Get payment history for the current broker"""
    from forma_routes import get_forma_user
    
    user = await get_forma_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    # Get payments with broker's email in metadata
    cursor = payment_transactions.find(
        {"metadata.broker_email": user.get("email")},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit)
    
    payments = await cursor.to_list(length=limit)
    
    return {
        "payments": payments,
        "total": await payment_transactions.count_documents({"metadata.broker_email": user.get("email")})
    }
