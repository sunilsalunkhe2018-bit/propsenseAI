import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FileText, CreditCard, Settings, LogOut, User,
  FileStack, DollarSign, Calendar, CheckCircle, Clock,
  Plus, Download, Filter, ArrowLeft
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function FormaPayments() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [broker, setBroker] = useState(null);
  const [fromPropertySense, setFromPropertySense] = useState(false);
  const [stats, setStats] = useState({
    total_paid: 0,
    pending: 0,
    this_month: 0
  });

  useEffect(() => {
    const token = localStorage.getItem('forma_token');
    if (!token) {
      navigate('/forma/login');
      return;
    }
    const fromPS = localStorage.getItem('forma_from_propertysense') === 'true';
    setFromPropertySense(fromPS);
    loadPayments();
  }, [navigate]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('forma_token');
      
      // Load broker profile
      const profileRes = await fetch(`${API_URL}/api/forma/broker/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setBroker(profileData);
      }

      // Load payments
      const paymentsRes = await fetch(`${API_URL}/api/forma/payments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (paymentsRes.ok) {
        const paymentsData = await paymentsRes.json();
        setPayments(paymentsData.payments || []);
        
        // Calculate stats
        const paid = paymentsData.payments?.filter(p => p.status === 'completed') || [];
        const pending = paymentsData.payments?.filter(p => p.status === 'pending') || [];
        const thisMonth = paid.filter(p => {
          const date = new Date(p.created_at);
          const now = new Date();
          return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
        
        setStats({
          total_paid: paid.reduce((sum, p) => sum + (p.amount || 0), 0),
          pending: pending.length,
          this_month: thisMonth.reduce((sum, p) => sum + (p.amount || 0), 0)
        });
      }
    } catch (error) {
      toast.error('Failed to load payments');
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
    localStorage.removeItem('forma_token');
    localStorage.removeItem('forma_broker');
    localStorage.removeItem('forma_from_propertysense');
    window.location.href = '/';
  };

  const getStatusColor = (status) => {
    const colors = {
      completed: 'bg-emerald-500/20 text-emerald-400',
      pending: 'bg-yellow-500/20 text-yellow-400',
      failed: 'bg-red-500/20 text-red-400'
    };
    return colors[status] || 'bg-slate-500/20 text-slate-400';
  };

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
            <Link to="/forma/dashboard" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg">
              <FileStack className="w-5 h-5" />
              <span>Applications</span>
            </Link>
            <Link to="/forma/payments" className="flex items-center gap-3 px-4 py-3 bg-emerald-500/10 text-emerald-400 rounded-lg">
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
            <h1 className="text-2xl font-bold text-white">Payments</h1>
            <p className="text-slate-400">Manage your payment history and invoices</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-2xl font-bold text-white">AED {stats.total_paid.toLocaleString()}</span>
            </div>
            <p className="text-slate-400 text-sm">Total Paid</p>
          </div>
          
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center text-white">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-2xl font-bold text-white">{stats.pending}</span>
            </div>
            <p className="text-slate-400 text-sm">Pending Payments</p>
          </div>
          
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center text-white">
                <Calendar className="w-5 h-5" />
              </div>
              <span className="text-2xl font-bold text-white">AED {stats.this_month.toLocaleString()}</span>
            </div>
            <p className="text-slate-400 text-sm">This Month</p>
          </div>
        </div>

        {/* Pricing Info */}
        <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white mb-1">Pay As You Go</h3>
              <p className="text-slate-400">AED 50 per Form A application</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-emerald-400">AED 50</p>
              <p className="text-slate-500 text-sm">per application</p>
            </div>
          </div>
        </div>

        {/* Payments List */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl">
          <div className="p-6 border-b border-slate-700">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Payment History</h2>
              <Button variant="outline" size="sm" className="border-slate-600 text-slate-400">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          {payments.length === 0 ? (
            <div className="p-12 text-center">
              <CreditCard className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No payments yet</h3>
              <p className="text-slate-400">Your payment history will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700">
              {payments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-white font-medium">Form A Application</p>
                      <p className="text-slate-500 text-sm">
                        {new Date(payment.created_at).toLocaleDateString()} • ID: {payment.forma_id?.slice(0, 8)}...
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(payment.status)}`}>
                      {payment.status}
                    </span>
                    <span className="text-white font-semibold">
                      {payment.currency} {payment.amount?.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
