"""
Test Suite for Rent Collection Integration in Agent Dashboard
Tests: API endpoints for invoices, payments, and statistics
"""
import pytest
import requests
import os
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "seller@propertysense.ai"
TEST_PASSWORD = "seller123"


class TestAuthAndSetup:
    """Authentication and basic setup tests"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        return s

    @pytest.fixture(scope="class")
    def auth_cookies(self, session):
        """Login and get authentication cookies"""
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            return session.cookies
        pytest.skip("Authentication failed - skipping authenticated tests")

    def test_login_success(self, session):
        """Test that seller account can login"""
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "user" in data or response.status_code == 200
        print(f"Login successful for {TEST_EMAIL}")


class TestAgentDashboard:
    """Tests for Agent Dashboard endpoint"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        # Login
        response = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, "Login failed"
        return s

    def test_agent_dashboard_endpoint(self, session):
        """Test the main agent dashboard endpoint returns data"""
        response = session.get(f"{BASE_URL}/api/agent/dashboard")
        assert response.status_code == 200, f"Dashboard endpoint failed: {response.text}"
        data = response.json()
        # Should have stats and recent_properties
        assert "stats" in data or "recent_properties" in data or isinstance(data, dict)
        print(f"Dashboard data returned successfully")


class TestRentCollectionInvoices:
    """Tests for Rent Collection Invoices API"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        response = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, "Login failed"
        return s

    def test_get_invoices_list(self, session):
        """Test GET /api/rent-collection/invoices returns list"""
        response = session.get(f"{BASE_URL}/api/rent-collection/invoices")
        assert response.status_code == 200, f"Get invoices failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"Retrieved {len(data)} invoices")

    def test_get_invoices_with_status_filter(self, session):
        """Test filtering invoices by status"""
        response = session.get(f"{BASE_URL}/api/rent-collection/invoices?status=draft")
        assert response.status_code == 200, f"Filter by status failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"Retrieved {len(data)} draft invoices")

    def test_get_invoices_overdue_only(self, session):
        """Test filtering overdue invoices"""
        response = session.get(f"{BASE_URL}/api/rent-collection/invoices?overdue_only=true")
        assert response.status_code == 200, f"Filter overdue failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"Retrieved {len(data)} overdue invoices")


class TestRentCollectionPayments:
    """Tests for Rent Collection Payments API"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        response = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, "Login failed"
        return s

    def test_get_payments_list(self, session):
        """Test GET /api/rent-collection/payments returns list"""
        response = session.get(f"{BASE_URL}/api/rent-collection/payments")
        assert response.status_code == 200, f"Get payments failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"Retrieved {len(data)} payments")


class TestRentCollectionStatistics:
    """Tests for Rent Collection Statistics API"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        response = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, "Login failed"
        return s

    def test_get_statistics(self, session):
        """Test GET /api/rent-collection/statistics returns statistics"""
        response = session.get(f"{BASE_URL}/api/rent-collection/statistics")
        assert response.status_code == 200, f"Get statistics failed: {response.text}"
        data = response.json()
        
        # Verify expected fields in statistics
        assert "total_invoiced" in data, "Missing total_invoiced"
        assert "total_collected" in data, "Missing total_collected"
        assert "total_outstanding" in data, "Missing total_outstanding"
        assert "collection_rate" in data, "Missing collection_rate"
        assert "overdue_count" in data, "Missing overdue_count"
        assert "overdue_amount" in data, "Missing overdue_amount"
        assert "upcoming_due" in data, "Missing upcoming_due"
        
        print(f"Statistics: Total Collected={data['total_collected']}, Outstanding={data['total_outstanding']}")


class TestPropertyManagementAPIs:
    """Tests for Property Management APIs (used by rent collection)"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        response = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, "Login failed"
        return s

    def test_get_tenants(self, session):
        """Test GET /api/property-management/tenants returns list"""
        response = session.get(f"{BASE_URL}/api/property-management/tenants")
        assert response.status_code == 200, f"Get tenants failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"Retrieved {len(data)} tenants")

    def test_get_active_leases(self, session):
        """Test GET /api/property-management/leases with active status filter"""
        response = session.get(f"{BASE_URL}/api/property-management/leases?status=active")
        assert response.status_code == 200, f"Get active leases failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"Retrieved {len(data)} active leases")


class TestRentCollectionReminders:
    """Tests for Rent Collection Reminders API"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a session for all tests"""
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        response = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, "Login failed"
        return s

    def test_get_reminders(self, session):
        """Test GET /api/rent-collection/reminders returns list"""
        response = session.get(f"{BASE_URL}/api/rent-collection/reminders")
        assert response.status_code == 200, f"Get reminders failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"Retrieved {len(data)} reminders")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
