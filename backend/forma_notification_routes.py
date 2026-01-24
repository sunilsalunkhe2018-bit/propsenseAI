"""
Form A Dubai - WhatsApp Notification Service
Sends notifications to property owners via Twilio WhatsApp
"""

from fastapi import APIRouter, HTTPException, Request, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, Dict, List
from datetime import datetime, timezone
import os
import logging

from database import db

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/forma/notifications", tags=["Form A Notifications"])

# Collections
notification_logs = db.forma_notification_logs
notification_settings = db.forma_notification_settings

# Twilio client (lazy initialization)
_twilio_client = None


def get_twilio_client():
    """Get or initialize Twilio client"""
    global _twilio_client
    
    account_sid = os.environ.get("TWILIO_ACCOUNT_SID")
    auth_token = os.environ.get("TWILIO_AUTH_TOKEN")
    
    if not account_sid or not auth_token:
        logger.warning("Twilio credentials not configured")
        return None
    
    if _twilio_client is None:
        from twilio.rest import Client
        _twilio_client = Client(account_sid, auth_token)
    
    return _twilio_client


# Notification templates (for testing without WhatsApp approval)
NOTIFICATION_TEMPLATES = {
    "form_a_request": {
        "template": "Hi {owner_name}, a new Form A request has been submitted for your property at {property_address} by broker {broker_name}. Please review and approve at your earliest convenience.",
        "category": "UTILITY"
    },
    "noc_ready": {
        "template": "Hi {owner_name}, the NOC for your property at {property_address} is ready for your signature. Please sign before {deadline} to proceed with the Form A registration.",
        "category": "UTILITY"
    },
    "contract_expiry": {
        "template": "Reminder: Your Form A authorization for {property_address} expires on {expiry_date}. Please take necessary action to renew if needed.",
        "category": "UTILITY"
    },
    "application_approved": {
        "template": "Great news! Your Form A application for {property_address} has been approved by the owner. You can now proceed with DLD submission.",
        "category": "UTILITY"
    }
}


class SendNotificationRequest(BaseModel):
    phone_number: str
    notification_type: str
    variables: Dict[str, str] = {}
    

class NotificationSettingsUpdate(BaseModel):
    twilio_account_sid: Optional[str] = None
    twilio_auth_token: Optional[str] = None
    twilio_phone_number: Optional[str] = None
    enabled: bool = True


async def send_whatsapp_message(
    phone_number: str,
    notification_type: str,
    variables: Dict[str, str],
    application_id: Optional[str] = None
) -> bool:
    """
    Send WhatsApp message via Twilio
    Returns True if successful, False otherwise
    """
    try:
        # Get Twilio client
        client = get_twilio_client()
        if not client:
            logger.warning("Twilio not configured, skipping WhatsApp notification")
            # Log the notification anyway for tracking
            await log_notification(
                phone_number=phone_number,
                notification_type=notification_type,
                variables=variables,
                status="skipped",
                error_message="Twilio not configured",
                application_id=application_id
            )
            return False
        
        # Get template
        template_info = NOTIFICATION_TEMPLATES.get(notification_type)
        if not template_info:
            logger.error(f"Unknown notification type: {notification_type}")
            return False
        
        # Format message
        message_body = template_info["template"].format(**variables)
        
        # Get Twilio phone number
        from_number = os.environ.get("TWILIO_PHONE_NUMBER", "+14155238886")  # Sandbox number
        
        # Format phone numbers for WhatsApp
        from_whatsapp = f"whatsapp:{from_number}"
        to_whatsapp = f"whatsapp:{phone_number}"
        
        # Send message
        message = client.messages.create(
            from_=from_whatsapp,
            to=to_whatsapp,
            body=message_body
        )
        
        # Log successful send
        await log_notification(
            phone_number=phone_number,
            notification_type=notification_type,
            variables=variables,
            status="sent",
            message_sid=message.sid,
            application_id=application_id
        )
        
        logger.info(f"WhatsApp notification sent: {message.sid}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send WhatsApp notification: {e}")
        # Log failed attempt
        await log_notification(
            phone_number=phone_number,
            notification_type=notification_type,
            variables=variables,
            status="failed",
            error_message=str(e),
            application_id=application_id
        )
        return False


async def log_notification(
    phone_number: str,
    notification_type: str,
    variables: Dict[str, str],
    status: str,
    message_sid: Optional[str] = None,
    error_message: Optional[str] = None,
    application_id: Optional[str] = None
):
    """Log notification to database"""
    log_entry = {
        "phone_number": phone_number,
        "notification_type": notification_type,
        "variables": variables,
        "status": status,
        "message_sid": message_sid,
        "error_message": error_message,
        "application_id": application_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await notification_logs.insert_one(log_entry)


# ============== API Endpoints ==============

@router.post("/send")
async def send_notification(
    request: SendNotificationRequest,
    background_tasks: BackgroundTasks
):
    """
    Send a WhatsApp notification
    Runs in background to avoid blocking
    """
    # Validate notification type
    if request.notification_type not in NOTIFICATION_TEMPLATES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid notification type. Valid types: {list(NOTIFICATION_TEMPLATES.keys())}"
        )
    
    # Queue notification in background
    background_tasks.add_task(
        send_whatsapp_message,
        request.phone_number,
        request.notification_type,
        request.variables
    )
    
    return {
        "status": "queued",
        "message": "Notification queued for sending",
        "notification_type": request.notification_type,
        "phone_number": request.phone_number
    }


