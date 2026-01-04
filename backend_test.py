#!/usr/bin/env python3
"""
Backend API Testing for PropertySense AI - AI Lead Scoring System
Tests the AI Lead Scoring API endpoints with comprehensive scenarios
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
EXTERNAL_API_BASE = f"{BACKEND_URL}/api/v1/lead-scoring"

print(f"Testing backend at: {API_BASE}")
print(f"Testing external API at: {EXTERNAL_API_BASE}")

# Test credentials as specified in the review request
TEST_CREDENTIALS = {
    'admin': {'email': 'admin@propertysense.ai', 'password': 'admin123'},
    'seller': {'email': 'seller@propertysense.ai', 'password': 'seller123'},
    'buyer': {'email': 'buyer@propertysense.ai', 'password': 'buyer123'}
}

class AILeadScoringTester:
    def __init__(self):
        self.session_id = str(uuid.uuid4())
        self.auth_tokens = {}  # Store auth tokens for different users
        self.test_lead_id = None
        self.test_property_id = None
        self.seller_user_id = None
        self.test_results = {
            'health_check': {'status': 'pending', 'details': []},
            'authentication': {'status': 'pending', 'details': []},
            'create_lead': {'status': 'pending', 'details': []},
            'get_leads': {'status': 'pending', 'details': []},
            'add_communication': {'status': 'pending', 'details': []},
            'score_lead': {'status': 'pending', 'details': []},
            'dashboard_stats': {'status': 'pending', 'details': []},
            'external_health_check': {'status': 'pending', 'details': []},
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

    def create_test_property(self):
        """Create a test property for lead testing"""
        try:
            headers = self.get_auth_headers('seller')
            
            # Create property using form-data as required
            property_data = {
                'title': 'Luxury Downtown Dubai Apartment',
                'description': 'Beautiful 2-bedroom apartment in Downtown Dubai with Burj Khalifa views',
                'price': '1800000',  # AED 1.8M
                'property_type': 'apartment',
                'bedrooms': '2',
                'bathrooms': '2',
                'area': '1200',
                'type': 'sale',
                'location[address]': '123 Downtown Boulevard',
                'location[area]': 'Downtown Dubai',
                'location[city]': 'Dubai',
                'location[country]': 'UAE',
                'location[latitude]': '25.1972',
                'location[longitude]': '55.2744',
                'amenities[]': ['swimming_pool', 'gym', 'parking', 'concierge'],
                'agent[name]': 'Ahmed Al-Mansouri',
                'agent[phone]': '+971501234567',
                'agent[email]': 'ahmed@propertysense.ai'
            }
            
            response = requests.post(
                f"{API_BASE}/properties",
                data=property_data,
                headers={"Authorization": f"Bearer {self.auth_tokens['seller']}"},
                timeout=30
            )
            
            if response.status_code == 201:
                data = response.json()
                property_id = data.get('property', {}).get('_id') or data.get('_id')
                if property_id:
                    self.test_property_id = property_id
                    print(f"✅ Created test property: {property_id}")
                    return property_id
                else:
                    print(f"❌ Property creation response missing ID: {data}")
                    return None
            else:
                print(f"❌ Property creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Property creation error: {str(e)}")
            return None

    def test_create_lead(self):
        """Test creating a lead"""
        print("\n🧪 Testing Create Lead...")
        
        # Ensure we have a property and seller user ID
        if not self.test_property_id:
            self.test_property_id = self.create_test_property()
        
        if not self.seller_user_id:
            # Try to get seller user ID from authentication
            self.authenticate_user('seller')
        
        if not self.seller_user_id:
            self.log_result('create_lead', False, "Missing seller user ID for lead creation")
            return
        
        try:
            headers = self.get_auth_headers('seller')
            
            lead_data = {
                "property_id": self.test_property_id or "test-property-123",
                "buyer": {
                    "name": "John Smith",
                    "email": "john@example.com",
                    "phone": "+971501234567",
                    "budget_min": 1000000,
                    "budget_max": 2500000,
                    "pre_approved": True,
                    "investment_timeline": "immediate",
                    "buyer_type": "investor"
                },
                "source": "website",
                "notes": "Interested in Downtown Dubai properties"
            }
            
            response = requests.post(
                f"{API_BASE}/leads?agent_id={self.seller_user_id}",
                json=lead_data,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and data.get('lead_id'):
                    self.test_lead_id = data['lead_id']
                    self.log_result('create_lead', True, f"Lead created successfully: {self.test_lead_id}")
                else:
                    self.log_result('create_lead', False, "Lead creation response missing success/lead_id", data)
            else:
                self.log_result('create_lead', False, 
                              f"Lead creation failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('create_lead', False, f"Lead creation error: {str(e)}")

    def test_get_leads(self):
        """Test getting leads for agent"""
        print("\n🧪 Testing Get Leads for Agent...")
        
        if not self.seller_user_id:
            self.log_result('get_leads', False, "Missing seller user ID for get leads test")
            return
        
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(
                f"{API_BASE}/leads?agent_id={self.seller_user_id}",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'leads' in data:
                    leads = data['leads']
                    total = data.get('total', 0)
                    
                    self.log_result('get_leads', True, f"Retrieved {len(leads)} leads (total: {total})")
                    
                    # Verify lead structure if we have leads
                    if leads and len(leads) > 0:
                        first_lead = leads[0]
                        required_fields = ['id', 'agent_id', 'buyer', 'source', 'status']
                        if all(field in first_lead for field in required_fields):
                            self.log_result('get_leads', True, "Lead data structure is correct")
                            
                            # Check if our created lead is in the list
                            if self.test_lead_id:
                                lead_ids = [lead.get('id') for lead in leads]
                                if self.test_lead_id in lead_ids:
                                    self.log_result('get_leads', True, "Created lead found in leads list")
                                else:
                                    self.log_result('get_leads', False, "Created lead not found in leads list")
                        else:
                            missing = [f for f in required_fields if f not in first_lead]
                            self.log_result('get_leads', False, f"Lead missing required fields: {missing}")
                else:
                    self.log_result('get_leads', False, "Response missing 'leads' field", data)
            else:
                self.log_result('get_leads', False, 
                              f"Get leads failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('get_leads', False, f"Get leads error: {str(e)}")

    def test_add_communication(self):
        """Test adding communication to lead"""
        print("\n🧪 Testing Add Communication to Lead...")
        
        if not self.test_lead_id:
            self.log_result('add_communication', False, "No test lead available for communication test")
            return
        
        try:
            headers = self.get_auth_headers('seller')
            
            comm_data = {
                "type": "call",
                "direction": "outbound",
                "content": "Initial call to discuss property requirements. Buyer is very interested.",
                "sentiment": "positive"
            }
            
            response = requests.post(
                f"{API_BASE}/leads/{self.test_lead_id}/communications",
                json=comm_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and data.get('communication_id'):
                    self.log_result('add_communication', True, 
                                  f"Communication added successfully: {data['communication_id']}")
                else:
                    self.log_result('add_communication', False, 
                                  "Communication response missing success/communication_id", data)
            else:
                self.log_result('add_communication', False, 
                              f"Add communication failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('add_communication', False, f"Add communication error: {str(e)}")

    def test_score_lead(self):
        """Test AI-powered lead scoring"""
        print("\n🧪 Testing AI Lead Scoring...")
        
        if not self.test_lead_id:
            self.log_result('score_lead', False, "No test lead available for scoring test")
            return
        
        try:
            headers = self.get_auth_headers('seller')
            
            response = requests.post(
                f"{API_BASE}/leads/{self.test_lead_id}/score",
                headers=headers,
                timeout=60  # AI scoring might take time
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'score' in data:
                    score = data['score']
                    
                    # Verify score structure
                    required_fields = ['total_score', 'score_label', 'breakdown', 'ai_insights', 'next_steps', 'conversion_probability']
                    if all(field in score for field in required_fields):
                        self.log_result('score_lead', True, 
                                      f"AI scoring successful - Score: {score['total_score']}/100 ({score['score_label']})")
                        
                        # Verify breakdown structure
                        breakdown = score.get('breakdown', {})
                        breakdown_fields = ['market_trend_score', 'buyer_profile_score', 'communication_score', 
                                          'property_match_score', 'engagement_score', 'financial_readiness_score']
                        if all(field in breakdown for field in breakdown_fields):
                            self.log_result('score_lead', True, "Score breakdown structure is correct")
                        else:
                            missing = [f for f in breakdown_fields if f not in breakdown]
                            self.log_result('score_lead', False, f"Score breakdown missing fields: {missing}")
                        
                        # Verify next steps
                        next_steps = score.get('next_steps', [])
                        if next_steps and len(next_steps) > 0:
                            first_step = next_steps[0]
                            step_fields = ['priority', 'action', 'reasoning', 'timing']
                            if all(field in first_step for field in step_fields):
                                self.log_result('score_lead', True, 
                                              f"Next steps provided ({len(next_steps)} recommendations)")
                            else:
                                missing = [f for f in step_fields if f not in first_step]
                                self.log_result('score_lead', False, f"Next step missing fields: {missing}")
                        else:
                            self.log_result('score_lead', False, "No next steps provided")
                        
                        # Verify AI insights
                        ai_insights = score.get('ai_insights', '')
                        if ai_insights and len(ai_insights) > 10:
                            self.log_result('score_lead', True, "AI insights provided")
                        else:
                            self.log_result('score_lead', False, "AI insights missing or too short")
                        
                        # Verify conversion probability
                        conv_prob = score.get('conversion_probability')
                        if conv_prob is not None and 0 <= conv_prob <= 100:
                            self.log_result('score_lead', True, f"Conversion probability: {conv_prob}%")
                        else:
                            self.log_result('score_lead', False, f"Invalid conversion probability: {conv_prob}")
                    else:
                        missing = [f for f in required_fields if f not in score]
                        self.log_result('score_lead', False, f"Score missing required fields: {missing}")
                else:
                    self.log_result('score_lead', False, "Scoring response missing success/score", data)
            else:
                self.log_result('score_lead', False, 
                              f"Lead scoring failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('score_lead', False, f"Lead scoring error: {str(e)}")

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n🧪 Testing Dashboard Stats...")
        
        if not self.seller_user_id:
            self.log_result('dashboard_stats', False, "Missing seller user ID for dashboard stats test")
            return
        
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(
                f"{API_BASE}/leads/dashboard/stats?agent_id={self.seller_user_id}",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify expected structure
                expected_fields = ['total_leads', 'by_status', 'by_score', 'recent_leads', 'conversion_rate']
                if all(field in data for field in expected_fields):
                    self.log_result('dashboard_stats', True, "Dashboard stats structure is correct")
                    
                    # Verify specific sections
                    total_leads = data.get('total_leads', 0)
                    self.log_result('dashboard_stats', True, f"Total leads: {total_leads}")
                    
                    by_status = data.get('by_status', {})
                    if isinstance(by_status, dict):
                        self.log_result('dashboard_stats', True, f"Status breakdown: {by_status}")
                    
                    by_score = data.get('by_score', {})
                    if isinstance(by_score, dict) and all(k in by_score for k in ['hot', 'warm', 'cold']):
                        self.log_result('dashboard_stats', True, 
                                      f"Score breakdown: Hot={by_score['hot']}, Warm={by_score['warm']}, Cold={by_score['cold']}")
                    else:
                        self.log_result('dashboard_stats', False, "Score breakdown missing hot/warm/cold categories")
                    
                    recent_leads = data.get('recent_leads', [])
                    if isinstance(recent_leads, list):
                        self.log_result('dashboard_stats', True, f"Recent leads: {len(recent_leads)} items")
                    
                    conversion_rate = data.get('conversion_rate')
                    if conversion_rate is not None:
                        self.log_result('dashboard_stats', True, f"Conversion rate: {conversion_rate}%")
                else:
                    missing = [f for f in expected_fields if f not in data]
                    self.log_result('dashboard_stats', False, f"Dashboard stats missing fields: {missing}")
            else:
                self.log_result('dashboard_stats', False, 
                              f"Dashboard stats failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('dashboard_stats', False, f"Dashboard stats error: {str(e)}")

    def test_external_health_check(self):
        """Test external API health check"""
        print("\n🧪 Testing External API Health Check...")
        
        try:
            response = requests.get(f"{EXTERNAL_API_BASE}/health", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('status') == 'healthy':
                    self.log_result('external_health_check', True, 
                                  f"External API healthy - Service: {data.get('service', 'Unknown')}")
                    
                    # Verify response structure
                    expected_fields = ['status', 'service', 'version', 'timestamp']
                    if all(field in data for field in expected_fields):
                        self.log_result('external_health_check', True, "Health check response structure is correct")
                    else:
                        missing = [f for f in expected_fields if f not in data]
                        self.log_result('external_health_check', False, f"Health check missing fields: {missing}")
                else:
                    self.log_result('external_health_check', False, f"External API not healthy: {data.get('status')}")
            else:
                self.log_result('external_health_check', False, 
                              f"External health check failed with status {response.status_code}")
        except Exception as e:
            self.log_result('external_health_check', False, f"External health check error: {str(e)}")

    def run_all_tests(self):
        """Run all AI Lead Scoring backend tests"""
        print("🚀 Starting PropertySense AI Lead Scoring Backend Testing...")
        print(f"Session ID: {self.session_id}")
        print("=" * 60)
        
        # Test API health first
        if not self.test_health_check():
            print("❌ API health check failed. Stopping tests.")
            return self.test_results
        
        # Test external API health
        self.test_external_health_check()
        
        # Run all lead scoring tests
        self.test_create_lead()
        self.test_get_leads()
        self.test_add_communication()
        self.test_score_lead()
        self.test_dashboard_stats()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 AI LEAD SCORING TEST SUMMARY")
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
    tester = AILeadScoringTester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit_code = 0 if results['overall']['failed'] == 0 else 1
    exit(exit_code)