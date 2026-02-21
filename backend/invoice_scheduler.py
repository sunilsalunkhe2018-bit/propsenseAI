"""
Invoice Scheduler - Automated recurring invoice generation
Runs daily to generate invoices for active leases on their payment day
"""

from fastapi import APIRouter
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import asyncio

from database import db
from rent_collection_routes import (
    generate_invoice_number,
    calculate_invoice_totals,
    create_automatic_reminders
)
from rent_collection_models import InvoiceStatus

router = APIRouter(prefix="/scheduler", tags=["scheduler"])

# Collections
invoices_collection = db.rent_invoices
leases_collection = db.leases
tenants_collection = db.tenants


async def generate_recurring_invoices_task():
    """
    Generate recurring invoices for all active leases
    This should be called daily (via cron or scheduler)
    """
    today = datetime.now(timezone.utc).date()
    current_day = today.day
    
    results = {
        "generated": 0,
        "skipped": 0,
        "errors": 0,
        "invoices": []
    }
    
    try:
        # Get all active leases where payment_day matches today
        # Or where payment_day hasn't had an invoice generated this month
        active_leases = await leases_collection.find({
            "status": "active"
        }).to_list(1000)
        
        for lease in active_leases:
            try:
                payment_day = lease.get("payment_day", 1)
                
                # Check if today is the payment day (or last day of month if payment_day > days in month)
                days_in_month = (today.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
                effective_payment_day = min(payment_day, days_in_month.day)
                
                if current_day != effective_payment_day:
                    continue
                
                # Check if invoice already exists for this month
                month_start = today.replace(day=1)
                month_end = (month_start + timedelta(days=32)).replace(day=1)
                
                existing = await invoices_collection.find_one({
                    "lease_id": str(lease["_id"]),
                    "created_at": {
                        "$gte": datetime.combine(month_start, datetime.min.time()),
                        "$lt": datetime.combine(month_end, datetime.min.time())
                    }
                })
                
                if existing:
                    results["skipped"] += 1
                    continue
                
                # Get tenant info
                tenant = await tenants_collection.find_one({
                    "_id": ObjectId(lease["tenant_id"]) if ObjectId.is_valid(lease.get("tenant_id")) else None
                })
                
                # Create invoice
                monthly_rent = lease.get("monthly_rent", 0)
                if monthly_rent <= 0:
                    results["skipped"] += 1
                    continue
                
                # Calculate due date (same day as invoice creation)
                due_date = today
                
                # Create line items
                line_items = [{
                    "description": f"Monthly Rent - {due_date.strftime('%B %Y')}",
                    "amount": float(monthly_rent),
                    "vat_rate": 0.0  # Residential rent is VAT exempt in UAE
                }]
                
                totals = calculate_invoice_totals(line_items)
                
                invoice_doc = {
                    "invoice_number": generate_invoice_number(),
                    "lease_id": str(lease["_id"]),
                    "tenant_id": lease.get("tenant_id"),
                    "property_id": lease.get("property_id"),
                    "landlord_id": lease.get("landlord_id"),
                    "due_date": datetime.combine(due_date, datetime.min.time()),
                    "line_items": totals["line_items"],
                    "subtotal": totals["subtotal"],
                    "vat_total": totals["vat_total"],
                    "total_amount": totals["total_amount"],
                    "amount_paid": 0,
                    "balance_due": totals["total_amount"],
                    "status": InvoiceStatus.SENT.value,  # Auto-send
                    "notes": "Auto-generated recurring invoice",
                    "sent_at": datetime.now(timezone.utc),
                    "paid_at": None,
                    "auto_generated": True,
                    "created_at": datetime.now(timezone.utc),
                    "updated_at": datetime.now(timezone.utc)
                }
                
                result = await invoices_collection.insert_one(invoice_doc)
                invoice_id = str(result.inserted_id)
                
                # Create automatic reminders
                await create_automatic_reminders(invoice_id, due_date)
                
                results["generated"] += 1
                results["invoices"].append({
                    "invoice_id": invoice_id,
                    "invoice_number": invoice_doc["invoice_number"],
                    "tenant": f"{tenant.get('first_name', '')} {tenant.get('last_name', '')}" if tenant else "Unknown",
                    "amount": totals["total_amount"]
                })
                
            except Exception as e:
                results["errors"] += 1
                print(f"Error generating invoice for lease {lease.get('_id')}: {str(e)}")
        
    except Exception as e:
        results["error"] = str(e)
    
    return results


@router.post("/generate-invoices")
async def trigger_invoice_generation():
    """
    Manually trigger recurring invoice generation
    Can also be called by external cron service
    """
    results = await generate_recurring_invoices_task()
    return {
        "success": True,
        "message": f"Generated {results['generated']} invoice(s), skipped {results['skipped']}, errors {results['errors']}",
        "details": results
    }


@router.get("/status")
async def scheduler_status():
    """Get scheduler status and last run info"""
    
    # Get count of auto-generated invoices
    auto_generated_count = await invoices_collection.count_documents({
        "auto_generated": True
    })
    
    # Get last auto-generated invoice
    last_invoice = await invoices_collection.find_one(
        {"auto_generated": True},
        sort=[("created_at", -1)]
    )
    
    # Get active leases count
    active_leases = await leases_collection.count_documents({"status": "active"})
    
    return {
        "status": "active",
        "auto_generated_invoices": auto_generated_count,
        "active_leases": active_leases,
        "last_generated": last_invoice.get("created_at").isoformat() if last_invoice else None,
        "info": "Call POST /api/scheduler/generate-invoices to manually trigger invoice generation"
    }


# Background task for auto-scheduling (runs on startup)
async def start_scheduler():
    """
    Background scheduler that runs daily
    Note: In production, use a proper scheduler like APScheduler or celery
    """
    while True:
        try:
            # Run at midnight UTC
            now = datetime.now(timezone.utc)
            tomorrow = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
            sleep_seconds = (tomorrow - now).total_seconds()
            
            # Wait until midnight
            await asyncio.sleep(sleep_seconds)
            
            # Generate invoices
            print(f"[Scheduler] Running invoice generation at {datetime.now(timezone.utc)}")
            results = await generate_recurring_invoices_task()
            print(f"[Scheduler] Generated {results['generated']} invoices")
            
        except Exception as e:
            print(f"[Scheduler] Error: {str(e)}")
            await asyncio.sleep(3600)  # Wait 1 hour on error
