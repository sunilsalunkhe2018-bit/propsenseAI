#!/usr/bin/env python3
"""
Backend API Testing for PropertySense AI - Lead Management Enhancement
Tests the Lead Management API endpoints with comprehensive scenarios
"""

import requests
import json
import uuid
import time
from datetime import datetime, timedelta, date
import os
from pathlib import Path
import base64

# Load environment variables
from dotenv import load_dotenv
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / 'frontend' / '.env')

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://realestate-toolkit-1.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

print(f"Testing backend at: {API_BASE}")

# Test credentials as specified in the review request
TEST_CREDENTIALS = {
    'admin': {'email': 'admin@propertysense.ai', 'password': 'admin123'},
    'seller': {'email': 'seller@propertysense.ai', 'password': 'seller123'},
    'buyer': {'email': 'buyer@propertysense.ai', 'password': 'buyer123'}
}

# Test property ID as specified in the review request
TEST_PROPERTY_ID = "695aa3f6ebcd1552978c936d"

class LeadManagementTester:
    def __init__(self):
        self.session_id = str(uuid.uuid4())
        self.auth_tokens = {}  # Store auth tokens for different users
        self.test_lead_id = None
        self.test_property_id = TEST_PROPERTY_ID
        self.seller_user_id = None
        self.test_results = {
            'health_check': {'status': 'pending', 'details': []},
            'authentication': {'status': 'pending', 'details': []},
            'express_interest_auth': {'status': 'pending', 'details': []},
            'express_interest_unauth': {'status': 'pending', 'details': []},
            'lead_notifications': {'status': 'pending', 'details': []},
            'contact_agent': {'status': 'pending', 'details': []},
            'overall': {'passed': 0, 'failed': 0, 'errors': []}
        }
        
    def log_result(self, test_name, success, message, details=None):
        """Log test result"""
        status = 'passed' if success else 'failed'
        self.test_results[test_name]['status'] = status
        self.test_results[test_name]['details'].append({
            'message': message,
            'details': details,
            'timestamp': datetime.now().isoformat()
        })
        
        if success:
            self.test_results['overall']['passed'] += 1
            print(f"✅ {test_name}: {message}")
        else:
            self.test_results['overall']['failed'] += 1
            self.test_results['overall']['errors'].append(f"{test_name}: {message}")
            print(f"❌ {test_name}: {message}")
            if details:
                print(f"   Details: {details}")

    def test_health_check(self):
        """Test basic API health"""
        try:
            response = requests.get(f"{API_BASE}/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                self.log_result('health_check', True, f"API is running - {data.get('message', 'OK')}")
                return True
            else:
                self.log_result('health_check', False, f"Health check failed with status {response.status_code}")
                return False
        except Exception as e:
            self.log_result('health_check', False, f"Health check error: {str(e)}")
            return False

    def authenticate_user(self, role):
        """Authenticate user and store token"""
        if role in self.auth_tokens:
            return self.auth_tokens[role]
        
        try:
            credentials = TEST_CREDENTIALS[role]
            response = requests.post(
                f"{API_BASE}/auth/login",
                json=credentials,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                token = data.get('access_token')
                user_data = data.get('user', {})
                
                if token:
                    self.auth_tokens[role] = token
                    # Store seller user ID for lead creation
                    if role == 'seller':
                        self.seller_user_id = user_data.get('id') or user_data.get('_id')
                    
                    self.log_result('authentication', True, f"{role.capitalize()} authentication successful")
                    return token
                else:
                    self.log_result('authentication', False, f"{role.capitalize()} login missing token", data)
                    return None
            else:
                self.log_result('authentication', False, 
                              f"{role.capitalize()} login failed with status {response.status_code}", 
                              response.text)
                return None
        except Exception as e:
            self.log_result('authentication', False, f"{role.capitalize()} authentication error: {str(e)}")
            return None

    def get_auth_headers(self, role):
        """Get authorization headers for a role"""
        token = self.authenticate_user(role)
        if token:
            return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        return {"Content-Type": "application/json"}

    def test_express_interest_authenticated(self):
        """Test Express Interest API with authenticated user"""
        print("\n🧪 Testing Express Interest API (Authenticated)...")
        
        try:
            headers = self.get_auth_headers('buyer')
            
            response = requests.post(
                f"{API_BASE}/express-interest?property_id={self.test_property_id}",
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('message') and data.get('lead_id'):
                    self.test_lead_id = data['lead_id']
                    self.log_result('express_interest_auth', True, 
                                  f"Express interest successful: {data['message']}")
                    
                    # Verify lead was created
                    if data.get('is_new'):
                        self.log_result('express_interest_auth', True, "New lead created successfully")
                    else:
                        self.log_result('express_interest_auth', True, "Existing lead updated with new engagement")
                else:
                    self.log_result('express_interest_auth', False, 
                                  "Express interest response missing message/lead_id", data)
            elif response.status_code == 401:
                self.log_result('express_interest_auth', False, 
                              "Authentication failed - check buyer credentials")
            elif response.status_code == 404:
                self.log_result('express_interest_auth', False, 
                              f"Property not found: {self.test_property_id}")
            else:
                self.log_result('express_interest_auth', False, 
                              f"Express interest failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('express_interest_auth', False, f"Express interest error: {str(e)}")

    def test_express_interest_unauthenticated(self):
        """Test Express Interest API without authentication"""
        print("\n🧪 Testing Express Interest API (Unauthenticated)...")
        
        try:
            response = requests.post(
                f"{API_BASE}/express-interest?property_id={self.test_property_id}",
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            if response.status_code == 401:
                data = response.json()
                if "login" in data.get('detail', '').lower():
                    self.log_result('express_interest_unauth', True, 
                                  "Correctly requires authentication")
                else:
                    self.log_result('express_interest_unauth', True, 
                                  f"Authentication required: {data.get('detail')}")
            else:
                self.log_result('express_interest_unauth', False, 
                              f"Expected 401 but got {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('express_interest_unauth', False, f"Unauthenticated test error: {str(e)}")

    def test_lead_notifications(self):
        """Test Lead Notifications API"""
        print("\n🧪 Testing Lead Notifications API...")
        
        try:
            headers = self.get_auth_headers('seller')
            
            response = requests.get(
                f"{API_BASE}/leads/notifications",
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields
                if 'new_leads_count' in data and 'recent_leads' in data:
                    new_count = data['new_leads_count']
                    recent_leads = data['recent_leads']
                    
                    self.log_result('lead_notifications', True, 
                                  f"Notifications retrieved: {new_count} new leads, {len(recent_leads)} recent")
                    
                    # Verify recent leads structure
                    if recent_leads and len(recent_leads) > 0:
                        first_lead = recent_leads[0]
                        required_fields = ['id', 'buyer', 'source', 'status']
                        if all(field in first_lead for field in required_fields):
                            self.log_result('lead_notifications', True, "Lead notification structure is correct")
                        else:
                            missing = [f for f in required_fields if f not in first_lead]
                            self.log_result('lead_notifications', False, f"Lead notification missing fields: {missing}")
                    else:
                        self.log_result('lead_notifications', True, "No recent leads found (expected for new system)")
                else:
                    self.log_result('lead_notifications', False, 
                                  "Response missing required fields", data)
            elif response.status_code == 401:
                self.log_result('lead_notifications', False, 
                              "Authentication failed - check seller credentials")
            else:
                self.log_result('lead_notifications', False, 
                              f"Lead notifications failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('lead_notifications', False, f"Lead notifications error: {str(e)}")

    def test_contact_agent(self):
        """Test Contact Agent API with auto-lead creation"""
        print("\n🧪 Testing Contact Agent API...")
        
        try:
            contact_data = {
                "property_id": self.test_property_id,
                "name": "Sarah Johnson",
                "email": "sarah.johnson@example.com",
                "phone": "+971501234567",
                "message": "I'm interested in this property. Could you please provide more details about the amenities and viewing schedule?"
            }
            
            response = requests.post(
                f"{API_BASE}/contact",
                json=contact_data,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields
                required_fields = ['message', 'lead_created', 'lead_id']
                if all(field in data for field in required_fields):
                    if data['lead_created'] and data['lead_id']:
                        self.log_result('contact_agent', True, 
                                      f"Contact successful with auto-lead creation: {data['lead_id']}")
                    else:
                        self.log_result('contact_agent', True, 
                                      "Contact successful but no lead created (property may not have agent)")
                    
                    # Verify agent email is returned
                    if 'agent_email' in data:
                        self.log_result('contact_agent', True, 
                                      f"Agent email provided: {data['agent_email']}")
                    else:
                        self.log_result('contact_agent', False, "Agent email not provided in response")
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_result('contact_agent', False, f"Contact response missing fields: {missing}")
            elif response.status_code == 404:
                self.log_result('contact_agent', False, 
                              f"Property not found: {self.test_property_id}")
            elif response.status_code == 400:
                self.log_result('contact_agent', False, 
                              "Invalid property ID format")
            else:
                self.log_result('contact_agent', False, 
                              f"Contact agent failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('contact_agent', False, f"Contact agent error: {str(e)}")

    def run_all_tests(self):
        """Run all Lead Management backend tests"""
        print("🚀 Starting PropertySense AI Lead Management Backend Testing...")
        print(f"Session ID: {self.session_id}")
        print(f"Test Property ID: {self.test_property_id}")
        print("=" * 60)
        
        # Test API health first
        if not self.test_health_check():
            print("❌ API health check failed. Stopping tests.")
            return self.test_results
        
        # Run all lead management tests
        self.test_express_interest_unauthenticated()
        self.test_express_interest_authenticated()
        self.test_lead_notifications()
        self.test_contact_agent()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 LEAD MANAGEMENT TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.test_results['overall']['passed']}")
        print(f"❌ Failed: {self.test_results['overall']['failed']}")
        
        if self.test_results['overall']['errors']:
            print("\n🔍 FAILED TESTS:")
            for error in self.test_results['overall']['errors']:
                print(f"   • {error}")
        
        total_tests = self.test_results['overall']['passed'] + self.test_results['overall']['failed']
        success_rate = (self.test_results['overall']['passed'] / total_tests * 100) if total_tests > 0 else 0
        print(f"\n🎯 Success Rate: {self.test_results['overall']['passed']}/{total_tests} tests passed ({success_rate:.1f}%)")
        
        return self.test_results

if __name__ == "__main__":
    tester = LeadManagementTester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit_code = 0 if results['overall']['failed'] == 0 else 1
    exit(exit_code)