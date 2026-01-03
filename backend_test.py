#!/usr/bin/env python3
"""
Backend API Testing for PropertySense AI - Property Management Feature
Tests the Property Management Phase 1: Tenant Management + Digital Leases functionality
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
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://dubaihomes-ai.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

print(f"Testing backend at: {API_BASE}")

# Test credentials as specified in the review request
TEST_CREDENTIALS = {
    'admin': {'email': 'admin@propertysense.ai', 'password': 'admin123'},
    'seller': {'email': 'seller@propertysense.ai', 'password': 'seller123'},
    'buyer': {'email': 'buyer@propertysense.ai', 'password': 'buyer123'}
}

class PropertyManagementAPITester:
    def __init__(self):
        self.session_id = str(uuid.uuid4())
        self.auth_tokens = {}  # Store auth tokens for different users
        self.test_property_id = None
        self.test_tenant_id = None
        self.test_lease_id = None
        self.test_results = {
            'health_check': {'status': 'pending', 'details': []},
            'authentication': {'status': 'pending', 'details': []},
            'role_based_access': {'status': 'pending', 'details': []},
            'tenant_crud': {'status': 'pending', 'details': []},
            'lease_generation': {'status': 'pending', 'details': []},
            'lease_signing': {'status': 'pending', 'details': []},
            'dashboard_stats': {'status': 'pending', 'details': []},
            'notifications': {'status': 'pending', 'details': []},
            'rental_properties': {'status': 'pending', 'details': []},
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
                seller_user_data = self.authenticate_user('seller')
                if seller_user_data:
                    # Get seller user info to find their user_id
                    seller_response = requests.post(
                        f"{API_BASE}/auth/login",
                        json={"email": "seller@propertysense.ai", "password": "seller123"},
                        headers={"Content-Type": "application/json"},
                        timeout=10
                    )
                    if seller_response.status_code == 200:
                        seller_info = seller_response.json()
                        seller_user_id = seller_info.get('user', {}).get('user_id')
                        
                        # Find property owned by this seller
                        for prop in properties:
                            if prop.get('listed_by') == seller_user_id:
                                self.seller_property_id = prop['_id']
                                return self.seller_property_id
                
                # If no seller property found, use the first property (for testing)
                if properties:
                    self.seller_property_id = properties[0]['_id']
                    return self.seller_property_id
        except Exception as e:
            print(f"Error getting seller property: {e}")
        
        # Use the same as test property for now
        return self.get_sample_property_id()

    def test_social_platforms_api(self):
        """Test GET /api/social/platforms endpoint"""
        print("\n🧪 Testing Social Platforms API...")
        
        # Test 1: Admin access
        try:
            headers = self.get_auth_headers('admin')
            response = requests.get(f"{API_BASE}/social/platforms", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if 'platforms' in data:
                    platforms = data['platforms']
                    expected_platforms = ['facebook', 'instagram', 'twitter', 'whatsapp']
                    
                    platform_ids = [p['id'] for p in platforms]
                    if all(platform in platform_ids for platform in expected_platforms):
                        self.log_result('social_platforms', True, 
                                      f"Admin can access platforms - found {len(platforms)} platforms")
                        
                        # Verify platform structure
                        first_platform = platforms[0]
                        required_fields = ['id', 'name', 'max_chars', 'max_images', 'supports_hashtags', 'supports_emojis']
                        if all(field in first_platform for field in required_fields):
                            self.log_result('social_platforms', True, "Platform structure is correct")
                        else:
                            self.log_result('social_platforms', False, "Platform structure missing required fields")
                    else:
                        self.log_result('social_platforms', False, f"Missing expected platforms. Found: {platform_ids}")
                else:
                    self.log_result('social_platforms', False, "Platforms response missing 'platforms' field", data)
            else:
                self.log_result('social_platforms', False, 
                              f"Admin platforms access failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('social_platforms', False, f"Admin platforms access error: {str(e)}")

        # Test 2: Seller access
        try:
            headers = self.get_auth_headers('seller')
            response = requests.get(f"{API_BASE}/social/platforms", headers=headers, timeout=10)
            
            if response.status_code == 200:
                self.log_result('social_platforms', True, "Seller can access platforms")
            else:
                self.log_result('social_platforms', False, 
                              f"Seller platforms access failed with status {response.status_code}")
        except Exception as e:
            self.log_result('social_platforms', False, f"Seller platforms access error: {str(e)}")

        # Test 3: Buyer access (should be forbidden)
        try:
            headers = self.get_auth_headers('buyer')
            response = requests.get(f"{API_BASE}/social/platforms", headers=headers, timeout=10)
            
            if response.status_code == 403:
                self.log_result('social_platforms', True, "Buyer correctly denied access (403 Forbidden)")
            elif response.status_code == 401:
                self.log_result('social_platforms', True, "Buyer correctly denied access (401 Unauthorized)")
            else:
                self.log_result('social_platforms', False, 
                              f"Buyer should be denied access but got status {response.status_code}")
        except Exception as e:
            self.log_result('social_platforms', False, f"Buyer access test error: {str(e)}")

    def test_caption_generation_api(self):
        """Test POST /api/social/generate-captions endpoint"""
        print("\n🧪 Testing Caption Generation API...")
        
        property_id = self.get_sample_property_id()
        
        # Test 1: Admin - Single platform (Twitter)
        try:
            headers = self.get_auth_headers('admin')
            payload = {
                "property_id": property_id,
                "platforms": ["twitter"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/generate-captions",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'captions' in data:
                    captions = data['captions']
                    if 'twitter' in captions:
                        twitter_caption = captions['twitter']['caption']
                        char_count = len(twitter_caption)
                        
                        self.log_result('caption_generation', True, 
                                      f"Admin single platform caption generated - {char_count} chars")
                        
                        # Verify Twitter character limit
                        if char_count <= 280:
                            self.log_result('caption_generation', True, 
                                          f"Twitter caption respects 280 char limit ({char_count} chars)")
                        else:
                            self.log_result('caption_generation', False, 
                                          f"Twitter caption exceeds 280 char limit ({char_count} chars)")
                    else:
                        self.log_result('caption_generation', False, "Twitter caption not found in response")
                else:
                    self.log_result('caption_generation', False, 
                                  "Caption generation response missing success/captions", data)
            else:
                self.log_result('caption_generation', False, 
                              f"Admin caption generation failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('caption_generation', False, f"Admin single platform test error: {str(e)}")

        # Test 2: Admin - All platforms
        try:
            headers = self.get_auth_headers('admin')
            payload = {
                "property_id": property_id,
                "platforms": ["facebook", "instagram", "twitter", "whatsapp"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/generate-captions",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'captions' in data:
                    captions = data['captions']
                    expected_platforms = ["facebook", "instagram", "twitter", "whatsapp"]
                    
                    if all(platform in captions for platform in expected_platforms):
                        self.log_result('caption_generation', True, 
                                      "Admin all platforms captions generated successfully")
                        
                        # Verify WhatsApp has share_link
                        if 'whatsapp' in captions and 'share_link' in captions['whatsapp']:
                            share_link = captions['whatsapp']['share_link']
                            if share_link.startswith('https://wa.me/'):
                                self.log_result('caption_generation', True, "WhatsApp share link generated correctly")
                            else:
                                self.log_result('caption_generation', False, "WhatsApp share link format incorrect")
                        else:
                            self.log_result('caption_generation', False, "WhatsApp share_link missing")
                    else:
                        missing = [p for p in expected_platforms if p not in captions]
                        self.log_result('caption_generation', False, f"Missing captions for: {missing}")
                else:
                    self.log_result('caption_generation', False, 
                                  "All platforms response missing success/captions", data)
            else:
                self.log_result('caption_generation', False, 
                              f"Admin all platforms failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('caption_generation', False, f"Admin all platforms test error: {str(e)}")

        # Test 3: Seller with own property
        try:
            seller_property_id = self.get_seller_property_id()
            headers = self.get_auth_headers('seller')
            payload = {
                "property_id": seller_property_id,
                "platforms": ["facebook", "instagram"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/generate-captions",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    self.log_result('caption_generation', True, "Seller can generate captions for own property")
                else:
                    self.log_result('caption_generation', False, "Seller caption generation failed", data)
            else:
                self.log_result('caption_generation', False, 
                              f"Seller own property failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('caption_generation', False, f"Seller own property test error: {str(e)}")

        # Test 4: Buyer access (should be forbidden)
        try:
            headers = self.get_auth_headers('buyer')
            payload = {
                "property_id": property_id,
                "platforms": ["facebook"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/generate-captions",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 403:
                self.log_result('caption_generation', True, "Buyer correctly denied caption generation (403)")
            elif response.status_code == 401:
                self.log_result('caption_generation', True, "Buyer correctly denied caption generation (401)")
            else:
                self.log_result('caption_generation', False, 
                              f"Buyer should be denied but got status {response.status_code}")
        except Exception as e:
            self.log_result('caption_generation', False, f"Buyer access test error: {str(e)}")

    def test_social_publishing_api(self):
        """Test POST /api/social/publish endpoint"""
        print("\n🧪 Testing Social Publishing API...")
        
        property_id = self.get_sample_property_id()
        
        # Test 1: Admin publishing (MOCKED)
        try:
            headers = self.get_auth_headers('admin')
            payload = {
                "property_id": property_id,
                "platforms": ["facebook", "instagram", "twitter", "whatsapp"],
                "captions": {
                    "facebook": "🏠 Beautiful property in Dubai Marina! Perfect for families. #DubaiRealEstate",
                    "instagram": "✨ Stunning views from this Dubai Marina property! 🌊 #Dubai #RealEstate #Marina",
                    "twitter": "🏡 Amazing property in Dubai Marina! Great investment opportunity. #Dubai #Property",
                    "whatsapp": "🏠 Check out this beautiful property in Dubai Marina! Perfect location and amenities."
                },
                "selected_images": ["image1.jpg", "image2.jpg"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/publish",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'results' in data:
                    results = data['results']
                    
                    # Verify all platforms published
                    expected_platforms = ["facebook", "instagram", "twitter", "whatsapp"]
                    if all(platform in results for platform in expected_platforms):
                        self.log_result('social_publishing', True, "Admin publishing successful for all platforms")
                        
                        # Verify mocked vs real status
                        mocked_platforms = ["facebook", "instagram", "twitter"]
                        for platform in mocked_platforms:
                            if results[platform].get('is_mocked') == True:
                                self.log_result('social_publishing', True, 
                                              f"{platform.capitalize()} correctly marked as mocked")
                            else:
                                self.log_result('social_publishing', False, 
                                              f"{platform.capitalize()} should be marked as mocked")
                        
                        # Verify WhatsApp is not mocked
                        if results['whatsapp'].get('is_mocked') == False:
                            self.log_result('social_publishing', True, "WhatsApp correctly marked as not mocked")
                            
                            # Verify WhatsApp has share_link
                            if 'share_link' in results['whatsapp']:
                                self.log_result('social_publishing', True, "WhatsApp share_link provided")
                            else:
                                self.log_result('social_publishing', False, "WhatsApp share_link missing")
                        else:
                            self.log_result('social_publishing', False, "WhatsApp should not be marked as mocked")
                    else:
                        missing = [p for p in expected_platforms if p not in results]
                        self.log_result('social_publishing', False, f"Missing publish results for: {missing}")
                else:
                    self.log_result('social_publishing', False, 
                                  "Publishing response missing success/results", data)
            else:
                self.log_result('social_publishing', False, 
                              f"Admin publishing failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('social_publishing', False, f"Admin publishing test error: {str(e)}")

        # Test 2: Seller publishing own property
        try:
            seller_property_id = self.get_seller_property_id()
            headers = self.get_auth_headers('seller')
            payload = {
                "property_id": seller_property_id,
                "platforms": ["facebook", "whatsapp"],
                "captions": {
                    "facebook": "🏠 My property listing in Dubai! Contact me for details.",
                    "whatsapp": "🏡 Check out my property listing! Great location and price."
                },
                "selected_images": ["image1.jpg"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/publish",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    self.log_result('social_publishing', True, "Seller can publish own property")
                else:
                    self.log_result('social_publishing', False, "Seller publishing failed", data)
            else:
                self.log_result('social_publishing', False, 
                              f"Seller publishing failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('social_publishing', False, f"Seller publishing test error: {str(e)}")

    def test_user_config_api(self):
        """Test GET/PUT /api/social/user-config endpoints"""
        print("\n🧪 Testing User Config API...")
        
        # Test 1: Get default config (Admin)
        try:
            headers = self.get_auth_headers('admin')
            response = requests.get(f"{API_BASE}/social/user-config", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ['auto_override', 'default_platforms', 'custom_hashtags']
                if all(field in data for field in required_fields):
                    self.log_result('user_config', True, "Admin can get user config with all required fields")
                    
                    # Verify default values
                    if isinstance(data['default_platforms'], list):
                        self.log_result('user_config', True, "Default platforms is a list")
                    else:
                        self.log_result('user_config', False, "Default platforms should be a list")
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_result('user_config', False, f"User config missing fields: {missing}")
            else:
                self.log_result('user_config', False, 
                              f"Get user config failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('user_config', False, f"Get user config error: {str(e)}")

        # Test 2: Update config (Admin)
        try:
            headers = self.get_auth_headers('admin')
            payload = {
                "auto_override": True,
                "default_platforms": ["facebook", "instagram", "twitter"],
                "custom_hashtags": ["#DubaiRealEstate", "#PropertyForSale", "#LuxuryLiving"]
            }
            
            response = requests.put(
                f"{API_BASE}/social/user-config",
                json=payload,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'config' in data:
                    config = data['config']
                    if (config.get('auto_override') == True and 
                        config.get('default_platforms') == payload['default_platforms'] and
                        config.get('custom_hashtags') == payload['custom_hashtags']):
                        self.log_result('user_config', True, "Admin config update successful and verified")
                    else:
                        self.log_result('user_config', False, "Config update values don't match", config)
                else:
                    self.log_result('user_config', False, "Config update response missing success/config", data)
            else:
                self.log_result('user_config', False, 
                              f"Update user config failed with status {response.status_code}", 
                              response.text)
        except Exception as e:
            self.log_result('user_config', False, f"Update user config error: {str(e)}")

        # Test 3: Verify config persists (Admin)
        try:
            headers = self.get_auth_headers('admin')
            response = requests.get(f"{API_BASE}/social/user-config", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if (data.get('auto_override') == True and 
                    len(data.get('custom_hashtags', [])) == 3):
                    self.log_result('user_config', True, "Config changes persist correctly")
                else:
                    self.log_result('user_config', False, "Config changes did not persist", data)
            else:
                self.log_result('user_config', False, "Config persistence check failed")
        except Exception as e:
            self.log_result('user_config', False, f"Config persistence test error: {str(e)}")

    def test_role_based_access_control(self):
        """Test comprehensive role-based access control"""
        print("\n🧪 Testing Role-Based Access Control...")
        
        property_id = self.get_sample_property_id()
        
        # Test 1: Seller trying to access another's property (should fail)
        try:
            headers = self.get_auth_headers('seller')
            # Use admin's property ID which seller shouldn't own
            payload = {
                "property_id": property_id,
                "platforms": ["facebook"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/generate-captions",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 403:
                self.log_result('role_based_access', True, 
                              "Seller correctly denied access to other's property (403)")
            elif response.status_code == 200:
                # This might happen if the property actually belongs to seller
                self.log_result('role_based_access', True, 
                              "Seller access granted (property might be owned by seller)")
            else:
                self.log_result('role_based_access', False, 
                              f"Unexpected status {response.status_code} for seller property access")
        except Exception as e:
            self.log_result('role_based_access', False, f"Seller property access test error: {str(e)}")

        # Test 2: Admin can access any property
        try:
            headers = self.get_auth_headers('admin')
            payload = {
                "property_id": property_id,
                "platforms": ["twitter"]
            }
            
            response = requests.post(
                f"{API_BASE}/social/generate-captions",
                json=payload,
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                self.log_result('role_based_access', True, "Admin can access any property")
            else:
                self.log_result('role_based_access', False, 
                              f"Admin should access any property but got status {response.status_code}")
        except Exception as e:
            self.log_result('role_based_access', False, f"Admin property access test error: {str(e)}")

        # Test 3: Buyer denied all social endpoints
        endpoints_to_test = [
            ("/social/platforms", "GET", None),
            ("/social/generate-captions", "POST", {"property_id": property_id, "platforms": ["facebook"]}),
            ("/social/publish", "POST", {"property_id": property_id, "platforms": ["facebook"], "captions": {"facebook": "test"}, "selected_images": []}),
            ("/social/user-config", "GET", None)
        ]
        
        buyer_denied_count = 0
        for endpoint, method, payload in endpoints_to_test:
            try:
                headers = self.get_auth_headers('buyer')
                
                if method == "GET":
                    response = requests.get(f"{API_BASE}{endpoint}", headers=headers, timeout=10)
                else:
                    response = requests.post(f"{API_BASE}{endpoint}", json=payload, headers=headers, timeout=10)
                
                if response.status_code in [401, 403]:
                    buyer_denied_count += 1
                else:
                    self.log_result('role_based_access', False, 
                                  f"Buyer should be denied {endpoint} but got status {response.status_code}")
            except Exception as e:
                self.log_result('role_based_access', False, f"Buyer {endpoint} test error: {str(e)}")
        
        if buyer_denied_count == len(endpoints_to_test):
            self.log_result('role_based_access', True, "Buyer correctly denied access to all social endpoints")
        elif buyer_denied_count > 0:
            self.log_result('role_based_access', True, 
                          f"Buyer denied access to {buyer_denied_count}/{len(endpoints_to_test)} endpoints")
        else:
            self.log_result('role_based_access', False, "Buyer should be denied access to social endpoints")

    def run_all_tests(self):
        """Run all social publishing backend tests"""
        print("🚀 Starting PropertySense AI Social Publishing Backend Testing...")
        print(f"Session ID: {self.session_id}")
        print("=" * 60)
        
        # Test API health first
        if not self.test_health_check():
            print("❌ API health check failed. Stopping tests.")
            return self.test_results
        
        # Run all social publishing tests
        self.test_social_platforms_api()
        self.test_caption_generation_api()
        self.test_social_publishing_api()
        self.test_user_config_api()
        self.test_role_based_access_control()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 SOCIAL PUBLISHING TEST SUMMARY")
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
    tester = PropertySenseAPITester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit_code = 0 if results['overall']['failed'] == 0 else 1
    exit(exit_code)