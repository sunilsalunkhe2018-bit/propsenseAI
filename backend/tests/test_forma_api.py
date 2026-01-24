#!/usr/bin/env python3
"""
Form A Dubai - Backend API Tests
Tests broker registration, login, applications CRUD, dashboard stats
"""

import pytest
import requests
import os
from pathlib import Path
from dotenv import load_dotenv
import uuid

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent.parent
load_dotenv(ROOT_DIR / 'frontend' / '.env')

# Get backend URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    raise ValueError("REACT_APP_BACKEND_URL not set")

print(f"Testing Form A APIs at: {BASE_URL}")

# Test data
TEST_BROKER_EMAIL = f"testbroker_{uuid.uuid4().hex[:8]}@test.com"
TEST_BROKER_PASSWORD = "test123"
TEST_BROKER_NAME = "Test Broker"
TEST_BROKER_PHONE = "+971501234567"
TEST_BROKER_COMPANY = "Test Realty LLC"
TEST_BROKER_RERA = "RERA-12345"

# Existing test broker credentials from review request
EXISTING_BROKER_EMAIL = "testbroker@test.com"
EXISTING_BROKER_PASSWORD = "test123"
EXISTING_APPLICATION_ID = "595eefe0-b994-4861-aecb-f08d652e6849"


class TestFormaHealthCheck:
    """Basic API health check"""
    
    def test_api_health(self):
        """Test API is running"""
        response = requests.get(f"{BASE_URL}/api/", timeout=10)
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✅ API Health: {data.get('message')}")


