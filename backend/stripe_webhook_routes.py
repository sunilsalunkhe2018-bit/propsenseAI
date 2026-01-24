"""
Stripe Webhook Handler for Form A Dubai
"""

from fastapi import APIRouter, Request, HTTPException
from datetime import datetime, timezone
import os
import logging

from emergentintegrations.payments.stripe.checkout import StripeCheckout
from database import db

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Webhooks"])

payment_transactions = db.forma_payment_transactions


@router.post("/webhook/stripe")
async def handle_stripe_webhook(request: Request):
    """
    Handle Stripe webhook events for payment status updates
    """
    try:
        # Get raw body
        body = await request.body()
        signature = request.headers.get("Stripe-Signature")
        
        if not signature:
            logger.warning("Missing Stripe signature")
            raise HTTPException(status_code=400, detail="Missing signature")
        
        # Initialize Stripe checkout
        api_key = os.environ.get("STRIPE_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="Payment system not configured")
        
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
        
        # Handle webhook
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        logger.info(f"Stripe webhook received: {webhook_response.event_type}, session: {webhook_response.session_id}")
        
        # Update payment transaction based on event
        if webhook_response.session_id:
            update_data = {
                "webhook_event_type": webhook_response.event_type,
                "webhook_event_id": webhook_response.event_id,
                "payment_status": webhook_response.payment_status,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
            
            # Only update if payment status is more recent
            existing = await payment_transactions.find_one({"session_id": webhook_response.session_id})
            
            if existing:
                # Prevent downgrade from 'paid' status
                if existing.get("payment_status") != "paid" or webhook_response.payment_status == "paid":
                    await payment_transactions.update_one(
                        {"session_id": webhook_response.session_id},
                        {"$set": update_data}
                    )
                    logger.info(f"Payment transaction updated: {webhook_response.session_id}")
            else:
                # Create record if it doesn't exist (edge case)
                await payment_transactions.insert_one({
                    "session_id": webhook_response.session_id,
                    "payment_status": webhook_response.payment_status,
                    "metadata": webhook_response.metadata,
                    "webhook_event_type": webhook_response.event_type,
                    "webhook_event_id": webhook_response.event_id,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                })
        
        return {"status": "ok", "event_id": webhook_response.event_id}
        
    except Exception as e:
        logger.error(f"Stripe webhook error: {e}")
        # Return 200 to prevent Stripe retries for invalid webhooks
        return {"status": "error", "message": str(e)}
