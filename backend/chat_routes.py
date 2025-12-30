"""
Chat API routes for AI Property Agent
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid

from database import db
from chatbot_service import create_property_agent, chat_sessions

router = APIRouter(prefix="/chat", tags=["Chat"])

# Create agent instance
property_agent = create_property_agent(db)


class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    session_id: str
    tool_used: Optional[str] = None
    timestamp: str


class AppointmentRequest(BaseModel):
    property_id: str
    name: str
    phone: str
    email: Optional[str] = ""
    date: str  # Format: YYYY-MM-DD
    time: str  # Format: HH:MM
    notes: Optional[str] = ""
    session_id: Optional[str] = None


class AppointmentResponse(BaseModel):
    success: bool
    message: str
    appointment: Optional[dict] = None


class ChatHistoryResponse(BaseModel):
    messages: List[dict]
    session_id: str


@router.post("/message", response_model=ChatResponse)
async def send_message(chat_message: ChatMessage):
    """
    Send a message to the AI Property Agent
    """
    # Generate session ID if not provided
    session_id = chat_message.session_id or str(uuid.uuid4())
    
    try:
        result = await property_agent.chat(session_id, chat_message.message)
        return ChatResponse(
            response=result['response'],
            session_id=result['session_id'],
            tool_used=result.get('tool_used'),
            timestamp=result['timestamp']
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")


@router.post("/appointment", response_model=AppointmentResponse)
async def schedule_appointment(appointment: AppointmentRequest):
    """
    Schedule a property viewing appointment
    """
    session_id = appointment.session_id or str(uuid.uuid4())
    
    try:
        result = await property_agent.schedule_appointment(
            session_id,
            {
                'property_id': appointment.property_id,
                'name': appointment.name,
                'phone': appointment.phone,
                'email': appointment.email,
                'date': appointment.date,
                'time': appointment.time,
                'notes': appointment.notes
            }
        )
        return AppointmentResponse(
            success=result['success'],
            message=result['message'],
            appointment=result.get('appointment')
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Appointment error: {str(e)}")


@router.get("/history/{session_id}", response_model=ChatHistoryResponse)
async def get_chat_history(session_id: str):
    """
    Get chat history for a session
    """
    messages = property_agent.get_chat_history(session_id)
    return ChatHistoryResponse(
        messages=messages,
        session_id=session_id
    )


@router.delete("/session/{session_id}")
async def clear_session(session_id: str):
    """
    Clear a chat session
    """
    success = property_agent.clear_session(session_id)
    if success:
        return {"message": "Session cleared successfully"}
    raise HTTPException(status_code=404, detail="Session not found")


@router.get("/sessions")
async def list_sessions():
    """
    List all active chat sessions (for admin/debugging)
    """
    sessions = []
    for sid, session in chat_sessions.items():
        sessions.append({
            'session_id': sid,
            'message_count': len(session['messages']),
            'created_at': session['created_at'].isoformat() if isinstance(session['created_at'], datetime) else session['created_at'],
            'appointments': len(session.get('appointments', []))
        })
    return {'sessions': sessions}
