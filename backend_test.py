#!/usr/bin/env python3
"""
Backend API Testing for PropertySense AI - Social Publishing Feature
Tests the Social Publishing AI Caption Generation and Publishing functionality
"""

import requests
import json
import uuid
import time
from datetime import datetime, timedelta
import os
from pathlib import Path

# Load environment variables
from dotenv import load_dotenv
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / 'frontend' / '.env')

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://dubaihomes-ai.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

print(f"Testing backend at: {API_BASE}")

# Test credentials as specified in the review request
TEST_CREDENTIALS = {
    'admin': {'email': 'admin@propertysense.ai', 'password': 'admin123'},
    'seller': {'email': 'seller@propertysense.ai', 'password': 'seller123'},
    'buyer': {'email': 'buyer@propertysense.ai', 'password': 'buyer123'}
}

class PropertySenseAPITester:
    def __init__(self):
        self.session_id = str(uuid.uuid4())
        self.auth_tokens = {}  # Store auth tokens for different users
        self.test_property_id = None
        self.seller_property_id = None
        self.test_results = {
            'health_check': {'status': 'pending', 'details': []},
            'authentication': {'status': 'pending', 'details': []},
            'social_platforms': {'status': 'pending', 'details': []},
            'caption_generation': {'status': 'pending', 'details': []},
            'social_publishing': {'status': 'pending', 'details': []},
            'user_config': {'status': 'pending', 'details': []},
            'role_based_access': {'status': 'pending', 'details': []},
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
                if token:
                    self.auth_tokens[role] = token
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

    def get_sample_property_id(self, role='admin'):
        """Get a sample property ID for testing"""
        if self.test_property_id:
            return self.test_property_id
        
        try:
            headers = self.get_auth_headers(role)
            response = requests.get(f"{API_BASE}/properties", headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'properties' in data and len(data['properties']) > 0:
                    self.test_property_id = data['properties'][0]['_id']
                    return self.test_property_id
                elif isinstance(data, list) and len(data) > 0:
                    self.test_property_id = data[0]['_id']
                    return self.test_property_id
        except Exception as e:
            print(f"Error getting sample property: {e}")
        
        # Return a mock property ID if no properties found
        return "507f1f77bcf86cd799439011"

    def get_seller_property_id(self):
        """Get a property ID owned by the seller for testing ownership"""
        if self.seller_property_id:
            return self.seller_property_id
        
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(f"{API_BASE}/properties", headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                properties = data.get('properties', data if isinstance(data, list) else [])
                
                # Find a property owned by seller
                seller_token = self.auth_tokens.get('seller')
                if seller_token:
                    # Decode token to get user_id (simplified approach)
                    for prop in properties:
                        # For testing, we'll use the first property as seller's property
                        self.seller_property_id = prop['_id']
                        return self.seller_property_id
        except Exception as e:
            print(f"Error getting seller property: {e}")
        
        # Use the same as test property for now
        return self.get_sample_property_id()

    def test_chat_message_api(self):
        """Test POST /api/chat/message endpoint"""
        print("\n🧪 Testing Chat Message API...")
        
        # Test 1: Property search query
        try:
            payload = {
                "message": "Show me villas in Dubai Marina",
                "session_id": self.session_id
            }
            
            response = requests.post(
                f"{API_BASE}/chat/message",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'response' in data and 'session_id' in data:
                    self.log_result('chat_message', True, 
                                  "Property search query successful", 
                                  f"Response length: {len(data['response'])} chars")
                    
                    # Check if response contains property information
                    if any(keyword in data['response'].lower() for keyword in ['villa', 'property', 'aed', 'bedroom']):
                        self.log_result('chat_message', True, "Response contains relevant property information")
                    else:
                        self.log_result('chat_message', False, "Response doesn't contain expected property information")
                else:
                    self.log_result('chat_message', False, "Response missing required fields", data)
            else:
                self.log_result('chat_message', False, 
                              f"Property search failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('chat_message', False, f"Property search error: {str(e)}")

        # Test 2: Market insights query
        try:
            payload = {
                "message": "What is the market trend in Dubai?",
                "session_id": self.session_id
            }
            
            response = requests.post(
                f"{API_BASE}/chat/message",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'response' in data:
                    self.log_result('chat_message', True, 
                                  "Market insights query successful",
                                  f"Tool used: {data.get('tool_used', 'None')}")
                    
                    # Check if response contains market information
                    if any(keyword in data['response'].lower() for keyword in ['market', 'price', 'average', 'statistics']):
                        self.log_result('chat_message', True, "Response contains market insights")
                    else:
                        self.log_result('chat_message', False, "Response doesn't contain expected market information")
                else:
                    self.log_result('chat_message', False, "Market insights response missing required fields", data)
            else:
                self.log_result('chat_message', False, 
                              f"Market insights failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('chat_message', False, f"Market insights error: {str(e)}")

        # Test 3: Multi-turn conversation
        try:
            payload = {
                "message": "Can you tell me more about the first property?",
                "session_id": self.session_id
            }
            
            response = requests.post(
                f"{API_BASE}/chat/message",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('session_id') == self.session_id:
                    self.log_result('chat_message', True, "Multi-turn conversation maintains session")
                else:
                    self.log_result('chat_message', False, "Session ID mismatch in multi-turn conversation")
            else:
                self.log_result('chat_message', False, 
                              f"Multi-turn conversation failed with status {response.status_code}")
        except Exception as e:
            self.log_result('chat_message', False, f"Multi-turn conversation error: {str(e)}")

    def get_sample_property_id(self):
        """Get a sample property ID for testing appointments"""
        try:
            response = requests.get(f"{API_BASE}/properties", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'properties' in data and len(data['properties']) > 0:
                    return data['properties'][0]['_id']
                elif isinstance(data, list) and len(data) > 0:
                    return data[0]['_id']
        except Exception as e:
            print(f"Error getting sample property: {e}")
        
        # Return a mock property ID if no properties found
        return "507f1f77bcf86cd799439011"

    def test_appointment_scheduling_api(self):
        """Test POST /api/chat/appointment endpoint"""
        print("\n🧪 Testing Appointment Scheduling API...")
        
        property_id = self.get_sample_property_id()
        
        # Test 1: Valid appointment request
        try:
            tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
            
            payload = {
                "property_id": property_id,
                "name": "Ahmed Al-Rashid",
                "phone": "+971501234567",
                "email": "ahmed.rashid@email.com",
                "date": tomorrow,
                "time": "14:00",
                "notes": "Interested in viewing this property for family",
                "session_id": self.session_id
            }
            
            response = requests.post(
                f"{API_BASE}/chat/appointment",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'appointment' in data:
                    appointment = data['appointment']
                    self.log_result('appointment_scheduling', True, 
                                  "Valid appointment scheduled successfully",
                                  f"Appointment ID: {appointment.get('id', 'N/A')}")
                    
                    # Verify appointment details
                    if (appointment.get('visitor_name') == payload['name'] and 
                        appointment.get('visitor_phone') == payload['phone']):
                        self.log_result('appointment_scheduling', True, "Appointment details correctly stored")
                    else:
                        self.log_result('appointment_scheduling', False, "Appointment details mismatch")
                else:
                    self.log_result('appointment_scheduling', False, 
                                  "Appointment response missing success/appointment fields", data)
            else:
                self.log_result('appointment_scheduling', False, 
                              f"Appointment scheduling failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('appointment_scheduling', False, f"Appointment scheduling error: {str(e)}")

        # Test 2: Missing required fields
        try:
            payload = {
                "property_id": property_id,
                "name": "Test User",
                # Missing phone, date, time
            }
            
            response = requests.post(
                f"{API_BASE}/chat/appointment",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if not data.get('success'):
                    self.log_result('appointment_scheduling', True, 
                                  "Correctly rejected appointment with missing fields",
                                  data.get('message', 'No message'))
                else:
                    self.log_result('appointment_scheduling', False, 
                                  "Should have rejected appointment with missing fields")
            else:
                # 422 or 400 status codes are also acceptable for validation errors
                if response.status_code in [400, 422]:
                    self.log_result('appointment_scheduling', True, 
                                  f"Correctly rejected with status {response.status_code}")
                else:
                    self.log_result('appointment_scheduling', False, 
                                  f"Unexpected status code {response.status_code} for invalid request")
        except Exception as e:
            self.log_result('appointment_scheduling', False, f"Missing fields test error: {str(e)}")

        # Test 3: Invalid property ID
        try:
            payload = {
                "property_id": "invalid_property_id",
                "name": "Test User",
                "phone": "+971501234567",
                "date": tomorrow,
                "time": "15:00"
            }
            
            response = requests.post(
                f"{API_BASE}/chat/appointment",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if not data.get('success'):
                    self.log_result('appointment_scheduling', True, 
                                  "Correctly rejected appointment with invalid property ID")
                else:
                    self.log_result('appointment_scheduling', False, 
                                  "Should have rejected appointment with invalid property ID")
            else:
                self.log_result('appointment_scheduling', False, 
                              f"Invalid property ID test failed with status {response.status_code}")
        except Exception as e:
            self.log_result('appointment_scheduling', False, f"Invalid property ID test error: {str(e)}")

    def test_chat_history_api(self):
        """Test GET /api/chat/history/{session_id} endpoint"""
        print("\n🧪 Testing Chat History API...")
        
        try:
            response = requests.get(
                f"{API_BASE}/chat/history/{self.session_id}",
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'messages' in data and 'session_id' in data:
                    messages = data['messages']
                    if len(messages) > 0:
                        self.log_result('chat_history', True, 
                                      f"Chat history retrieved successfully with {len(messages)} messages")
                        
                        # Verify message structure
                        first_message = messages[0]
                        if all(key in first_message for key in ['role', 'content', 'timestamp']):
                            self.log_result('chat_history', True, "Message structure is correct")
                        else:
                            self.log_result('chat_history', False, "Message structure missing required fields")
                    else:
                        self.log_result('chat_history', True, "Chat history retrieved (empty session)")
                else:
                    self.log_result('chat_history', False, 
                                  "Chat history response missing required fields", data)
            else:
                self.log_result('chat_history', False, 
                              f"Chat history failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('chat_history', False, f"Chat history error: {str(e)}")

        # Test with non-existent session
        try:
            fake_session = str(uuid.uuid4())
            response = requests.get(
                f"{API_BASE}/chat/history/{fake_session}",
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('messages') == []:
                    self.log_result('chat_history', True, "Correctly returns empty history for new session")
                else:
                    self.log_result('chat_history', False, "Should return empty history for non-existent session")
            else:
                self.log_result('chat_history', False, 
                              f"Non-existent session test failed with status {response.status_code}")
        except Exception as e:
            self.log_result('chat_history', False, f"Non-existent session test error: {str(e)}")

    def test_additional_endpoints(self):
        """Test additional chat endpoints"""
        print("\n🧪 Testing Additional Chat Endpoints...")
        
        # Test sessions list endpoint
        try:
            response = requests.get(f"{API_BASE}/chat/sessions", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'sessions' in data:
                    self.log_result('additional_endpoints', True, 
                                  f"Sessions list retrieved with {len(data['sessions'])} sessions")
                else:
                    self.log_result('additional_endpoints', False, "Sessions response missing 'sessions' field")
            else:
                self.log_result('additional_endpoints', False, 
                              f"Sessions list failed with status {response.status_code}")
        except Exception as e:
            self.log_result('additional_endpoints', False, f"Sessions list error: {str(e)}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting PropertySense AI Backend Testing...")
        print(f"Session ID: {self.session_id}")
        print("=" * 60)
        
        # Test API health first
        if not self.test_health_check():
            print("❌ API health check failed. Stopping tests.")
            return self.test_results
        
        # Run all tests
        self.test_chat_message_api()
        self.test_appointment_scheduling_api()
        self.test_chat_history_api()
        self.test_additional_endpoints()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.test_results['overall']['passed']}")
        print(f"❌ Failed: {self.test_results['overall']['failed']}")
        
        if self.test_results['overall']['errors']:
            print("\n🔍 FAILED TESTS:")
            for error in self.test_results['overall']['errors']:
                print(f"   • {error}")
        
        print(f"\n🎯 Success Rate: {self.test_results['overall']['passed']}/{self.test_results['overall']['passed'] + self.test_results['overall']['failed']} tests passed")
        
        return self.test_results

if __name__ == "__main__":
    tester = PropertySenseAPITester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit_code = 0 if results['overall']['failed'] == 0 else 1
    exit(exit_code)