from motor.motor_asyncio import AsyncIOMotorClient
import os
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'propertysense')]

# Collections
properties_collection = db.properties
favorites_collection = db.favorites
users_collection = db.users


async def seed_initial_data():
    """Seed initial property data if database is empty"""
    count = await properties_collection.count_documents({})
    if count > 0:
        return

    initial_properties = [
        {
            "title": "Luxury 2BR Apartment in Downtown Dubai",
            "price": 2500000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Apartment",
            "bedrooms": 2,
            "bathrooms": 3,
            "area": 1450,
            "location": {
                "city": "Dubai",
                "area": "Downtown Dubai",
                "address": "Burj Khalifa District"
            },
            "images": [
                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
                "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800"
            ],
            "features": ["Balcony", "Pool", "Gym", "Parking", "Security", "Central AC"],
            "description": "Stunning 2-bedroom apartment with breathtaking views of Burj Khalifa. Modern design with premium finishes.",
            "agent": {
                "name": "Sarah Ahmed",
                "phone": "+971 50 123 4567",
                "email": "sarah@propertysense.ae"
            },
            "featured": True,
            "verified": True,
            "posted_date": datetime(2025, 1, 10),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "Spacious Villa in Palm Jumeirah",
            "price": 15000000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Villa",
            "bedrooms": 5,
            "bathrooms": 6,
            "area": 6500,
            "location": {
                "city": "Dubai",
                "area": "Palm Jumeirah",
                "address": "Frond M"
            },
            "images": [
                "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800",
                "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
                "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800"
            ],
            "features": ["Beach Access", "Pool", "Garden", "Maid Room", "Smart Home", "Private Beach"],
            "description": "Exclusive beachfront villa with private beach access. Ultimate luxury living on Palm Jumeirah.",
            "agent": {
                "name": "Mohammed Ali",
                "phone": "+971 50 234 5678",
                "email": "mohammed@propertysense.ae"
            },
            "featured": True,
            "verified": True,
            "posted_date": datetime(2025, 1, 12),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "Modern Studio in Dubai Marina",
            "price": 650000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Apartment",
            "bedrooms": 0,
            "bathrooms": 1,
            "area": 550,
            "location": {
                "city": "Dubai",
                "area": "Dubai Marina",
                "address": "Marina Promenade"
            },
            "images": [
                "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800"
            ],
            "features": ["Pool", "Gym", "Parking", "Marina View"],
            "description": "Cozy studio apartment with stunning marina views. Perfect for first-time buyers.",
            "agent": {
                "name": "Lisa Chen",
                "phone": "+971 50 345 6789",
                "email": "lisa@propertysense.ae"
            },
            "featured": False,
            "verified": True,
            "posted_date": datetime(2025, 1, 8),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "Elegant 3BR in Abu Dhabi Corniche",
            "price": 180000,
            "currency": "AED",
            "type": "rent",
            "property_type": "Apartment",
            "bedrooms": 3,
            "bathrooms": 4,
            "area": 2100,
            "location": {
                "city": "Abu Dhabi",
                "area": "Corniche",
                "address": "Corniche Road"
            },
            "images": [
                "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800"
            ],
            "features": ["Sea View", "Balcony", "Gym", "Parking", "Concierge"],
            "description": "Beautiful apartment overlooking Abu Dhabi Corniche. Annual rent with amazing facilities.",
            "agent": {
                "name": "Ahmed Hassan",
                "phone": "+971 50 456 7890",
                "email": "ahmed@propertysense.ae"
            },
            "featured": True,
            "verified": True,
            "posted_date": datetime(2025, 1, 11),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "Office Space in Business Bay",
            "price": 1200000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Commercial",
            "bedrooms": 0,
            "bathrooms": 2,
            "area": 1800,
            "location": {
                "city": "Dubai",
                "area": "Business Bay",
                "address": "Bay Avenue"
            },
            "images": [
                "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800",
                "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800"
            ],
            "features": ["Parking", "Reception", "Meeting Rooms", "Pantry", "High-speed Internet"],
            "description": "Premium office space in prime Business Bay location. Ideal for growing businesses.",
            "agent": {
                "name": "David Miller",
                "phone": "+971 50 567 8901",
                "email": "david@propertysense.ae"
            },
            "featured": False,
            "verified": True,
            "posted_date": datetime(2025, 1, 9),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "Penthouse with Burj Views",
            "price": 8500000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Penthouse",
            "bedrooms": 4,
            "bathrooms": 5,
            "area": 4200,
            "location": {
                "city": "Dubai",
                "area": "Business Bay",
                "address": "Executive Towers"
            },
            "images": [
                "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800",
                "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800"
            ],
            "features": ["Terrace", "Jacuzzi", "Smart Home", "Private Lift", "Burj View", "Premium Finishes"],
            "description": "Ultra-luxury penthouse with panoramic Burj Khalifa views. Unparalleled sophistication.",
            "agent": {
                "name": "Sarah Ahmed",
                "phone": "+971 50 123 4567",
                "email": "sarah@propertysense.ae"
            },
            "featured": True,
            "verified": True,
            "posted_date": datetime(2025, 1, 13),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "Family Villa in Arabian Ranches",
            "price": 4200000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Villa",
            "bedrooms": 4,
            "bathrooms": 5,
            "area": 3800,
            "location": {
                "city": "Dubai",
                "area": "Arabian Ranches",
                "address": "Saheel Community"
            },
            "images": [
                "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
                "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800"
            ],
            "features": ["Garden", "Pool", "Golf Course View", "Maid Room", "Study", "BBQ Area"],
            "description": "Perfect family villa in gated community. Golf course views and excellent schools nearby.",
            "agent": {
                "name": "Mohammed Ali",
                "phone": "+971 50 234 5678",
                "email": "mohammed@propertysense.ae"
            },
            "featured": False,
            "verified": True,
            "posted_date": datetime(2025, 1, 7),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "title": "1BR Apartment for Rent in JBR",
            "price": 85000,
            "currency": "AED",
            "type": "rent",
            "property_type": "Apartment",
            "bedrooms": 1,
            "bathrooms": 2,
            "area": 950,
            "location": {
                "city": "Dubai",
                "area": "Jumeirah Beach Residence",
                "address": "Shams Tower"
            },
            "images": [
                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800"
            ],
            "features": ["Beach Access", "Furnished", "Balcony", "Gym", "Pool"],
            "description": "Fully furnished 1-bedroom with direct beach access. Walk to The Beach and dining.",
            "agent": {
                "name": "Lisa Chen",
                "phone": "+971 50 345 6789",
                "email": "lisa@propertysense.ae"
            },
            "featured": True,
            "verified": True,
            "posted_date": datetime(2025, 1, 14),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
    ]

    await properties_collection.insert_many(initial_properties)
    print(f"Seeded {len(initial_properties)} properties")
