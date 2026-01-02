#!/usr/bin/env python3
"""
Create a test property for the seller user
"""

import requests
import json
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / 'frontend' / '.env')

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://dubaihomes-ai.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

def create_seller_property():
    """Create a property for the seller user"""
    print(f"Creating seller property at: {API_BASE}")
    
    # First, login as seller to get auth token
    try:
        login_response = requests.post(
            f"{API_BASE}/auth/login",
            json={"email": "seller@propertysense.ai", "password": "seller123"},
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        if login_response.status_code != 200:
            print(f"❌ Failed to login as seller: {login_response.status_code}")
            return
        
        token = login_response.json().get('access_token')
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        
        # Create a property
        property_data = {
            "title": "Seller's Luxury Apartment in Business Bay",
            "price": 1800000,
            "currency": "AED",
            "type": "sale",
            "property_type": "Apartment",
            "bedrooms": 3,
            "bathrooms": 2,
            "area": 1200,
            "location": {
                "city": "Dubai",
                "area": "Business Bay",
                "address": "Bay Square Building"
            },
            "images": [
                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800"
            ],
            "features": ["Balcony", "Pool", "Gym", "Parking", "Canal View"],
            "description": "Beautiful 3-bedroom apartment with canal views. Perfect for families or investors.",
            "agent": {
                "name": "Seller User",
                "phone": "+971 50 999 8888",
                "email": "seller@propertysense.ai"
            }
        }
        
        response = requests.post(
            f"{API_BASE}/properties",
            json=property_data,
            headers=headers,
            timeout=15
        )
        
        if response.status_code == 200:
            data = response.json()
            property_id = data.get('_id') or data.get('id')
            print(f"✅ Created property for seller: {property_id}")
            return property_id
        else:
            print(f"❌ Failed to create property: {response.status_code} - {response.text}")
            return None
            
    except Exception as e:
        print(f"❌ Error creating seller property: {str(e)}")
        return None

if __name__ == "__main__":
    create_seller_property()