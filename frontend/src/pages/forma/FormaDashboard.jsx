import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FileText, Plus, Clock, CheckCircle, AlertTriangle, 
  ChevronRight, LogOut, User, Bell, Search,
  FileStack, Users, CreditCard, Settings, ArrowLeft, Building2
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { getDashboardStats, listApplications, getBrokerProfile, getStatusColor, getStatusLabel } from '../../utils/formaApi';
import { toast } from 'sonner';

export default function FormaDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [broker, setBroker] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [fromPropertySense, setFromPropertySense] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('forma_token');
    if (!token) {
      navigate('/forma/login');
      return;
    }
    // Check if user came from PropertySense
    const fromPS = localStorage.getItem('forma_from_propertysense') === 'true';
    setFromPropertySense(fromPS);
    loadDashboard();
  }, [navigate]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [statsData, appsData, profileData] = await Promise.all([
        getDashboardStats(),
        listApplications(),
        getBrokerProfile()
      ]);
      setStats(statsData);
      setApplications(appsData.applications || []);
      setBroker(profileData);
    } catch (error) {
      toast.error('Failed to load dashboard');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('forma_token');
    localStorage.removeItem('forma_broker');
    localStorage.removeItem('forma_from_propertysense');
    navigate('/forma');
  };

  const returnToPropertySense = () => {
    // Clear Form A session but keep PropertySense session (cookies)
    localStorage.removeItem('forma_token');
    localStorage.removeItem('forma_broker');
    localStorage.removeItem('forma_from_propertysense');
    // Navigate back to main portal
    window.location.href = '/';
  };

  const filteredApplications = applications.filter(app => {
    const matchesSearch = 
      app.property_details?.building_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.owner_details?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.id?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const statCards = [
    { label: 'Total Applications', value: stats?.total_applications || 0, icon: <FileStack className="w-5 h-5" />, color: 'bg-blue-500' },
    { label: 'Active', value: stats?.active || 0, icon: <CheckCircle className="w-5 h-5" />, color: 'bg-emerald-500' },
    { label: 'Pending NOC', value: stats?.pending_noc || 0, icon: <Clock className="w-5 h-5" />, color: 'bg-yellow-500' },
    { label: 'Expiring Soon', value: stats?.expiring_soon || 0, icon: <AlertTriangle className="w-5 h-5" />, color: 'bg-red-500' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-slate-800 border-r border-slate-700 z-40">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">Form A Dubai</span>
          </div>

          <nav className="space-y-2">
            <Link to="/forma/dashboard" className="flex items-center gap-3 px-4 py-3 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <FileStack className="w-5 h-5" />
              <span>Applications</span>
            </Link>
            <Link to="/forma/payments" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg">
              <CreditCard className="w-5 h-5" />
              <span>Payments</span>
            </Link>
            <Link to="/forma/settings" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg">
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </Link>
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-slate-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{broker?.name}</p>
              <p className="text-slate-500 text-xs truncate">{broker?.email}</p>
            </div>
          </div>
          
          {/* Return to PropertySense button - only for SSO users */}
          {fromPropertySense && (
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full mb-2 border-brand-500/50 text-brand-400 hover:bg-brand-500/10"
              onClick={returnToPropertySense}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to PropertySense
            </Button>
          )}
          
          <Button variant="outline" size="sm" className="w-full border-slate-600 text-slate-400" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-slate-400">Manage your Form A applications</p>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="border-slate-700 text-slate-400">
              <Bell className="w-5 h-5" />
            </Button>
            <Link to="/forma/new">
              <Button className="bg-emerald-500 hover:bg-emerald-600 text-white">
                <Plus className="w-5 h-5 mr-2" />
                New Application
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <div key={index} className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center text-white`}>
                  {stat.icon}
                </div>
                <span className="text-3xl font-bold text-white">{stat.value}</span>
              </div>
              <p className="text-slate-400 text-sm">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Applications List */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl">
          <div className="p-6 border-b border-slate-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-white">Recent Applications</h2>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    type="text"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-slate-900/50 border-slate-600 text-white w-64"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-900/50 border border-slate-600 text-white rounded-lg px-4 py-2"
                >
                  <option value="all">All Status</option>
                  <option value="draft">Draft</option>
                  <option value="noc_pending">NOC Pending</option>
                  <option value="ready_for_submission">Ready for Submission</option>
                  <option value="submitted_to_dld">Submitted to DLD</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No applications yet</h3>
              <p className="text-slate-400 mb-6">Create your first Form A application to get started</p>
              <Link to="/forma/new">
                <Button className="bg-emerald-500 hover:bg-emerald-600 text-white">
                  <Plus className="w-5 h-5 mr-2" />
                  Create Application
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-700">
              {filteredApplications.map((app) => (
                <Link 
                  key={app.id} 
                  to={`/forma/application/${app.id}`}
                  className="flex items-center justify-between p-6 hover:bg-slate-700/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-700 rounded-lg flex items-center justify-center">
                      <FileText className="w-6 h-6 text-slate-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-medium">
                        {app.property_details?.building_name || 'Untitled Property'}
                      </h3>
                      <p className="text-slate-400 text-sm">
                        Owner: {app.owner_details?.full_name || 'N/A'} • 
                        TD: {app.property_details?.title_deed_number || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                      {getStatusLabel(app.status)}
                    </span>
                    <span className="text-slate-500 text-sm">
                      {new Date(app.created_at).toLocaleDateString()}
                    </span>
                    <ChevronRight className="w-5 h-5 text-slate-500" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
