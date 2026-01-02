#!/usr/bin/env python3
"""
Approve seller's property as admin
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

def approve_seller_property():
    """Approve seller's property as admin"""
    print(f"Approving seller property at: {API_BASE}")
    
    # Login as admin
    try:
        login_response = requests.post(
            f"{API_BASE}/auth/login",
            json={"email": "admin@propertysense.ai", "password": "admin123"},
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        if login_response.status_code != 200:
            print(f"❌ Failed to login as admin: {login_response.status_code}")
            return
        
        token = login_response.json().get('access_token')
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        
        # Get all properties including pending ones
        response = requests.get(f"{API_BASE}/properties?include_pending=true", headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            properties = data.get('properties', data if isinstance(data, list) else [])
            
            # Find seller's pending property
            seller_user_id = "user_d1cd231ac964"  # From previous debug
            seller_properties = [p for p in properties if p.get('listed_by') == seller_user_id]
            
            print(f"Found {len(seller_properties)} properties by seller")
            
            for prop in seller_properties:
                property_id = prop['_id']
                status = prop.get('status', 'N/A')
                title = prop.get('title', 'N/A')
                
                print(f"Property: {title}")
                print(f"ID: {property_id}")
                print(f"Status: {status}")
                
                if status == 'pending':
                    # Approve the property
                    approval_data = {
                        "property_id": property_id,
                        "status": "approved",
                        "admin_notes": "Approved for testing social publishing feature"
                    }
                    
                    approve_response = requests.post(
                        f"{API_BASE}/admin/approve-property",
                        json=approval_data,
                        headers=headers,
                        timeout=10
                    )
                    
                    if approve_response.status_code == 200:
                        print(f"✅ Approved property: {property_id}")
                    else:
                        print(f"❌ Failed to approve property: {approve_response.status_code} - {approve_response.text}")
                else:
                    print(f"Property already {status}")
        else:
            print(f"❌ Failed to get properties: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    approve_seller_property()