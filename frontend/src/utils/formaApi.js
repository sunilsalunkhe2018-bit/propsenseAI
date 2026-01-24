/**
 * Form A Dubai - API Utilities
 * Centralized API calls for Form A functionality
 */

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Helper to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

// ============== Broker Authentication ==============

export const brokerRegister = async (data) => {
  const response = await fetch(`${API_URL}/api/forma/broker/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Registration failed');
  return result;
};

export const brokerLogin = async (email, password) => {
  const formData = new FormData();
  formData.append('email', email);
  formData.append('password', password);
  
  const response = await fetch(`${API_URL}/api/forma/broker/login`, {
    method: 'POST',
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Login failed');
  return result;
};

export const getBrokerProfile = async () => {
  const response = await fetch(`${API_URL}/api/forma/broker/profile`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to get profile');
  return result;
};

// ============== Form A Applications ==============

export const createApplication = async (data) => {
  const response = await fetch(`${API_URL}/api/forma/applications`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  
  // Clone response before reading to avoid "body stream already read" error
  const responseClone = response.clone();
  
  try {
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Failed to create application');
    return result;
  } catch (parseError) {
    // If JSON parsing fails, try to get text
    const text = await responseClone.text();
    throw new Error(`Request failed: ${text || response.statusText}`);
  }
};

export const listApplications = async (status = null, limit = 50, skip = 0) => {
  let url = `${API_URL}/api/forma/applications?limit=${limit}&skip=${skip}`;
  if (status) url += `&status=${status}`;
  
  const response = await fetch(url, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to list applications');
  return result;
};

export const getApplication = async (formaId) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to get application');
  return result;
};

export const updateApplication = async (formaId, data) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to update application');
  return result;
};

export const deleteApplication = async (formaId) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to delete application');
  return result;
};

// ============== Document Management ==============

export const uploadDocument = async (formaId, documentType, file) => {
  const formData = new FormData();
  formData.append('document_type', documentType);
  formData.append('file', file);
  
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/documents`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to upload document');
  return result;
};

export const deleteDocument = async (formaId, docId) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/documents/${docId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to delete document');
  return result;
};

// ============== NOC Management ==============

export const generateNOC = async (formaId) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/generate-noc`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to generate NOC');
  return result;
};

export const signNOC = async (formaId, signatureData, signerType) => {
  const formData = new FormData();
  formData.append('signature_data', signatureData);
  formData.append('signer_type', signerType);
  
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/sign-noc`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to sign NOC');
  return result;
};

// ============== DLD Workflow ==============

export const markSubmittedToDLD = async (formaId, contractNumber) => {
  const formData = new FormData();
  formData.append('dld_contract_number', contractNumber);
  
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/mark-submitted`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to mark as submitted');
  return result;
};

export const markOwnerApproved = async (formaId) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/mark-owner-approved`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to mark as approved');
  return result;
};

export const sendOwnerNotification = async (formaId, notificationType) => {
  const formData = new FormData();
  formData.append('notification_type', notificationType);
  
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/send-owner-notification`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to send notification');
  return result;
};

// ============== Dashboard & Stats ==============

export const getDashboardStats = async () => {
  const response = await fetch(`${API_URL}/api/forma/dashboard/stats`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to get stats');
  return result;
};

export const getDLDCopyData = async (formaId) => {
  const response = await fetch(`${API_URL}/api/forma/applications/${formaId}/dld-data`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to get DLD data');
  return result;
};

// ============== Owner Portal ==============

export const ownerRegister = async (data) => {
  const response = await fetch(`${API_URL}/api/forma/owner/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Registration failed');
  return result;
};

export const ownerLogin = async (email, password) => {
  const formData = new FormData();
  formData.append('email', email);
  formData.append('password', password);
  
  const response = await fetch(`${API_URL}/api/forma/owner/login`, {
    method: 'POST',
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Login failed');
  return result;
};

export const getOwnerDashboard = async () => {
  const response = await fetch(`${API_URL}/api/forma/owner/dashboard`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to get dashboard');
  return result;
};

export const ownerApproveReject = async (formaId, action, reason = null) => {
  const response = await fetch(`${API_URL}/api/forma/owner/approve/${formaId}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ forma_id: formaId, action, reason }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Action failed');
  return result;
};

// ============== Owner API Keys ==============

export const createAPIKey = async (name) => {
  const formData = new FormData();
  formData.append('name', name);
  
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  const response = await fetch(`${API_URL}/api/forma/owner/api-keys`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to create API key');
  return result;
};

export const listAPIKeys = async () => {
  const response = await fetch(`${API_URL}/api/forma/owner/api-keys`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to list API keys');
  return result;
};

export const revokeAPIKey = async (keyId) => {
  const response = await fetch(`${API_URL}/api/forma/owner/api-keys/${keyId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to revoke API key');
  return result;
};

// ============== Payments ==============

export const createPayment = async (formaId, amount) => {
  const formData = new FormData();
  formData.append('forma_id', formaId);
  formData.append('amount', amount);
  
  const token = localStorage.getItem('forma_token') || localStorage.getItem('token');
  const response = await fetch(`${API_URL}/api/forma/payments/create`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to create payment');
  return result;
};

export const listPayments = async () => {
  const response = await fetch(`${API_URL}/api/forma/payments`, {
    headers: getAuthHeaders(),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || 'Failed to list payments');
  return result;
};

// ============== Utility ==============

export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy:', err);
    return false;
  }
};

export const formatPrice = (price, currency = 'AED') => {
  if (!price) return 'N/A';
  return `${currency} ${price.toLocaleString()}`;
};

export const getStatusColor = (status) => {
  const colors = {
    draft: 'bg-gray-100 text-gray-800',
    documents_pending: 'bg-yellow-100 text-yellow-800',
    noc_pending: 'bg-orange-100 text-orange-800',
    ready_for_submission: 'bg-blue-100 text-blue-800',
    submitted_to_dld: 'bg-purple-100 text-purple-800',
    awaiting_owner_approval: 'bg-yellow-100 text-yellow-800',
    owner_approved: 'bg-green-100 text-green-800',
    active: 'bg-green-100 text-green-800',
    expired: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

export const getStatusLabel = (status) => {
  const labels = {
    draft: 'Draft',
    documents_pending: 'Documents Pending',
    noc_pending: 'NOC Pending',
    ready_for_submission: 'Ready for Submission',
    submitted_to_dld: 'Submitted to DLD',
    awaiting_owner_approval: 'Awaiting Owner Approval',
    owner_approved: 'Owner Approved',
    active: 'Active',
    expired: 'Expired',
    cancelled: 'Cancelled',
  };
  return labels[status] || status;
};
