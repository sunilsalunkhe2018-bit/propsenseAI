import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, FileText, CheckCircle, XCircle, Clock, 
  LogOut, Key, Plus, Trash2, Copy, Eye, Building,
  Calendar, DollarSign, AlertTriangle
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import SignatureCanvas from 'react-signature-canvas';
import { 
  getOwnerDashboard, ownerApproveReject, createAPIKey, 
  listAPIKeys, revokeAPIKey, signNOC, copyToClipboard,
  getStatusColor, getStatusLabel, formatPrice
} from '../../utils/formaApi';
import { toast } from 'sonner';

export default function FormaOwnerDashboard() {
  const navigate = useNavigate();
  const sigCanvas = useRef(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [apiKeys, setApiKeys] = useState([]);
  const [showAPISection, setShowAPISection] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  
  // Modal states
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showSignModal, setShowSignModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('forma_token');
    if (!token) {
      navigate('/forma/owner/login');
      return;
    }
    loadDashboard();
  }, [navigate]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await getOwnerDashboard();
      setDashboardData(data);
    } catch (error) {
      toast.error('Failed to load dashboard');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadAPIKeys = async () => {
    try {
      const data = await listAPIKeys();
      setApiKeys(data.api_keys || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('forma_token');
    localStorage.removeItem('forma_owner');
    navigate('/forma');
  };

  const handleApprove = async (formaId) => {
    try {
      await ownerApproveReject(formaId, 'approve');
      toast.success('Authorization approved');
      loadDashboard();
    } catch (error) {
      toast.error(error.message || 'Failed to approve');
    }
  };

  const handleReject = async () => {
    if (!selectedApplication) return;
    
    try {
      await ownerApproveReject(selectedApplication.id, 'reject', rejectReason);
      toast.success('Authorization rejected');
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedApplication(null);
      loadDashboard();
    } catch (error) {
      toast.error(error.message || 'Failed to reject');
    }
  };

  const handleSignNOC = async () => {
    if (!selectedApplication || sigCanvas.current?.isEmpty()) {
      toast.error('Please provide your signature');
      return;
    }

    try {
      const signatureData = sigCanvas.current.toDataURL();
      await signNOC(selectedApplication.id, signatureData, 'owner');
      toast.success('NOC signed successfully');
      setShowSignModal(false);
      setSelectedApplication(null);
      loadDashboard();
    } catch (error) {
      toast.error(error.message || 'Failed to sign NOC');
    }
  };

  const handleCreateAPIKey = async () => {
    if (!newKeyName.trim()) {
      toast.error('Please enter a key name');
      return;
    }

    try {
      const result = await createAPIKey(newKeyName);
      toast.success('API key created');
      await copyToClipboard(result.api_key);
      toast.info('API key copied to clipboard');
      setNewKeyName('');
      loadAPIKeys();
    } catch (error) {
      toast.error(error.message || 'Failed to create API key');
    }
  };

  const handleRevokeAPIKey = async (keyId) => {
    if (!window.confirm('Are you sure you want to revoke this API key?')) return;
    
    try {
      await revokeAPIKey(keyId);
      toast.success('API key revoked');
      loadAPIKeys();
    } catch (error) {
      toast.error(error.message || 'Failed to revoke API key');
    }
  };

  const owner = JSON.parse(localStorage.getItem('forma_owner') || '{}');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const stats = dashboardData?.stats || {};
  const pendingApprovals = dashboardData?.pending_approvals || [];
  const activeAuthorizations = dashboardData?.active_authorizations || [];
  const history = dashboardData?.history || [];

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Owner Portal</h1>
              <p className="text-slate-400 text-sm">{owner.name || owner.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="sm"
              className="border-slate-600 text-slate-300"
              onClick={() => {
                setShowAPISection(!showAPISection);
                if (!showAPISection) loadAPIKeys();
              }}
            >
              <Key className="w-4 h-4 mr-2" />
              API Integration
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="border-slate-600 text-slate-300"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <Clock className="w-8 h-8 text-yellow-400" />
              <span className="text-3xl font-bold text-white">{stats.pending_approvals || 0}</span>
            </div>
            <p className="text-slate-400 text-sm">Pending Approvals</p>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle className="w-8 h-8 text-emerald-400" />
              <span className="text-3xl font-bold text-white">{stats.active_authorizations || 0}</span>
            </div>
            <p className="text-slate-400 text-sm">Active Authorizations</p>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle className="w-8 h-8 text-red-400" />
              <span className="text-3xl font-bold text-white">{stats.expired_authorizations || 0}</span>
            </div>
            <p className="text-slate-400 text-sm">Expired</p>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <Building className="w-8 h-8 text-blue-400" />
              <span className="text-3xl font-bold text-white">{stats.total || 0}</span>
            </div>
            <p className="text-slate-400 text-sm">Total Properties</p>
          </div>
        </div>

        {/* API Integration Section */}
        {showAPISection && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 mb-8">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Key className="w-5 h-5 text-blue-400" />
              API Integration
            </h2>
            <p className="text-slate-400 text-sm mb-4">
              Create API keys to integrate Form A authorizations with your own systems.
            </p>
            
            <div className="flex gap-3 mb-6">
              <Input
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key name (e.g., My CRM Integration)"
                className="bg-slate-900/50 border-slate-600 text-white"
              />
              <Button onClick={handleCreateAPIKey} className="bg-blue-500 hover:bg-blue-600 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Create Key
              </Button>
            </div>

            {apiKeys.length > 0 && (
              <div className="space-y-3">
                {apiKeys.map(key => (
                  <div key={key.id} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <div>
                      <p className="text-white font-medium">{key.name}</p>
                      <p className="text-slate-500 text-xs">Created: {new Date(key.created_at).toLocaleDateString()}</p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-red-400"
                      onClick={() => handleRevokeAPIKey(key.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 p-4 bg-slate-900/50 rounded-lg">
              <h4 className="text-white font-medium mb-2">API Endpoints</h4>
              <div className="space-y-2 text-sm text-slate-400">
                <p><code className="bg-slate-800 px-2 py-1 rounded">GET /api/forma/api/v1/authorizations?api_key=YOUR_KEY</code></p>
                <p><code className="bg-slate-800 px-2 py-1 rounded">GET /api/forma/api/v1/authorizations/{'{id}'}?api_key=YOUR_KEY</code></p>
                <p><code className="bg-slate-800 px-2 py-1 rounded">POST /api/forma/api/v1/authorizations/{'{id}'}/approve?api_key=YOUR_KEY</code></p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'pending' 
                ? 'bg-blue-500 text-white' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Pending Approval ({pendingApprovals.length})
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'active' 
                ? 'bg-blue-500 text-white' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Active ({activeAuthorizations.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'history' 
                ? 'bg-blue-500 text-white' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            All History ({history.length})
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4">
          {activeTab === 'pending' && pendingApprovals.length === 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-12 text-center">
              <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No Pending Approvals</h3>
              <p className="text-slate-400">You're all caught up!</p>
            </div>
          )}

          {activeTab === 'pending' && pendingApprovals.map(app => (
            <div key={app.id} className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {app.property_details?.building_name || 'Property Authorization'}
                  </h3>
                  <p className="text-slate-400 text-sm">
                    Title Deed: {app.property_details?.title_deed_number} • 
                    Type: {app.property_details?.property_type}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                  {getStatusLabel(app.status)}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Building</span>
                    <span className="text-white">{app.property_details?.building_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Unit</span>
                    <span className="text-white">{app.property_details?.property_number || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Floor</span>
                    <span className="text-white">{app.property_details?.floor_number || 'N/A'}</span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  {app.financial_details && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Asking Price</span>
                        <span className="text-white">{formatPrice(app.financial_details.asking_price)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Commission</span>
                        <span className="text-white">{app.financial_details.commission_percentage}%</span>
                      </div>
                    </>
                  )}
                  {app.contract_details && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Contract Period</span>
                      <span className="text-white">
                        {app.contract_details.contract_start_date} to {app.contract_details.contract_end_date}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                {app.status === 'noc_pending' && !app.noc_document?.owner_signed && (
                  <Button 
                    className="bg-blue-500 hover:bg-blue-600 text-white"
                    onClick={() => {
                      setSelectedApplication(app);
                      setShowSignModal(true);
                    }}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Sign NOC
                  </Button>
                )}
                {(app.status === 'awaiting_owner_approval' || app.status === 'owner_approved') && (
                  <Button 
                    className="bg-emerald-500 hover:bg-emerald-600 text-white"
                    onClick={() => handleApprove(app.id)}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                )}
                <Button 
                  variant="outline"
                  className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                  onClick={() => {
                    setSelectedApplication(app);
                    setShowRejectModal(true);
                  }}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button variant="outline" className="border-slate-600 text-slate-300">
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
              </div>
            </div>
          ))}

          {activeTab === 'active' && activeAuthorizations.map(app => (
            <div key={app.id} className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {app.property_details?.building_name || 'Property Authorization'}
                  </h3>
                  <p className="text-slate-400 text-sm">
                    Title Deed: {app.property_details?.title_deed_number}
                  </p>
                  {app.contract_expiry_date && (
                    <p className="text-emerald-400 text-sm mt-1">
                      Expires: {app.contract_expiry_date}
                    </p>
                  )}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                  {getStatusLabel(app.status)}
                </span>
              </div>
            </div>
          ))}

          {activeTab === 'history' && history.map(app => (
            <div key={app.id} className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {app.property_details?.building_name || 'Property Authorization'}
                  </h3>
                  <p className="text-slate-400 text-sm">
                    Title Deed: {app.property_details?.title_deed_number} • 
                    Created: {new Date(app.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                  {getStatusLabel(app.status)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sign NOC Modal */}
      {showSignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Sign NOC Document</h3>
            <p className="text-slate-400 text-sm mb-4">
              By signing, you authorize the broker to market your property.
            </p>
            <div className="bg-white rounded-lg mb-4">
              <SignatureCanvas
                ref={sigCanvas}
                canvasProps={{
                  className: 'w-full h-48 rounded-lg'
                }}
              />
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => sigCanvas.current?.clear()}
              >
                Clear
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => {
                  setShowSignModal(false);
                  setSelectedApplication(null);
                }}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white"
                onClick={handleSignNOC}
              >
                Sign & Submit
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Reject Authorization</h3>
            <p className="text-slate-400 text-sm mb-4">
              Please provide a reason for rejecting this authorization request.
            </p>
            <div className="mb-4">
              <Label className="text-slate-300">Reason (Optional)</Label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter reason for rejection..."
                className="w-full mt-1 bg-slate-900/50 border border-slate-600 text-white rounded-lg px-4 py-2 h-24 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedApplication(null);
                  setRejectReason('');
                }}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-red-500 hover:bg-red-600 text-white"
                onClick={handleReject}
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
