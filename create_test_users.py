#!/usr/bin/env python3
"""
Create test users for Social Publishing testing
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

# Test users to create
TEST_USERS = [
    {
        "email": "admin@propertysense.ai",
        "password": "admin123",
        "name": "Admin User",
        "role": "admin"
    },
    {
        "email": "seller@propertysense.ai", 
        "password": "seller123",
        "name": "Seller User",
        "role": "seller"
    },
    {
        "email": "buyer@propertysense.ai",
        "password": "buyer123", 
        "name": "Buyer User",
        "role": "buyer"
    }
]

def create_test_users():
    """Create test users if they don't exist"""
    print(f"Creating test users at: {API_BASE}")
    
    for user_data in TEST_USERS:
        try:
            response = requests.post(
                f"{API_BASE}/auth/register",
                json=user_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Created {user_data['role']} user: {user_data['email']}")
            elif response.status_code == 400 and "already registered" in response.text:
                print(f"ℹ️  {user_data['role']} user already exists: {user_data['email']}")
            else:
                print(f"❌ Failed to create {user_data['role']} user: {response.status_code} - {response.text}")
                
        except Exception as e:
            print(f"❌ Error creating {user_data['role']} user: {str(e)}")

if __name__ == "__main__":
    create_test_users()