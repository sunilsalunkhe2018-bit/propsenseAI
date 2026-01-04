#!/usr/bin/env python3
"""
Create a test property for the seller user with correct user_id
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
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://realestate-toolkit-1.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

def create_seller_property():
    """Create a property for the seller user"""
    print(f"Creating seller property at: {API_BASE}")
    
    # First, login as seller to get auth token and user_id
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
        
        login_data = login_response.json()
        token = login_data.get('access_token')
        seller_user_id = login_data.get('user', {}).get('user_id')
        
        print(f"✅ Seller logged in successfully")
        print(f"   Seller user_id: {seller_user_id}")
        
        headers = {"Authorization": f"Bearer {token}"}
        
        # Create a property using form data
        property_data = {
            "title": "Seller's Test Property for Social Publishing",
            "description": "Beautiful 2-bedroom apartment with city views. Perfect for testing social publishing features.",
            "price": 1500000,
            "type": "sale",
            "property_type": "Apartment",
            "bedrooms": 2,
            "bathrooms": 2,
            "area": 1000,
            "city": "Dubai",
            "area_location": "Business Bay",
            "address": "Test Building",
            "features": json.dumps(["Balcony", "Pool", "Gym", "Parking"]),
            "agent_name": "Seller User",
            "agent_phone": "+971 50 999 8888",
            "agent_email": "seller@propertysense.ai",
            "featured": False
        }
        
        response = requests.post(
            f"{API_BASE}/properties",
            data=property_data,
            headers=headers,
            timeout=15
        )
        
        if response.status_code == 200:
            data = response.json()
            property_id = data.get('_id') or data.get('id')
            listed_by = data.get('listed_by')
            status = data.get('status')
            
            print(f"✅ Created property for seller:")
            print(f"   Property ID: {property_id}")
            print(f"   Listed by: {listed_by}")
            print(f"   Status: {status}")
            print(f"   Expected user_id: {seller_user_id}")
            print(f"   Match: {listed_by == seller_user_id}")
            
            return property_id
        else:
            print(f"❌ Failed to create property: {response.status_code} - {response.text}")
            return None
            
    except Exception as e:
        print(f"❌ Error creating seller property: {str(e)}")
        return None

if __name__ == "__main__":
    create_seller_property()