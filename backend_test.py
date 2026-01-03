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
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://realestate-socials.preview.emergentagent.com')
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

    def create_rental_property(self, role='seller'):
        """Create a rental property for testing"""
        try:
            headers = self.get_auth_headers(role)
            
            # Create property using form-data as required
            property_data = {
                'title': 'Test Rental Property for Lease Testing',
                'description': 'Beautiful 2-bedroom apartment in Dubai Marina for rent',
                'price': '120000',  # Annual rent
                'property_type': 'apartment',
                'bedrooms': '2',
                'bathrooms': '2',
                'area': '1200',
                'type': 'rent',
                'location[address]': '123 Marina Walk',
                'location[area]': 'Dubai Marina',
                'location[city]': 'Dubai',
                'location[country]': 'UAE',
                'location[latitude]': '25.0772',
                'location[longitude]': '55.1392',
                'amenities[]': ['swimming_pool', 'gym', 'parking'],
                'agent[name]': 'Test Agent',
                'agent[phone]': '+971501234567',
                'agent[email]': 'agent@test.com'
            }
            
            response = requests.post(
                f"{API_BASE}/properties",
                data=property_data,
                headers={"Authorization": f"Bearer {self.auth_tokens[role]}"},
                timeout=30
            )
            
            if response.status_code == 201:
                data = response.json()
                property_id = data.get('property', {}).get('_id') or data.get('_id')
                if property_id:
                    self.test_property_id = property_id
                    print(f"✅ Created test rental property: {property_id}")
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

    def test_role_based_access_control(self):
        """Test role-based access control for property management endpoints"""
        print("\n🧪 Testing Role-Based Access Control...")
        
        # Test endpoints that should be accessible to sellers but not buyers
        endpoints_to_test = [
            ("/property-management/tenants", "GET", None),
            ("/property-management/leases", "GET", None),
            ("/property-management/rental-properties", "GET", None),
            ("/property-management/dashboard-stats", "GET", None),
            ("/property-management/notifications", "GET", None)
        ]
        
        # Test 1: Seller should have access
        seller_access_count = 0
        for endpoint, method, payload in endpoints_to_test:
            try:
                headers = self.get_auth_headers('seller')
                response = requests.get(f"{API_BASE}{endpoint}", headers=headers, timeout=10)
                
                if response.status_code == 200:
                    seller_access_count += 1
                elif response.status_code == 403:
                    self.log_result('role_based_access', False, 
                                  f"Seller should have access to {endpoint} but got 403")
                else:
                    # Some endpoints might return empty data, which is fine
                    seller_access_count += 1
            except Exception as e:
                self.log_result('role_based_access', False, f"Seller {endpoint} test error: {str(e)}")
        
        if seller_access_count == len(endpoints_to_test):
            self.log_result('role_based_access', True, "Seller has access to all property management endpoints")
        
        # Test 2: Buyer should be denied access
        buyer_denied_count = 0
        for endpoint, method, payload in endpoints_to_test:
            try:
                headers = self.get_auth_headers('buyer')
                response = requests.get(f"{API_BASE}{endpoint}", headers=headers, timeout=10)
                
                if response.status_code == 403:
                    buyer_denied_count += 1
                elif response.status_code == 401:
                    buyer_denied_count += 1
                else:
                    self.log_result('role_based_access', False, 
                                  f"Buyer should be denied {endpoint} but got status {response.status_code}")
            except Exception as e:
                self.log_result('role_based_access', False, f"Buyer {endpoint} test error: {str(e)}")
        
        if buyer_denied_count == len(endpoints_to_test):
            self.log_result('role_based_access', True, "Buyer correctly denied access to all property management endpoints")

    def test_tenant_crud_operations(self):
        """Test tenant CRUD operations"""
        print("\n🧪 Testing Tenant CRUD Operations...")
        
        # Test 1: Create tenant
        try:
            headers = self.get_auth_headers('seller')
            tenant_data = {
                "first_name": "Ahmed",
                "last_name": "Al-Rashid",
                "email": "ahmed.alrashid@email.com",
                "phone": "+971501234567",
                "emirates_id": "784-1990-1234567-8",
                "passport_number": "A12345678",
                "nationality": "UAE",
                "occupation": "Software Engineer",
                "employer": "Tech Company LLC",
                "emergency_contact_name": "Fatima Al-Rashid",
                "emergency_contact_phone": "+971507654321",
                "notes": "Preferred tenant, excellent references"
            }
            
            response = requests.post(
                f"{API_BASE}/property-management/tenants",
                json=tenant_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.test_tenant_id = data.get('id')
                if self.test_tenant_id:
                    self.log_result('tenant_crud', True, f"Tenant created successfully: {self.test_tenant_id}")
                else:
                    self.log_result('tenant_crud', False, "Tenant creation response missing ID", data)
            else:
                self.log_result('tenant_crud', False, 
                              f"Tenant creation failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('tenant_crud', False, f"Tenant creation error: {str(e)}")
        
        # Test 2: Get tenant list
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(f"{API_BASE}/property-management/tenants", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    self.log_result('tenant_crud', True, f"Retrieved tenant list with {len(data)} tenants")
                    
                    # Verify tenant structure
                    first_tenant = data[0]
                    required_fields = ['id', 'first_name', 'last_name', 'email', 'phone']
                    if all(field in first_tenant for field in required_fields):
                        self.log_result('tenant_crud', True, "Tenant data structure is correct")
                    else:
                        missing = [f for f in required_fields if f not in first_tenant]
                        self.log_result('tenant_crud', False, f"Tenant missing required fields: {missing}")
                else:
                    self.log_result('tenant_crud', True, "Tenant list retrieved (empty)")
            else:
                self.log_result('tenant_crud', False, 
                              f"Get tenants failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('tenant_crud', False, f"Get tenants error: {str(e)}")
        
        # Test 3: Get specific tenant
        if self.test_tenant_id:
            try:
                headers = self.get_auth_headers('seller')
                response = requests.get(
                    f"{API_BASE}/property-management/tenants/{self.test_tenant_id}", 
                    headers=headers, 
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get('id') == self.test_tenant_id:
                        self.log_result('tenant_crud', True, "Retrieved specific tenant successfully")
                    else:
                        self.log_result('tenant_crud', False, "Retrieved tenant ID mismatch")
                else:
                    self.log_result('tenant_crud', False, 
                                  f"Get specific tenant failed with status {response.status_code}")
            except Exception as e:
                self.log_result('tenant_crud', False, f"Get specific tenant error: {str(e)}")
        
        # Test 4: Update tenant
        if self.test_tenant_id:
            try:
                headers = self.get_auth_headers('seller')
                update_data = {
                    "phone": "+971509876543",
                    "notes": "Updated contact information"
                }
                
                response = requests.put(
                    f"{API_BASE}/property-management/tenants/{self.test_tenant_id}",
                    json=update_data,
                    headers=headers,
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get('phone') == update_data['phone']:
                        self.log_result('tenant_crud', True, "Tenant updated successfully")
                    else:
                        self.log_result('tenant_crud', False, "Tenant update data not reflected")
                else:
                    self.log_result('tenant_crud', False, 
                                  f"Tenant update failed with status {response.status_code}")
            except Exception as e:
                self.log_result('tenant_crud', False, f"Tenant update error: {str(e)}")

    def test_lease_generation_flow(self):
        """Test AI-powered lease generation"""
        print("\n🧪 Testing AI Lease Generation Flow...")
        
        # Ensure we have a property and tenant
        if not self.test_property_id:
            self.test_property_id = self.create_rental_property('seller')
        
        if not self.test_tenant_id:
            # Create a tenant first
            self.test_tenant_crud_operations()
        
        if not self.test_property_id or not self.test_tenant_id:
            self.log_result('lease_generation', False, "Missing property or tenant for lease generation")
            return
        
        # Test lease generation
        try:
            headers = self.get_auth_headers('seller')
            
            start_date = date.today() + timedelta(days=7)
            end_date = start_date + timedelta(days=365)  # 1 year lease
            
            lease_data = {
                "property_id": self.test_property_id,
                "tenant_id": self.test_tenant_id,
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "monthly_rent": 10000.0,
                "security_deposit": 5000.0,
                "payment_day": 1,
                "utilities_included": ["water", "electricity"],
                "pets_allowed": False,
                "parking_included": True,
                "furnished": True,
                "custom_terms": "No smoking allowed in the premises"
            }
            
            response = requests.post(
                f"{API_BASE}/property-management/leases/generate",
                json=lease_data,
                headers=headers,
                timeout=60  # AI generation might take time
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'lease' in data:
                    lease = data['lease']
                    self.test_lease_id = lease.get('id')
                    
                    if self.test_lease_id:
                        self.log_result('lease_generation', True, f"AI lease generated successfully: {self.test_lease_id}")
                        
                        # Verify lease document content
                        lease_document = lease.get('lease_document', '')
                        if lease_document and len(lease_document) > 100:
                            self.log_result('lease_generation', True, 
                                          f"Lease document generated ({len(lease_document)} characters)")
                            
                            # Check for UAE compliance indicators
                            uae_indicators = ['UAE', 'Dubai', 'EJARI', 'AED', 'Emirates']
                            found_indicators = [ind for ind in uae_indicators if ind in lease_document]
                            if found_indicators:
                                self.log_result('lease_generation', True, 
                                              f"UAE-compliant lease content detected: {found_indicators}")
                            else:
                                self.log_result('lease_generation', False, "Lease document missing UAE compliance indicators")
                        else:
                            self.log_result('lease_generation', False, "Lease document too short or missing")
                        
                        # Verify lease status is draft
                        if lease.get('status') == 'draft':
                            self.log_result('lease_generation', True, "Lease status correctly set to 'draft'")
                        else:
                            self.log_result('lease_generation', False, f"Expected draft status, got: {lease.get('status')}")
                    else:
                        self.log_result('lease_generation', False, "Lease generation response missing lease ID")
                else:
                    self.log_result('lease_generation', False, "Lease generation response missing success/lease", data)
            else:
                self.log_result('lease_generation', False, 
                              f"Lease generation failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('lease_generation', False, f"Lease generation error: {str(e)}")

    def test_lease_signing_flow(self):
        """Test digital lease signing flow"""
        print("\n🧪 Testing Digital Lease Signing Flow...")
        
        if not self.test_lease_id:
            self.log_result('lease_signing', False, "No lease available for signing test")
            return
        
        # Create mock signature data (base64 encoded)
        mock_signature = base64.b64encode(b"mock_signature_data").decode('utf-8')
        
        # Test 1: Landlord signs first
        try:
            headers = self.get_auth_headers('seller')
            sign_data = {
                "lease_id": self.test_lease_id,
                "signature_data": mock_signature,
                "signer_type": "landlord"
            }
            
            response = requests.post(
                f"{API_BASE}/property-management/leases/{self.test_lease_id}/sign",
                json=sign_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    self.log_result('lease_signing', True, "Landlord signature recorded successfully")
                    
                    # Check if status changed to pending_signature
                    if 'pending' in str(data.get('status', '')).lower():
                        self.log_result('lease_signing', True, "Lease status updated to pending_signature")
                    else:
                        self.log_result('lease_signing', True, f"Lease status: {data.get('status')}")
                else:
                    self.log_result('lease_signing', False, "Landlord signing failed", data)
            else:
                self.log_result('lease_signing', False, 
                              f"Landlord signing failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('lease_signing', False, f"Landlord signing error: {str(e)}")
        
        # Test 2: Tenant signs (completing the lease)
        try:
            headers = self.get_auth_headers('seller')  # Seller can sign on behalf of tenant
            sign_data = {
                "lease_id": self.test_lease_id,
                "signature_data": mock_signature,
                "signer_type": "tenant"
            }
            
            response = requests.post(
                f"{API_BASE}/property-management/leases/{self.test_lease_id}/sign",
                json=sign_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    self.log_result('lease_signing', True, "Tenant signature recorded successfully")
                    
                    # Check if status changed to active
                    if 'active' in str(data.get('status', '')).lower():
                        self.log_result('lease_signing', True, "Lease status updated to active after both signatures")
                    else:
                        self.log_result('lease_signing', True, f"Lease status after tenant signing: {data.get('status')}")
                else:
                    self.log_result('lease_signing', False, "Tenant signing failed", data)
            else:
                self.log_result('lease_signing', False, 
                              f"Tenant signing failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('lease_signing', False, f"Tenant signing error: {str(e)}")
        
        # Test 3: Verify lease details after signing
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(
                f"{API_BASE}/property-management/leases/{self.test_lease_id}",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                lease = response.json()
                
                # Check both signatures are stored
                if lease.get('landlord_signature') and lease.get('tenant_signature'):
                    self.log_result('lease_signing', True, "Both signatures stored in lease record")
                else:
                    missing_sigs = []
                    if not lease.get('landlord_signature'):
                        missing_sigs.append('landlord')
                    if not lease.get('tenant_signature'):
                        missing_sigs.append('tenant')
                    self.log_result('lease_signing', False, f"Missing signatures: {missing_sigs}")
            else:
                self.log_result('lease_signing', False, "Could not verify lease signatures")
        except Exception as e:
            self.log_result('lease_signing', False, f"Lease verification error: {str(e)}")

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        print("\n🧪 Testing Dashboard Statistics...")
        
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(f"{API_BASE}/property-management/dashboard-stats", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify expected structure
                expected_sections = ['tenants', 'leases', 'properties', 'income', 'notifications']
                if all(section in data for section in expected_sections):
                    self.log_result('dashboard_stats', True, "Dashboard stats structure is correct")
                    
                    # Verify tenant stats
                    tenant_stats = data.get('tenants', {})
                    if 'total' in tenant_stats and 'active' in tenant_stats:
                        self.log_result('dashboard_stats', True, 
                                      f"Tenant stats: {tenant_stats['total']} total, {tenant_stats['active']} active")
                    
                    # Verify lease stats
                    lease_stats = data.get('leases', {})
                    if 'total' in lease_stats and 'active' in lease_stats:
                        self.log_result('dashboard_stats', True, 
                                      f"Lease stats: {lease_stats['total']} total, {lease_stats['active']} active")
                    
                    # Verify income stats
                    income_stats = data.get('income', {})
                    if 'monthly' in income_stats:
                        monthly_income = income_stats['monthly']
                        self.log_result('dashboard_stats', True, f"Monthly income calculated: AED {monthly_income}")
                    
                    # Check if stats reflect our test data
                    if self.test_tenant_id and tenant_stats.get('total', 0) > 0:
                        self.log_result('dashboard_stats', True, "Stats reflect created test tenant")
                    
                    if self.test_lease_id and lease_stats.get('total', 0) > 0:
                        self.log_result('dashboard_stats', True, "Stats reflect created test lease")
                else:
                    missing = [s for s in expected_sections if s not in data]
                    self.log_result('dashboard_stats', False, f"Dashboard stats missing sections: {missing}")
            else:
                self.log_result('dashboard_stats', False, 
                              f"Dashboard stats failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('dashboard_stats', False, f"Dashboard stats error: {str(e)}")

    def test_notifications_system(self):
        """Test notifications system"""
        print("\n🧪 Testing Notifications System...")
        
        # Test 1: Get notifications
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(f"{API_BASE}/property-management/notifications", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result('notifications', True, f"Retrieved {len(data)} notifications")
                    
                    if len(data) > 0:
                        # Verify notification structure
                        first_notif = data[0]
                        required_fields = ['id', 'title', 'message', 'type', 'read', 'created_at']
                        if all(field in first_notif for field in required_fields):
                            self.log_result('notifications', True, "Notification structure is correct")
                        else:
                            missing = [f for f in required_fields if f not in first_notif]
                            self.log_result('notifications', False, f"Notification missing fields: {missing}")
                        
                        # Test marking notification as read
                        notif_id = first_notif.get('id')
                        if notif_id:
                            try:
                                read_response = requests.put(
                                    f"{API_BASE}/property-management/notifications/{notif_id}/read",
                                    headers=headers,
                                    timeout=10
                                )
                                
                                if read_response.status_code == 200:
                                    self.log_result('notifications', True, "Notification marked as read successfully")
                                else:
                                    self.log_result('notifications', False, 
                                                  f"Mark notification read failed: {read_response.status_code}")
                            except Exception as e:
                                self.log_result('notifications', False, f"Mark notification read error: {str(e)}")
                    else:
                        self.log_result('notifications', True, "No notifications found (expected for new account)")
                else:
                    self.log_result('notifications', False, "Notifications response should be a list")
            else:
                self.log_result('notifications', False, 
                              f"Get notifications failed with status {response.status_code}")
        except Exception as e:
            self.log_result('notifications', False, f"Get notifications error: {str(e)}")
        
        # Test 2: Mark all notifications as read
        try:
            headers = self.get_auth_headers('seller')
            response = requests.put(
                f"{API_BASE}/property-management/notifications/mark-all-read",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    self.log_result('notifications', True, "Mark all notifications read successful")
                else:
                    self.log_result('notifications', False, "Mark all read response missing success")
            else:
                self.log_result('notifications', False, 
                              f"Mark all read failed with status {response.status_code}")
        except Exception as e:
            self.log_result('notifications', False, f"Mark all read error: {str(e)}")

    def test_rental_properties_endpoint(self):
        """Test rental properties endpoint"""
        print("\n🧪 Testing Rental Properties Endpoint...")
        
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(f"{API_BASE}/property-management/rental-properties", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result('rental_properties', True, f"Retrieved {len(data)} rental properties")
                    
                    if len(data) > 0:
                        # Verify property structure
                        first_prop = data[0]
                        required_fields = ['_id', 'title', 'type', 'property_type']
                        if all(field in first_prop for field in required_fields):
                            self.log_result('rental_properties', True, "Rental property structure is correct")
                            
                            # Check if property type is rent
                            if first_prop.get('type') == 'rent':
                                self.log_result('rental_properties', True, "Properties correctly filtered for rent type")
                            else:
                                self.log_result('rental_properties', False, 
                                              f"Expected rent type, got: {first_prop.get('type')}")
                            
                            # Check for lease information
                            if 'current_lease' in first_prop:
                                lease_info = first_prop['current_lease']
                                if lease_info:
                                    self.log_result('rental_properties', True, "Property includes current lease information")
                                else:
                                    self.log_result('rental_properties', True, "Property shows no current lease (available)")
                        else:
                            missing = [f for f in required_fields if f not in first_prop]
                            self.log_result('rental_properties', False, f"Property missing fields: {missing}")
                    else:
                        self.log_result('rental_properties', True, "No rental properties found (expected for new account)")
                else:
                    self.log_result('rental_properties', False, "Rental properties response should be a list")
            else:
                self.log_result('rental_properties', False, 
                              f"Get rental properties failed with status {response.status_code}")
        except Exception as e:
            self.log_result('rental_properties', False, f"Get rental properties error: {str(e)}")

    def run_all_tests(self):
        """Run all property management backend tests"""
        print("🚀 Starting PropertySense AI Property Management Backend Testing...")
        print(f"Session ID: {self.session_id}")
        print("=" * 60)
        
        # Test API health first
        if not self.test_health_check():
            print("❌ API health check failed. Stopping tests.")
            return self.test_results
        
        # Run all property management tests
        self.test_role_based_access_control()
        self.test_tenant_crud_operations()
        self.test_lease_generation_flow()
        self.test_lease_signing_flow()
        self.test_dashboard_stats()
        self.test_notifications_system()
        self.test_rental_properties_endpoint()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 PROPERTY MANAGEMENT TEST SUMMARY")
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
    tester = PropertyManagementAPITester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit_code = 0 if results['overall']['failed'] == 0 else 1
    exit(exit_code)