@router.post("/send-form-a-request")
async def notify_owner_new_request(
    background_tasks: BackgroundTasks,
    owner_phone: str,
    owner_name: str,
    property_address: str,
    broker_name: str,
    application_id: str
):
    """Send notification to owner about new Form A request"""
    variables = {
        "owner_name": owner_name,
        "property_address": property_address,
        "broker_name": broker_name
    }
    
    background_tasks.add_task(
        send_whatsapp_message,
        owner_phone,
        "form_a_request",
        variables,
        application_id
    )
    
    return {"status": "queued", "notification_type": "form_a_request"}


@router.post("/send-noc-ready")
async def notify_owner_noc_ready(
    background_tasks: BackgroundTasks,
    owner_phone: str,
    owner_name: str,
    property_address: str,
    deadline: str,
    application_id: str
):
    """Send notification to owner that NOC is ready for signature"""
    variables = {
        "owner_name": owner_name,
        "property_address": property_address,
        "deadline": deadline
    }
    
    background_tasks.add_task(
        send_whatsapp_message,
        owner_phone,
        "noc_ready",
        variables,
        application_id
    )
    
    return {"status": "queued", "notification_type": "noc_ready"}


@router.post("/send-expiry-reminder")
async def notify_contract_expiry(
    background_tasks: BackgroundTasks,
    owner_phone: str,
    property_address: str,
    expiry_date: str,
    application_id: str
):
    """Send contract expiry reminder"""
    variables = {
        "property_address": property_address,
        "expiry_date": expiry_date
    }
    
    background_tasks.add_task(
        send_whatsapp_message,
        owner_phone,
        "contract_expiry",
        variables,
        application_id
    )
    
    return {"status": "queued", "notification_type": "contract_expiry"}


@router.get("/logs")
async def get_notification_logs(
    application_id: Optional[str] = None,
    notification_type: Optional[str] = None,
    limit: int = 50
):
    """Get notification logs for debugging/admin"""
    query = {}
    if application_id:
        query["application_id"] = application_id
    if notification_type:
        query["notification_type"] = notification_type
    
    cursor = notification_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit)
    logs = await cursor.to_list(length=limit)
    
    return {"logs": logs, "count": len(logs)}


@router.get("/templates")
async def get_notification_templates():
    """Get available notification templates"""
    return {
        "templates": [
            {
                "type": key,
                "template": value["template"],
                "category": value["category"],
                "variables": [
                    var.split("}")[0] 
                    for var in value["template"].split("{")[1:]
                ]
            }
            for key, value in NOTIFICATION_TEMPLATES.items()
        ]
    }


@router.get("/settings")
async def get_notification_settings():
    """Get current notification settings"""
    settings = await notification_settings.find_one({"key": "whatsapp"})
    
    # Don't expose sensitive data
    if settings:
        return {
            "enabled": settings.get("value", {}).get("enabled", False),
            "phone_configured": bool(settings.get("value", {}).get("twilio_phone_number")),
            "credentials_configured": bool(
                os.environ.get("TWILIO_ACCOUNT_SID") and 
                os.environ.get("TWILIO_AUTH_TOKEN")
            )
        }
    
    return {
        "enabled": False,
        "phone_configured": False,
        "credentials_configured": bool(
            os.environ.get("TWILIO_ACCOUNT_SID") and 
            os.environ.get("TWILIO_AUTH_TOKEN")
        )
    }


@router.put("/settings")
async def update_notification_settings(settings: NotificationSettingsUpdate):
    """Update notification settings (admin only)"""
    # TODO: Add admin authentication
    
    update_data = {"enabled": settings.enabled}
    
    if settings.twilio_phone_number:
        update_data["twilio_phone_number"] = settings.twilio_phone_number
    
    # Note: For security, we don't store credentials in DB
    # They should be set via environment variables
    
    await notification_settings.update_one(
        {"key": "whatsapp"},
        {"$set": {"key": "whatsapp", "value": update_data}},
        upsert=True
    )
    
    return {"status": "success", "settings": update_data}


# ============== Integration with Form A Application Events ==============

async def on_application_created(application: dict):
    """
    Called when a new Form A application is created
    Sends notification to the property owner
    """
    owner_phone = application.get("owner_phone")
    if not owner_phone:
        logger.warning(f"No owner phone for application {application.get('id')}")
        return
    
    await send_whatsapp_message(
        phone_number=owner_phone,
        notification_type="form_a_request",
        variables={
            "owner_name": application.get("owner_name", "Property Owner"),
            "property_address": application.get("property_address", "your property"),
            "broker_name": application.get("broker_name", "A broker")
        },
        application_id=application.get("id")
    )


async def on_noc_generated(application: dict):
    """
    Called when NOC is generated and ready for signature
    """
    owner_phone = application.get("owner_phone")
    if not owner_phone:
        return
    
    await send_whatsapp_message(
        phone_number=owner_phone,
        notification_type="noc_ready",
        variables={
            "owner_name": application.get("owner_name", "Property Owner"),
            "property_address": application.get("property_address", "your property"),
            "deadline": application.get("noc_deadline", "your earliest convenience")
        },
        application_id=application.get("id")
    )


async def on_application_expiring(application: dict):
    """
    Called for applications nearing expiry (cron job)
    """
    owner_phone = application.get("owner_phone")
    if not owner_phone:
        return
    
    await send_whatsapp_message(
        phone_number=owner_phone,
        notification_type="contract_expiry",
        variables={
            "property_address": application.get("property_address", "your property"),
            "expiry_date": application.get("expiry_date", "soon")
        },
        application_id=application.get("id")
    )
