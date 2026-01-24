"""
Form A Dubai - Database Configuration
"""

import os
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "forma_dubai")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Collections
forma_applications = db.forma_applications
forma_brokers = db.forma_brokers
forma_owners = db.forma_owners
forma_payments = db.forma_payments
forma_notifications = db.forma_notifications
forma_api_keys = db.forma_api_keys
user_sessions = db.user_sessions