class TestFormaBrokerAuth:
    """Broker authentication tests"""
    
    def test_broker_register_success(self):
        """Test broker registration with valid data"""
        payload = {
            "email": TEST_BROKER_EMAIL,
            "name": TEST_BROKER_NAME,
            "phone": TEST_BROKER_PHONE,
            "company_name": TEST_BROKER_COMPANY,
            "rera_license": TEST_BROKER_RERA,
            "password": TEST_BROKER_PASSWORD
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/broker/register",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "access_token" in data, "Missing access_token in response"
        assert "broker" in data, "Missing broker in response"
        assert data["broker"]["email"] == TEST_BROKER_EMAIL
        assert data["broker"]["name"] == TEST_BROKER_NAME
        print(f"✅ Broker registered: {data['broker']['email']}")
        
        # Store token for later tests
        pytest.broker_token = data["access_token"]
        pytest.broker_id = data["broker"]["id"]
    
    def test_broker_register_duplicate_email(self):
        """Test broker registration with duplicate email fails"""
        payload = {
            "email": TEST_BROKER_EMAIL,  # Same email as above
            "name": "Another Broker",
            "phone": "+971509999999",
            "password": "anotherpass123"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/broker/register",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        
        assert response.status_code == 400, f"Should reject duplicate email, got {response.status_code}"
        data = response.json()
        assert "already registered" in data.get("detail", "").lower()
        print("✅ Duplicate email correctly rejected")
    
    def test_broker_login_success(self):
        """Test broker login with valid credentials"""
        # Use form data as per API spec
        form_data = {
            "email": TEST_BROKER_EMAIL,
            "password": TEST_BROKER_PASSWORD
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/broker/login",
            data=form_data,  # Form data, not JSON
            timeout=15
        )
        
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        
        assert "access_token" in data
        assert "broker" in data
        assert data["broker"]["email"] == TEST_BROKER_EMAIL
        print(f"✅ Broker login successful: {data['broker']['email']}")
        
        # Update token
        pytest.broker_token = data["access_token"]
    
    def test_broker_login_invalid_credentials(self):
        """Test broker login with wrong password fails"""
        form_data = {
            "email": TEST_BROKER_EMAIL,
            "password": "wrongpassword"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/broker/login",
            data=form_data,
            timeout=15
        )
        
        assert response.status_code == 401, f"Should reject wrong password, got {response.status_code}"
        print("✅ Invalid credentials correctly rejected")
    
    def test_broker_profile_authenticated(self):
        """Test getting broker profile with valid token"""
        if not hasattr(pytest, 'broker_token'):
            pytest.skip("No broker token available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/forma/broker/profile",
            headers=headers,
            timeout=10
        )
        
        assert response.status_code == 200, f"Profile fetch failed: {response.text}"
        data = response.json()
        
        assert "email" in data
        assert "name" in data
        assert data["email"] == TEST_BROKER_EMAIL
        print(f"✅ Broker profile retrieved: {data['name']}")
    
    def test_broker_profile_unauthenticated(self):
        """Test getting broker profile without token fails"""
        response = requests.get(
            f"{BASE_URL}/api/forma/broker/profile",
            timeout=10
        )
        
        assert response.status_code == 401, f"Should require auth, got {response.status_code}"
        print("✅ Unauthenticated profile request correctly rejected")


class TestFormaApplications:
    """Form A application CRUD tests"""
    
    def test_create_application_success(self):
        """Test creating a new Form A application"""
        if not hasattr(pytest, 'broker_token'):
            pytest.skip("No broker token available")
        
        headers = {
            "Authorization": f"Bearer {pytest.broker_token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "seller_type": "owner",
            "property_details": {
                "title_deed_number": "TD-2025-12345",
                "title_deed_year": "2025",
                "property_type": "Apartment",
                "property_number": "A-101",
                "building_name": "Test Tower",
                "floor_number": "10",
                "size_sqm": 120.5,
                "is_freehold": True
            },
            "owner_details": {
                "full_name": "Test Owner",
                "email": "testowner@test.com",
                "phone": "+971501234567",
                "emirates_id": "784-1990-1234567-1"
            }
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/applications",
            json=payload,
            headers=headers,
            timeout=15
        )
        
        assert response.status_code == 200, f"Application creation failed: {response.text}"
        data = response.json()
        
        assert "application_id" in data
        assert "status" in data
        assert data["status"] == "draft"
        print(f"✅ Application created: {data['application_id']}")
        
        # Store for later tests
        pytest.application_id = data["application_id"]
    
    def test_create_application_unauthenticated(self):
        """Test creating application without auth fails"""
        payload = {
            "seller_type": "owner",
            "property_details": {
                "title_deed_number": "TD-2025-99999",
                "title_deed_year": "2025",
                "property_type": "Villa"
            },
            "owner_details": {
                "full_name": "Unauthorized Owner",
                "email": "unauth@test.com",
                "phone": "+971509999999"
            }
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/applications",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        
        assert response.status_code == 401, f"Should require auth, got {response.status_code}"
        print("✅ Unauthenticated application creation correctly rejected")
    
    def test_list_applications(self):
        """Test listing broker's applications"""
        if not hasattr(pytest, 'broker_token'):
            pytest.skip("No broker token available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/forma/applications",
            headers=headers,
            timeout=10
        )
        
        assert response.status_code == 200, f"List applications failed: {response.text}"
        data = response.json()
        
        assert "applications" in data
        assert "total" in data
        assert isinstance(data["applications"], list)
        print(f"✅ Applications listed: {data['total']} total")
    
    def test_get_application_by_id(self):
        """Test getting single application by ID"""
        if not hasattr(pytest, 'broker_token') or not hasattr(pytest, 'application_id'):
            pytest.skip("No broker token or application ID available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/forma/applications/{pytest.application_id}",
            headers=headers,
            timeout=10
        )
        
        assert response.status_code == 200, f"Get application failed: {response.text}"
        data = response.json()
        
        assert data["id"] == pytest.application_id
        assert "property_details" in data
        assert "owner_details" in data
        assert "status" in data
        print(f"✅ Application retrieved: {data['id'][:8]}...")
    
    def test_get_application_not_found(self):
        """Test getting non-existent application returns 404"""
        if not hasattr(pytest, 'broker_token'):
            pytest.skip("No broker token available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        fake_id = "00000000-0000-0000-0000-000000000000"
        
        response = requests.get(
            f"{BASE_URL}/api/forma/applications/{fake_id}",
            headers=headers,
            timeout=10
        )
        
        assert response.status_code == 404, f"Should return 404, got {response.status_code}"
        print("✅ Non-existent application correctly returns 404")
    
    def test_update_application(self):
        """Test updating application details"""
        if not hasattr(pytest, 'broker_token') or not hasattr(pytest, 'application_id'):
            pytest.skip("No broker token or application ID available")
        
        headers = {
            "Authorization": f"Bearer {pytest.broker_token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "financial_details": {
                "asking_price": 2500000,
                "currency": "AED",
                "commission_percentage": 2.0
            },
            "contract_details": {
                "contract_start_date": "2025-01-24",
                "contract_end_date": "2025-07-24",
                "is_exclusive": True
            }
        }
        
        response = requests.put(
            f"{BASE_URL}/api/forma/applications/{pytest.application_id}",
            json=payload,
            headers=headers,
            timeout=15
        )
        
        assert response.status_code == 200, f"Update failed: {response.text}"
        data = response.json()
        assert "message" in data
        print(f"✅ Application updated successfully")
        
        # Verify update persisted
        get_response = requests.get(
            f"{BASE_URL}/api/forma/applications/{pytest.application_id}",
            headers={"Authorization": f"Bearer {pytest.broker_token}"},
            timeout=10
        )
        
        assert get_response.status_code == 200
        updated_data = get_response.json()
        assert updated_data.get("financial_details", {}).get("asking_price") == 2500000
        print("✅ Update verified via GET")


class TestFormaDashboard:
    """Dashboard stats tests"""
    
    def test_dashboard_stats_authenticated(self):
        """Test getting dashboard stats with valid token"""
        if not hasattr(pytest, 'broker_token'):
            pytest.skip("No broker token available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/forma/dashboard/stats",
            headers=headers,
            timeout=10
        )
        
        assert response.status_code == 200, f"Dashboard stats failed: {response.text}"
        data = response.json()
        
        # Verify stats structure
        expected_keys = ["total_applications", "draft", "active", "expired"]
        for key in expected_keys:
            assert key in data, f"Missing key: {key}"
        
        print(f"✅ Dashboard stats: {data['total_applications']} total applications")
    
    def test_dashboard_stats_unauthenticated(self):
        """Test dashboard stats without auth fails"""
        response = requests.get(
            f"{BASE_URL}/api/forma/dashboard/stats",
            timeout=10
        )
        
        assert response.status_code == 401, f"Should require auth, got {response.status_code}"
        print("✅ Unauthenticated dashboard request correctly rejected")


class TestFormaNOCWorkflow:
    """NOC generation and signing workflow tests"""
    
    def test_generate_noc(self):
        """Test generating NOC document"""
        if not hasattr(pytest, 'broker_token') or not hasattr(pytest, 'application_id'):
            pytest.skip("No broker token or application ID available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        
        response = requests.post(
            f"{BASE_URL}/api/forma/applications/{pytest.application_id}/generate-noc",
            headers=headers,
            timeout=15
        )
        
        assert response.status_code == 200, f"NOC generation failed: {response.text}"
        data = response.json()
        
        assert "noc_id" in data
        assert "owner_signing_link" in data
        print(f"✅ NOC generated: {data['noc_id'][:8]}...")


class TestFormaOwnerPortal:
    """Owner portal tests"""
    
    def test_owner_register(self):
        """Test owner registration"""
        owner_email = f"testowner_{uuid.uuid4().hex[:8]}@test.com"
        
        payload = {
            "email": owner_email,
            "name": "Test Owner",
            "phone": "+971509876543",
            "password": "owner123"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/owner/register",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        
        assert response.status_code == 200, f"Owner registration failed: {response.text}"
        data = response.json()
        
        assert "access_token" in data
        print(f"✅ Owner registered: {owner_email}")
        
        pytest.owner_token = data["access_token"]
    
    def test_owner_login(self):
        """Test owner login with existing credentials"""
        # First register an owner
        owner_email = f"loginowner_{uuid.uuid4().hex[:8]}@test.com"
        
        # Register
        register_payload = {
            "email": owner_email,
            "name": "Login Test Owner",
            "phone": "+971501111111",
            "password": "logintest123"
        }
        
        requests.post(
            f"{BASE_URL}/api/forma/owner/register",
            json=register_payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        
        # Now login
        form_data = {
            "email": owner_email,
            "password": "logintest123"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/owner/login",
            data=form_data,
            timeout=15
        )
        
        assert response.status_code == 200, f"Owner login failed: {response.text}"
        data = response.json()
        
        assert "access_token" in data
        assert "owner" in data
        print(f"✅ Owner login successful: {data['owner']['email']}")


class TestFormaExistingData:
    """Tests using existing test data from review request"""
    
    def test_existing_broker_login(self):
        """Test login with existing test broker credentials"""
        form_data = {
            "email": EXISTING_BROKER_EMAIL,
            "password": EXISTING_BROKER_PASSWORD
        }
        
        response = requests.post(
            f"{BASE_URL}/api/forma/broker/login",
            data=form_data,
            timeout=15
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "access_token" in data
            pytest.existing_broker_token = data["access_token"]
            print(f"✅ Existing broker login successful: {EXISTING_BROKER_EMAIL}")
        elif response.status_code == 401:
            print(f"⚠️ Existing broker not found or wrong password - may need to be created")
            pytest.skip("Existing broker credentials invalid")
        else:
            pytest.fail(f"Unexpected status: {response.status_code} - {response.text}")
    
    def test_existing_application_access(self):
        """Test accessing existing application"""
        if not hasattr(pytest, 'existing_broker_token'):
            pytest.skip("No existing broker token available")
        
        headers = {"Authorization": f"Bearer {pytest.existing_broker_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/forma/applications/{EXISTING_APPLICATION_ID}",
            headers=headers,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            assert data["id"] == EXISTING_APPLICATION_ID
            print(f"✅ Existing application retrieved: {EXISTING_APPLICATION_ID[:8]}...")
        elif response.status_code == 404:
            print(f"⚠️ Existing application not found - may have been deleted")
        else:
            print(f"⚠️ Unexpected status: {response.status_code}")


class TestFormaCleanup:
    """Cleanup test data"""
    
    def test_delete_draft_application(self):
        """Test deleting draft application"""
        if not hasattr(pytest, 'broker_token') or not hasattr(pytest, 'application_id'):
            pytest.skip("No broker token or application ID available")
        
        headers = {"Authorization": f"Bearer {pytest.broker_token}"}
        
        # First check if application is still in draft status
        get_response = requests.get(
            f"{BASE_URL}/api/forma/applications/{pytest.application_id}",
            headers=headers,
            timeout=10
        )
        
        if get_response.status_code == 200:
            app_data = get_response.json()
            if app_data.get("status") != "draft":
                print(f"⚠️ Application not in draft status, skipping delete")
                pytest.skip("Application not in draft status")
        
        response = requests.delete(
            f"{BASE_URL}/api/forma/applications/{pytest.application_id}",
            headers=headers,
            timeout=10
        )
        
        # May fail if NOC was generated (status changed)
        if response.status_code == 200:
            print(f"✅ Draft application deleted")
        elif response.status_code == 400:
            print(f"⚠️ Application not in draft status, cannot delete")
        else:
            print(f"⚠️ Delete returned: {response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
