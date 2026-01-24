from fastapi import FastAPI, APIRouter
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path

from routes import router as api_routes
from chat_routes import router as chat_routes
from auth_routes import router as auth_routes
from admin_routes import router as admin_routes
from social_routes import router as social_routes
from tenant_routes import router as tenant_routes
from lead_routes import router as lead_routes
from lead_api_routes import router as lead_api_routes
from agent_routes import router as agent_routes
from forma_routes import router as forma_routes
from sso_routes import router as sso_routes
from forma_payment_routes import router as forma_payment_routes
from forma_notification_routes import router as forma_notification_routes
from stripe_webhook_routes import router as stripe_webhook_routes
from database import seed_initial_data

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create the main app
app = FastAPI(title="PropSense AI API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Health check endpoint
@api_router.get("/")
async def root():
    return {"message": "PropSense AI API is running", "version": "1.0.0"}

# Include property routes
api_router.include_router(api_routes)

# Include chat routes
api_router.include_router(chat_routes)

# Include auth routes
api_router.include_router(auth_routes)

# Include admin routes
api_router.include_router(admin_routes)

# Include social publishing routes
api_router.include_router(social_routes)

# Include tenant/property management routes
api_router.include_router(tenant_routes)

# Include lead management routes
api_router.include_router(lead_routes)

# Include agent dashboard routes
api_router.include_router(agent_routes)

# Include Form A Dubai routes
api_router.include_router(forma_routes)

# Include SSO routes
api_router.include_router(sso_routes)

# Include Form A Payment routes
api_router.include_router(forma_payment_routes)

# Include Form A Notification routes
api_router.include_router(forma_notification_routes)

# Include Stripe webhook routes
api_router.include_router(stripe_webhook_routes)

# Include the router in the main app
app.include_router(api_router)

# Include external Lead Scoring API (separate prefix, not under /api)
app.include_router(lead_api_routes)

# Serve static files (uploaded images) - use /api/uploads for Kubernetes ingress routing
uploads_dir = Path("/app/backend/uploads")
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# CORS middleware
# When credentials are included, we cannot use wildcard origin
# Allow both localhost (development) and production domain
cors_origins = [
    "http://localhost:3000",
    "https://localhost:3000",
    "https://dubairealforms.preview.emergentagent.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    """Seed initial data on startup"""
    logger.info("Starting PropSense AI API...")
    await seed_initial_data()
    logger.info("Database seeding complete")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down PropSense AI API...")