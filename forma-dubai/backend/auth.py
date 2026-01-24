"""
Form A Dubai - Authentication Module
"""

import secrets
import bcrypt
from datetime import datetime, timedelta
from typing import Optional
from fastapi import Request

from database import db

SESSION_EXPIRY_DAYS = 7


def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


def generate_session_token() -> str:
    """Generate secure session token"""
    return secrets.token_urlsafe(32)


async def create_session(user_id: str, email: str, role: str, name: str) -> str:
    """Create session for user and return token"""
    session_token = generate_session_token()
    expires_at = datetime.utcnow() + timedelta(days=SESSION_EXPIRY_DAYS)
    
    session_doc = {
        "session_token": session_token,
        "user_id": user_id,
        "email": email,
        "role": role,
        "name": name,
        "created_at": datetime.utcnow().isoformat(),
        "expires_at": expires_at.isoformat()
    }
    
    await db.user_sessions.insert_one(session_doc)
    return session_token


async def get_current_user(request: Request) -> Optional[dict]:
    """Get current user from session token"""
    # Try cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        return None
    
    # Find session
    session = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session:
        return None
    
    # Check expiry
    expires_at = session.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    
    if expires_at < datetime.utcnow():
        return None
    
    return session


async def invalidate_session(session_token: str):
    """Invalidate a session"""
    await db.user_sessions.delete_one({"session_token": session_token})
