"""
Form A Dubai - Standalone Backend Server
Independent deployment for Form A application management
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import logging
import os
from pathlib import Path

from routes import router as forma_router
from database import db

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler"""
    logger.info("Starting Form A Dubai API...")
    
    # Create indexes
    await db.forma_brokers.create_index("email", unique=True)
    await db.forma_owners.create_index("email", unique=True)
    await db.forma_applications.create_index("broker_id")
    await db.forma_applications.create_index("status")
    await db.user_sessions.create_index("session_token")
    await db.user_sessions.create_index("expires_at")
    
    logger.info("Database indexes created")
    yield
    logger.info("Shutting down Form A Dubai API...")

app = FastAPI(
    title="Form A Dubai API",
    description="API for managing Form A property authorization contracts in Dubai",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    os.environ.get("FRONTEND_URL", "http://localhost:3000"),
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for uploads
uploads_dir = Path("/app/forma-dubai/backend/uploads")
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# Include routes
app.include_router(forma_router, prefix="/api")

@app.get("/")
async def root():
    return {
        "name": "Form A Dubai API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
