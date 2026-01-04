#!/usr/bin/env python3
"""
Debug seller property ownership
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

def debug_seller_ownership():
    """Debug seller property ownership"""
    print(f"Debugging seller ownership at: {API_BASE}")
    
    # Login as seller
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
        
        # Get all properties including pending ones
        response = requests.get(f"{API_BASE}/properties?include_pending=true", headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            properties = data.get('properties', data if isinstance(data, list) else [])
            
            print(f"\n📋 Found {len(properties)} properties:")
            
            seller_properties = []
            for prop in properties:
                listed_by = prop.get('listed_by', 'N/A')
                is_seller_property = listed_by == seller_user_id
                print(f"   Property ID: {prop['_id']}")
                print(f"   Title: {prop.get('title', 'N/A')}")
                print(f"   Listed by: {listed_by}")
                print(f"   Is seller's property: {is_seller_property}")
                print(f"   ---")
                
                if is_seller_property:
                    seller_properties.append(prop)
            
            print(f"\n🏠 Seller owns {len(seller_properties)} properties")
            
            if seller_properties:
                test_property = seller_properties[0]
                print(f"\n🧪 Testing with seller's property: {test_property['_id']}")
                
                # Test caption generation
                payload = {
                    "property_id": test_property['_id'],
                    "platforms": ["facebook"]
                }
                
                response = requests.post(
                    f"{API_BASE}/social/generate-captions",
                    json=payload,
                    headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                    timeout=30
                )
                
                print(f"Caption generation result: {response.status_code}")
                if response.status_code != 200:
                    print(f"Error: {response.text}")
                else:
                    print("✅ Caption generation successful!")
            else:
                print("❌ No properties owned by seller found")
        else:
            print(f"❌ Failed to get properties: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    debug_seller_ownership()