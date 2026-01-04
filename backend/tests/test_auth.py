#!/usr/bin/env python3
"""
Authentication and Authorization Testing for PropertySense AI
Tests user registration, login, role-based access control, and admin functionality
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
ROOT_DIR = Path(__file__).parent.parent.parent
load_dotenv(ROOT_DIR / 'frontend' / '.env')

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://realestate-toolkit-1.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

print(f"Testing authentication at: {API_BASE}")

class AuthTester:
    def __init__(self):
        self.test_results = {
            'health_check': {'status': 'pending', 'details': []},
            'user_registration': {'status': 'pending', 'details': []},
            'user_login': {'status': 'pending', 'details': []},
            'get_current_user': {'status': 'pending', 'details': []},
            'admin_endpoints': {'status': 'pending', 'details': []},
            'protected_routes': {'status': 'pending', 'details': []},
            'overall': {'passed': 0, 'failed': 0, 'errors': []}
        }
        
        # Store session tokens for different users
        self.tokens = {}
        
        # Test credentials from review request
        self.test_users = {
            'admin': {'email': 'admin@propertysense.ai', 'password': 'admin123'},
            'seller': {'email': 'seller@propertysense.ai', 'password': 'seller123'}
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

    def test_user_registration(self):
        """Test POST /api/auth/register endpoint"""
        print("\n🧪 Testing User Registration...")
        
        # Test 1: Create a new buyer user
        try:
            unique_id = str(uuid.uuid4())[:8]
            new_user = {
                "email": f"testbuyer_{unique_id}@propertysense.ai",
                "name": f"Test Buyer {unique_id}",
                "password": "testpass123",
                "role": "buyer"
            }
            
            response = requests.post(
                f"{API_BASE}/auth/register",
                json=new_user,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'access_token' in data and 'user' in data:
                    user_data = data['user']
                    self.log_result('user_registration', True, 
                                  f"New buyer user created successfully: {user_data.get('email')}")
                    
                    # Store token for later tests
                    self.tokens['new_buyer'] = data['access_token']
                    
                    # Verify user data
                    if (user_data.get('email') == new_user['email'] and 
                        user_data.get('role') == 'buyer'):
                        self.log_result('user_registration', True, "User data correctly stored")
                    else:
                        self.log_result('user_registration', False, "User data mismatch")
                else:
                    self.log_result('user_registration', False, 
                                  "Registration response missing required fields", data)
            else:
                self.log_result('user_registration', False, 
                              f"User registration failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('user_registration', False, f"User registration error: {str(e)}")

        # Test 2: Duplicate email rejection
        try:
            duplicate_user = {
                "email": f"testbuyer_{unique_id}@propertysense.ai",  # Same email as above
                "name": "Another Test User",
                "password": "anotherpass123",
                "role": "seller"
            }
            
            response = requests.post(
                f"{API_BASE}/auth/register",
                json=duplicate_user,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 400:
                data = response.json()
                if "already registered" in data.get('detail', '').lower():
                    self.log_result('user_registration', True, 
                                  "Correctly rejected duplicate email registration")
                else:
                    self.log_result('user_registration', False, 
                                  f"Wrong error message for duplicate email: {data.get('detail')}")
            else:
                self.log_result('user_registration', False, 
                              f"Should have rejected duplicate email with 400, got {response.status_code}")
        except Exception as e:
            self.log_result('user_registration', False, f"Duplicate email test error: {str(e)}")

    def test_user_login(self):
        """Test POST /api/auth/login endpoint"""
        print("\n🧪 Testing User Login...")
        
        # Test 1: Admin login with correct credentials
        try:
            admin_creds = self.test_users['admin']
            
            response = requests.post(
                f"{API_BASE}/auth/login",
                json=admin_creds,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'access_token' in data and 'user' in data:
                    user_data = data['user']
                    self.log_result('user_login', True, 
                                  f"Admin login successful: {user_data.get('email')}")
                    
                    # Store admin token
                    self.tokens['admin'] = data['access_token']
                    
                    # Verify admin role
                    if user_data.get('role') == 'admin':
                        self.log_result('user_login', True, "Admin role correctly assigned")
                    else:
                        self.log_result('user_login', False, 
                                      f"Expected admin role, got: {user_data.get('role')}")
                else:
                    self.log_result('user_login', False, 
                                  "Login response missing required fields", data)
            else:
                # If admin user doesn't exist, try to create it first
                if response.status_code == 401:
                    self.log_result('user_login', False, 
                                  "Admin user not found - may need to be created first", 
                                  response.text)
                    # Try to create admin user
                    self._create_test_admin()
                else:
                    self.log_result('user_login', False, 
                                  f"Admin login failed with status {response.status_code}", 
                                  response.text)
        except Exception as e:
            self.log_result('user_login', False, f"Admin login error: {str(e)}")

        # Test 2: Seller login
        try:
            seller_creds = self.test_users['seller']
            
            response = requests.post(
                f"{API_BASE}/auth/login",
                json=seller_creds,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'access_token' in data and 'user' in data:
                    user_data = data['user']
                    self.log_result('user_login', True, 
                                  f"Seller login successful: {user_data.get('email')}")
                    
                    # Store seller token
                    self.tokens['seller'] = data['access_token']
                    
                    # Verify seller role
                    if user_data.get('role') == 'seller':
                        self.log_result('user_login', True, "Seller role correctly assigned")
                    else:
                        self.log_result('user_login', False, 
                                      f"Expected seller role, got: {user_data.get('role')}")
                else:
                    self.log_result('user_login', False, 
                                  "Seller login response missing required fields", data)
            else:
                if response.status_code == 401:
                    self.log_result('user_login', False, 
                                  "Seller user not found - may need to be created first", 
                                  response.text)
                    # Try to create seller user
                    self._create_test_seller()
                else:
                    self.log_result('user_login', False, 
                                  f"Seller login failed with status {response.status_code}", 
                                  response.text)
        except Exception as e:
            self.log_result('user_login', False, f"Seller login error: {str(e)}")

        # Test 3: Login with wrong password
        try:
            wrong_creds = {
                "email": "admin@propertysense.ai",
                "password": "wrongpassword"
            }
            
            response = requests.post(
                f"{API_BASE}/auth/login",
                json=wrong_creds,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 401:
                self.log_result('user_login', True, 
                              "Correctly rejected login with wrong password")
            else:
                self.log_result('user_login', False, 
                              f"Should have rejected wrong password with 401, got {response.status_code}")
        except Exception as e:
            self.log_result('user_login', False, f"Wrong password test error: {str(e)}")

    def _create_test_admin(self):
        """Helper to create test admin user"""
        try:
            admin_user = {
                "email": "admin@propertysense.ai",
                "name": "Admin User",
                "password": "admin123",
                "role": "admin"
            }
            
            response = requests.post(
                f"{API_BASE}/auth/register",
                json=admin_user,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                self.tokens['admin'] = data['access_token']
                self.log_result('user_login', True, "Test admin user created successfully")
            else:
                self.log_result('user_login', False, f"Failed to create test admin: {response.text}")
        except Exception as e:
            self.log_result('user_login', False, f"Error creating test admin: {str(e)}")

    def _create_test_seller(self):
        """Helper to create test seller user"""
        try:
            seller_user = {
                "email": "seller@propertysense.ai",
                "name": "Seller User",
                "password": "seller123",
                "role": "seller"
            }
            
            response = requests.post(
                f"{API_BASE}/auth/register",
                json=seller_user,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                self.tokens['seller'] = data['access_token']
                self.log_result('user_login', True, "Test seller user created successfully")
            else:
                self.log_result('user_login', False, f"Failed to create test seller: {response.text}")
        except Exception as e:
            self.log_result('user_login', False, f"Error creating test seller: {str(e)}")

    def test_get_current_user(self):
        """Test GET /api/auth/me endpoint"""
        print("\n🧪 Testing Get Current User...")
        
        # Test with admin token
        if 'admin' in self.tokens:
            try:
                headers = {"Authorization": f"Bearer {self.tokens['admin']}"}
                
                response = requests.get(
                    f"{API_BASE}/auth/me",
                    headers=headers,
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if 'user_id' in data and 'email' in data and 'role' in data:
                        self.log_result('get_current_user', True, 
                                      f"Current user data retrieved: {data.get('email')} ({data.get('role')})")
                        
                        # Verify admin role
                        if data.get('role') == 'admin':
                            self.log_result('get_current_user', True, "Admin role verified in /me endpoint")
                        else:
                            self.log_result('get_current_user', False, 
                                          f"Role mismatch in /me endpoint: {data.get('role')}")
                    else:
                        self.log_result('get_current_user', False, 
                                      "Current user response missing required fields", data)
                else:
                    self.log_result('get_current_user', False, 
                                  f"Get current user failed with status {response.status_code}", 
                                  response.text)
            except Exception as e:
                self.log_result('get_current_user', False, f"Get current user error: {str(e)}")
        else:
            self.log_result('get_current_user', False, "No admin token available for testing")

        # Test without token (should fail)
        try:
            response = requests.get(
                f"{API_BASE}/auth/me",
                timeout=10
            )
            
            if response.status_code == 401:
                self.log_result('get_current_user', True, 
                              "Correctly rejected request without authentication token")
            else:
                self.log_result('get_current_user', False, 
                              f"Should have rejected unauthenticated request with 401, got {response.status_code}")
        except Exception as e:
            self.log_result('get_current_user', False, f"Unauthenticated test error: {str(e)}")

    def test_admin_endpoints(self):
        """Test admin-only endpoints"""
        print("\n🧪 Testing Admin Endpoints...")
        
        if 'admin' not in self.tokens:
            self.log_result('admin_endpoints', False, "No admin token available for testing")
            return
        
        admin_headers = {"Authorization": f"Bearer {self.tokens['admin']}"}
        
        # Test 1: GET /api/admin/dashboard
        try:
            response = requests.get(
                f"{API_BASE}/admin/dashboard",
                headers=admin_headers,
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'stats' in data and 'users_by_role' in data:
                    self.log_result('admin_endpoints', True, 
                                  "Admin dashboard data retrieved successfully")
                    
                    # Check stats structure
                    stats = data['stats']
                    if all(key in stats for key in ['total_users', 'total_properties']):
                        self.log_result('admin_endpoints', True, "Dashboard stats structure is correct")
                    else:
                        self.log_result('admin_endpoints', False, "Dashboard stats missing required fields")
                else:
                    self.log_result('admin_endpoints', False, 
                                  "Dashboard response missing required fields", data)
            else:
                self.log_result('admin_endpoints', False, 
                              f"Admin dashboard failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('admin_endpoints', False, f"Admin dashboard error: {str(e)}")

        # Test 2: GET /api/admin/users
        try:
            response = requests.get(
                f"{API_BASE}/admin/users",
                headers=admin_headers,
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'users' in data and isinstance(data['users'], list):
                    self.log_result('admin_endpoints', True, 
                                  f"Admin users list retrieved: {len(data['users'])} users")
                    
                    # Check if our test users are in the list
                    user_emails = [user.get('email') for user in data['users']]
                    if 'admin@propertysense.ai' in user_emails:
                        self.log_result('admin_endpoints', True, "Test admin user found in users list")
                    else:
                        self.log_result('admin_endpoints', False, "Test admin user not found in users list")
                else:
                    self.log_result('admin_endpoints', False, 
                                  "Users list response missing required fields", data)
            else:
                self.log_result('admin_endpoints', False, 
                              f"Admin users list failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('admin_endpoints', False, f"Admin users list error: {str(e)}")

        # Test 3: GET /api/admin/properties/pending
        try:
            response = requests.get(
                f"{API_BASE}/admin/properties/pending",
                headers=admin_headers,
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'properties' in data and isinstance(data['properties'], list):
                    self.log_result('admin_endpoints', True, 
                                  f"Pending properties retrieved: {len(data['properties'])} properties")
                else:
                    self.log_result('admin_endpoints', False, 
                                  "Pending properties response missing required fields", data)
            else:
                self.log_result('admin_endpoints', False, 
                              f"Pending properties failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('admin_endpoints', False, f"Pending properties error: {str(e)}")

        # Test 4: Non-admin access to admin endpoints
        if 'seller' in self.tokens:
            try:
                seller_headers = {"Authorization": f"Bearer {self.tokens['seller']}"}
                
                response = requests.get(
                    f"{API_BASE}/admin/dashboard",
                    headers=seller_headers,
                    timeout=10
                )
                
                if response.status_code == 403:
                    self.log_result('admin_endpoints', True, 
                                  "Correctly rejected non-admin access to admin dashboard")
                else:
                    self.log_result('admin_endpoints', False, 
                                  f"Should have rejected non-admin with 403, got {response.status_code}")
            except Exception as e:
                self.log_result('admin_endpoints', False, f"Non-admin access test error: {str(e)}")

    def test_protected_routes(self):
        """Test protected routes and role-based access"""
        print("\n🧪 Testing Protected Routes...")
        
        # Test 1: POST /api/properties (should require seller/agent/admin role)
        try:
            # Test with no authentication
            property_data = {
                "title": "Test Property",
                "price": 1000000,
                "currency": "AED",
                "type": "sale",
                "property_type": "Apartment",
                "bedrooms": 2,
                "bathrooms": 2,
                "area": 1200,
                "location": {
                    "city": "Dubai",
                    "area": "Test Area",
                    "address": "Test Address"
                },
                "description": "Test property for authentication testing"
            }
            
            response = requests.post(
                f"{API_BASE}/properties",
                json=property_data,
                headers={"Content-Type": "application/json"},
                timeout=15
            )
            
            if response.status_code == 401:
                self.log_result('protected_routes', True, 
                              "Correctly rejected unauthenticated property creation")
            else:
                self.log_result('protected_routes', False, 
                              f"Should have rejected unauthenticated request with 401, got {response.status_code}")
        except Exception as e:
            self.log_result('protected_routes', False, f"Unauthenticated property creation test error: {str(e)}")

        # Test 2: Test with seller token (should work)
        if 'seller' in self.tokens:
            try:
                seller_headers = {
                    "Authorization": f"Bearer {self.tokens['seller']}",
                    "Content-Type": "application/json"
                }
                
                response = requests.post(
                    f"{API_BASE}/properties",
                    json=property_data,
                    headers=seller_headers,
                    timeout=15
                )
                
                if response.status_code in [200, 201]:
                    self.log_result('protected_routes', True, 
                                  "Seller successfully created property")
                elif response.status_code == 403:
                    self.log_result('protected_routes', False, 
                                  "Seller was rejected from creating property (should be allowed)")
                else:
                    self.log_result('protected_routes', False, 
                                  f"Property creation with seller token failed: {response.status_code} - {response.text}")
            except Exception as e:
                self.log_result('protected_routes', False, f"Seller property creation test error: {str(e)}")

        # Test 3: Test with buyer token (should fail if we have one)
        if 'new_buyer' in self.tokens:
            try:
                buyer_headers = {
                    "Authorization": f"Bearer {self.tokens['new_buyer']}",
                    "Content-Type": "application/json"
                }
                
                response = requests.post(
                    f"{API_BASE}/properties",
                    json=property_data,
                    headers=buyer_headers,
                    timeout=15
                )
                
                if response.status_code == 403:
                    self.log_result('protected_routes', True, 
                                  "Correctly rejected buyer from creating property")
                elif response.status_code in [200, 201]:
                    self.log_result('protected_routes', False, 
                                  "Buyer should not be allowed to create properties")
                else:
                    self.log_result('protected_routes', False, 
                                  f"Unexpected response for buyer property creation: {response.status_code}")
            except Exception as e:
                self.log_result('protected_routes', False, f"Buyer property creation test error: {str(e)}")

    def run_all_tests(self):
        """Run all authentication tests"""
        print("🚀 Starting PropertySense AI Authentication Testing...")
        print("=" * 70)
        
        # Test API health first
        if not self.test_health_check():
            print("❌ API health check failed. Stopping tests.")
            return self.test_results
        
        # Run all tests
        self.test_user_registration()
        self.test_user_login()
        self.test_get_current_user()
        self.test_admin_endpoints()
        self.test_protected_routes()
        
        # Print summary
        print("\n" + "=" * 70)
        print("📊 AUTHENTICATION TEST SUMMARY")
        print("=" * 70)
        print(f"✅ Passed: {self.test_results['overall']['passed']}")
        print(f"❌ Failed: {self.test_results['overall']['failed']}")
        
        if self.test_results['overall']['errors']:
            print("\n🔍 FAILED TESTS:")
            for error in self.test_results['overall']['errors']:
                print(f"   • {error}")
        
        success_rate = self.test_results['overall']['passed'] / (self.test_results['overall']['passed'] + self.test_results['overall']['failed']) * 100 if (self.test_results['overall']['passed'] + self.test_results['overall']['failed']) > 0 else 0
        print(f"\n🎯 Success Rate: {success_rate:.1f}% ({self.test_results['overall']['passed']}/{self.test_results['overall']['passed'] + self.test_results['overall']['failed']} tests passed)")
        
        return self.test_results

if __name__ == "__main__":
    tester = AuthTester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit_code = 0 if results['overall']['failed'] == 0 else 1
    exit(exit_code)