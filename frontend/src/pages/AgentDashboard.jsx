import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Home,
  Users,
  TrendingUp,
  DollarSign,
  Eye,
  MessageSquare,
  Calendar,
  Plus,
  ArrowRight,
  Target,
  CheckCircle,
  Clock,
  AlertCircle,
  Briefcase,
  Phone,
  Mail,
  MapPin,
  BarChart3,
  PieChart,
  Activity,
  MoreVertical,
  Check,
  X,
  FileText,
  CreditCard,
  Receipt,
  Send,
  Link2,
  AlertTriangle,
  Search,
  Bell,
  Copy
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { SearchableSelect } from '../components/ui/searchable-select';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { useAuth } from '../context/AuthContext';
import { getImageUrl, formatPrice } from '../utils/helpers';
import { toast } from '../hooks/use-toast';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const AgentDashboard = () => {
  const { user } = useAuth();
  const [activeMainTab, setActiveMainTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentProperties, setRecentProperties] = useState([]);
  const [recentLeads, setRecentLeads] = useState([]);
  const [statusMenuOpen, setStatusMenuOpen] = useState(null);

  // Rent Collection State
  const [rentTab, setRentTab] = useState('overview');
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [rentStats, setRentStats] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [leases, setLeases] = useState([]);
  const [rentLoading, setRentLoading] = useState(false);
  
  // Pipeline State
  const [pipelineData, setPipelineData] = useState(null);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  
  // Dialog states
  const [showCreateInvoice, setShowCreateInvoice] = useState(false);
  const [showRecordPayment, setShowRecordPayment] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  
  // Filters
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('');
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');

  // New invoice form
  const [newInvoice, setNewInvoice] = useState({
    lease_id: '',
    tenant_id: '',
    property_id: '',
    due_date: '',
    description: 'Monthly Rent',
    amount: '',
    notes: '',
    auto_send: false
  });

  // New payment form
  const [newPayment, setNewPayment] = useState({
    invoice_id: '',
    amount: '',
    payment_method: 'bank_transfer',
    payment_date: new Date().toISOString().split('T')[0],
    reference_number: '',
    notes: ''
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (activeMainTab === 'tenants') {
      fetchRentData();
    } else if (activeMainTab === 'pipeline') {
      fetchPipelineData();
    }
  }, [activeMainTab, invoiceStatusFilter]);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch(`${API_URL}/api/agent/dashboard`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
        setRecentProperties(data.recent_properties || []);
        setRecentLeads(data.recent_leads || []);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRentData = async () => {
    setRentLoading(true);
    try {
      const [invoicesRes, paymentsRes, statsRes, tenantsRes, leasesRes] = await Promise.all([
        fetch(`${API_URL}/api/rent-collection/invoices${invoiceStatusFilter ? `?status=${invoiceStatusFilter}` : ''}`, { credentials: 'include' }),
        fetch(`${API_URL}/api/rent-collection/payments`, { credentials: 'include' }),
        fetch(`${API_URL}/api/rent-collection/statistics`, { credentials: 'include' }),
        fetch(`${API_URL}/api/property-management/tenants`, { credentials: 'include' }),
        fetch(`${API_URL}/api/property-management/leases?status=active`, { credentials: 'include' })
      ]);

      if (invoicesRes.ok) setInvoices(await invoicesRes.json());
      if (paymentsRes.ok) setPayments(await paymentsRes.json());
      if (statsRes.ok) setRentStats(await statsRes.json());
      if (tenantsRes.ok) setTenants(await tenantsRes.json());
      if (leasesRes.ok) setLeases(await leasesRes.json());
    } catch (error) {
      console.error('Error fetching rent data:', error);
    } finally {
      setRentLoading(false);
    }
  };

  const fetchPipelineData = async () => {
    setPipelineLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/property-management/workflow/rental-pipeline`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setPipelineData(data);
      }
    } catch (error) {
      console.error('Error fetching pipeline data:', error);
    } finally {
      setPipelineLoading(false);
    }
  };

  const handleCreateInvoice = async () => {
    try {
      const selectedLease = leases.find(l => l.id === newInvoice.lease_id);
      
      const payload = {
        lease_id: newInvoice.lease_id,
        tenant_id: selectedLease?.tenant_id || newInvoice.tenant_id,
        property_id: selectedLease?.property_id || newInvoice.property_id,
        due_date: newInvoice.due_date,
        line_items: [{
          description: newInvoice.description,
          amount: parseFloat(newInvoice.amount),
          vat_rate: 0
        }],
        notes: newInvoice.notes,
        auto_send: newInvoice.auto_send
      };

      const response = await fetch(`${API_URL}/api/rent-collection/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        toast({ title: 'Invoice Created', description: 'Rent invoice has been created successfully' });
        setShowCreateInvoice(false);
        setNewInvoice({ lease_id: '', tenant_id: '', property_id: '', due_date: '', description: 'Monthly Rent', amount: '', notes: '', auto_send: false });
        fetchRentData();
      } else {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create invoice');
      }
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleRecordPayment = async () => {
    try {
      const payload = {
        invoice_id: newPayment.invoice_id,
        amount: parseFloat(newPayment.amount),
        payment_method: newPayment.payment_method,
        payment_date: newPayment.payment_date,
        reference_number: newPayment.reference_number || null,
        notes: newPayment.notes || null
      };

      const response = await fetch(`${API_URL}/api/rent-collection/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        toast({ title: 'Payment Recorded', description: 'Payment has been recorded successfully' });
        setShowRecordPayment(false);
        setNewPayment({ invoice_id: '', amount: '', payment_method: 'bank_transfer', payment_date: new Date().toISOString().split('T')[0], reference_number: '', notes: '' });
        fetchRentData();
      } else {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to record payment');
      }
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleSendInvoice = async (invoiceId) => {
    try {
      const response = await fetch(`${API_URL}/api/rent-collection/invoices/${invoiceId}/send`, {
        method: 'POST',
        credentials: 'include'
      });

      if (response.ok) {
        toast({ title: 'Invoice Sent', description: 'Invoice has been sent to the tenant' });
        fetchRentData();
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to send invoice', variant: 'destructive' });
    }
  };

  const copyPaymentLink = (invoiceId) => {
    const paymentUrl = `${window.location.origin}/pay/${invoiceId}`;
    navigator.clipboard.writeText(paymentUrl).then(() => {
      toast({ title: 'Payment Link Copied!', description: 'Send this link to your tenant for online payment' });
    }).catch(() => {
      toast({ title: 'Error', description: 'Failed to copy link', variant: 'destructive' });
    });
  };

  const formatCurrency = (amount) => {
    return `AED ${(amount || 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}`;
  };

  const getInvoiceStatusBadge = (status) => {
    const styles = {
      draft: 'bg-gray-100 text-gray-700',
      sent: 'bg-blue-100 text-blue-700',
      paid: 'bg-green-100 text-green-700',
      partially_paid: 'bg-yellow-100 text-yellow-700',
      overdue: 'bg-red-100 text-red-700',
      cancelled: 'bg-gray-100 text-gray-500'
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const filteredInvoices = invoices.filter(inv => {
    if (!invoiceSearchQuery) return true;
    const search = invoiceSearchQuery.toLowerCase();
    return (
      inv.invoice_number?.toLowerCase().includes(search) ||
      inv.tenant?.name?.toLowerCase().includes(search) ||
      inv.property?.title?.toLowerCase().includes(search)
    );
  });

  const updatePropertyStatus = async (propertyId, newStatus) => {
    try {
      const response = await fetch(`${API_URL}/api/agent/properties/${propertyId}/status?status=${newStatus}`, {
        method: 'PUT',
        credentials: 'include'
      });
      
      if (response.ok) {
        toast({
          title: 'Status Updated',
          description: `Property status changed to ${newStatus}`,
        });
        // Refresh dashboard data
        fetchDashboardData();
      } else {
        const error = await response.json();
        toast({
          title: 'Error',
          description: error.detail || 'Failed to update status',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error updating property status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update property status',
        variant: 'destructive'
      });
    }
    setStatusMenuOpen(null);
  };

  const stats = dashboardData?.stats || {
    total_properties: 0,
    for_sale: 0,
    for_rent: 0,
    sold: 0,
    rented: 0,
    pending_approval: 0,
    total_leads: 0,
    new_leads: 0,
    total_views: 0,
    total_inquiries: 0,
    this_month_revenue: 0
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'sold': return 'bg-blue-100 text-blue-700';
      case 'rented': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getLeadScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-400 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {user?.agency_details?.company_logo ? (
                <img 
                  src={getImageUrl(user.agency_details.company_logo)} 
                  alt="Agency Logo" 
                  className="w-16 h-16 rounded-lg object-contain bg-white p-1"
                />
              ) : (
                <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-8 h-8" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold">
                  Welcome back, {user?.name}!
                </h1>
                <p className="text-brand-100">
                  {user?.agency_details?.agency_name || 'Agent Dashboard'}
                </p>
              </div>
            </div>
            <Link to="/list-property">
              <Button className="bg-white text-brand-600 hover:bg-brand-50">
                <Plus className="w-4 h-4 mr-2" />
                Add New Listing
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Tabs */}
        <Tabs value={activeMainTab} onValueChange={setActiveMainTab} className="mb-8">
          <TabsList className="bg-white border shadow-sm">
            <TabsTrigger value="overview" className="flex items-center gap-2" data-testid="tab-overview">
              <BarChart3 className="w-4 h-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="pipeline" className="flex items-center gap-2" data-testid="tab-pipeline">
              <Activity className="w-4 h-4" />
              Pipeline
            </TabsTrigger>
            <TabsTrigger value="tenants" className="flex items-center gap-2" data-testid="tab-tenants">
              <Users className="w-4 h-4" />
              Tenants & Rent
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab Content */}
          <TabsContent value="overview" className="mt-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Building2 className="w-8 h-8 opacity-80" />
                <span className="text-3xl font-bold">{stats.total_properties}</span>
              </div>
              <p className="text-sm text-blue-100 mt-2">Total Listings</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Home className="w-8 h-8 opacity-80" />
                <span className="text-3xl font-bold">{stats.for_sale}</span>
              </div>
              <p className="text-sm text-emerald-100 mt-2">For Sale</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Building2 className="w-8 h-8 opacity-80" />
                <span className="text-3xl font-bold">{stats.for_rent}</span>
              </div>
              <p className="text-sm text-purple-100 mt-2">For Rent</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-teal-500 to-teal-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <CheckCircle className="w-8 h-8 opacity-80" />
                <span className="text-3xl font-bold">{stats.sold}</span>
              </div>
              <p className="text-sm text-teal-100 mt-2">Sold</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Users className="w-8 h-8 opacity-80" />
                <span className="text-3xl font-bold">{stats.total_leads}</span>
              </div>
              <p className="text-sm text-orange-100 mt-2">Total Leads</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-500 to-pink-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Eye className="w-8 h-8 opacity-80" />
                <span className="text-3xl font-bold">{stats.total_views}</span>
              </div>
              <p className="text-sm text-pink-100 mt-2">Total Views</p>
            </CardContent>
          </Card>
        </div>

        {/* Secondary Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.pending_approval}</p>
                <p className="text-sm text-gray-500">Pending Approval</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.new_leads}</p>
                <p className="text-sm text-gray-500">New Leads</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.total_inquiries}</p>
                <p className="text-sm text-gray-500">Inquiries</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Building2 className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.rented}</p>
                <p className="text-sm text-gray-500">Rented Out</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Recent Properties */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>My Listings</CardTitle>
                  <CardDescription>Your recent property listings</CardDescription>
                </div>
                <Link to="/list-property">
                  <Button variant="outline" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add New
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {recentProperties.length > 0 ? (
                  <div className="space-y-4">
                    {recentProperties.map((property) => (
                      <div 
                        key={property._id} 
                        className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100"
                      >
                        <Link to={`/property/${property._id}`} className="flex-shrink-0">
                          <img
                            src={getImageUrl(property.images?.[0]) || '/placeholder-property.jpg'}
                            alt={property.title}
                            className="w-20 h-16 object-cover rounded-lg"
                            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=100'; }}
                          />
                        </Link>
                        <Link to={`/property/${property._id}`} className="flex-1 min-w-0">
                          <h4 className="font-medium text-gray-900 truncate">{property.title}</h4>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <MapPin className="w-3 h-3" />
                            {property.location?.area}, {property.location?.city}
                          </div>
                          <p className="text-brand-600 font-semibold">
                            AED {formatPrice(property.price)}
                            {property.type === 'rent' && <span className="text-gray-400 font-normal">/yr</span>}
                          </p>
                        </Link>
                        <div className="flex flex-col items-end gap-2">
                          <Badge className={getStatusColor(property.status)}>
                            {property.status || 'Active'}
                          </Badge>
                          <Badge variant="outline">
                            {property.type === 'sale' ? 'For Sale' : 'For Rent'}
                          </Badge>
                        </div>
                        {/* Status Actions */}
                        <div className="relative">
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              setStatusMenuOpen(statusMenuOpen === property._id ? null : property._id);
                            }}
                            className="p-2 hover:bg-gray-100 rounded-full"
                          >
                            <MoreVertical className="w-4 h-4 text-gray-500" />
                          </button>
                          {statusMenuOpen === property._id && (
                            <div className="absolute right-0 top-10 bg-white border rounded-lg shadow-lg z-10 py-1 w-40">
                              {property.status !== 'approved' && (
                                <button
                                  onClick={() => updatePropertyStatus(property._id, 'approved')}
                                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <CheckCircle className="w-4 h-4 text-green-500" />
                                  Set Active
                                </button>
                              )}
                              {property.type === 'sale' && property.status !== 'sold' && (
                                <button
                                  onClick={() => updatePropertyStatus(property._id, 'sold')}
                                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Check className="w-4 h-4 text-blue-500" />
                                  Mark as Sold
                                </button>
                              )}
                              {property.type === 'rent' && property.status !== 'rented' && (
                                <button
                                  onClick={() => updatePropertyStatus(property._id, 'rented')}
                                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Check className="w-4 h-4 text-purple-500" />
                                  Mark as Rented
                                </button>
                              )}
                              {property.status !== 'inactive' && (
                                <button
                                  onClick={() => updatePropertyStatus(property._id, 'inactive')}
                                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <X className="w-4 h-4 text-gray-500" />
                                  Set Inactive
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 mb-4">No properties listed yet</p>
                    <Link to="/list-property">
                      <Button className="bg-brand-500 hover:bg-brand-600">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Your First Listing
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Recent Leads */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Leads</CardTitle>
                  <CardDescription>Latest buyer inquiries</CardDescription>
                </div>
                <Link to="/lead-management">
                  <Button variant="ghost" size="sm">
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {recentLeads.length > 0 ? (
                  <div className="space-y-3">
                    {recentLeads.slice(0, 5).map((lead) => (
                      <Link 
                        key={lead.id} 
                        to="/lead-management"
                        className="block p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-brand-600 font-medium">
                              {lead.buyer?.name?.[0] || 'L'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-gray-900 truncate">
                                {lead.buyer?.name || 'Unknown Lead'}
                              </p>
                              {lead.status === 'new' && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-red-100 text-red-600 rounded">
                                  NEW
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 truncate">
                              {lead.property_title || 'General inquiry'}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`px-1.5 py-0.5 text-[10px] rounded ${
                                lead.source === 'property_inquiry' ? 'bg-blue-100 text-blue-600' :
                                lead.source === 'quick_interest' ? 'bg-green-100 text-green-600' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {lead.source === 'property_inquiry' ? 'Inquiry' :
                                 lead.source === 'quick_interest' ? 'Interested' :
                                 lead.source?.replace('_', ' ') || 'Manual'}
                              </span>
                              {lead.buyer?.budget_max && (
                                <span className="text-xs text-gray-500">
                                  Budget: AED {formatPrice(lead.buyer.budget_max)}
                                </span>
                              )}
                            </div>
                          </div>
                          {/* Quick Actions */}
                          <div className="flex flex-col gap-1">
                            {lead.buyer?.phone && (
                              <a 
                                href={`tel:${lead.buyer.phone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 hover:bg-brand-100 rounded-full transition-colors"
                                title="Call"
                              >
                                <Phone className="w-3.5 h-3.5 text-brand-500" />
                              </a>
                            )}
                            {lead.buyer?.email && (
                              <a 
                                href={`mailto:${lead.buyer.email}`}
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 hover:bg-brand-100 rounded-full transition-colors"
                                title="Email"
                              >
                                <Mail className="w-3.5 h-3.5 text-brand-500" />
                              </a>
                            )}
                          </div>
                        </div>
                        {lead.score && (
                          <div className={`mt-2 px-2 py-1 rounded text-xs font-medium inline-block ${getLeadScoreColor(lead.score.score || lead.score.total_score)}`}>
                            Score: {lead.score.score || lead.score.total_score}
                          </div>
                        )}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No leads yet</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Leads are auto-created when buyers express interest
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link to="/list-property" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Property
                  </Button>
                </Link>
                <Link to="/lead-management" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Target className="w-4 h-4 mr-2" />
                    Manage Leads
                  </Button>
                </Link>
                <Link to="/property-management" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Building2 className="w-4 h-4 mr-2" />
                    Property Management
                  </Button>
                </Link>
                <Link to="/ai-insights" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Market Insights
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Agency Info */}
            {user?.agency_details && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Agency Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Building2 className="w-4 h-4 text-gray-400 mt-1" />
                    <div>
                      <p className="font-medium text-gray-900">{user.agency_details.agency_name}</p>
                      {user.agency_details.agency_license && (
                        <p className="text-xs text-gray-500">License: {user.agency_details.agency_license}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                    <p className="text-sm text-gray-600">
                      {user.agency_details.registered_address}, {user.agency_details.city}
                    </p>
                  </div>
                  {user.billing_contact && (
                    <>
                      <div className="border-t pt-3 mt-3">
                        <p className="text-xs font-medium text-gray-500 mb-2">Billing Contact</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="w-3 h-3 text-gray-400" />
                          <span className="text-gray-600">{user.billing_contact.email}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm mt-1">
                          <Phone className="w-3 h-3 text-gray-400" />
                          <span className="text-gray-600">{user.billing_contact.phone}</span>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
          </TabsContent>

          {/* Pipeline Tab Content */}
          <TabsContent value="pipeline" className="mt-6">
            {pipelineLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="w-8 h-8 border-4 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading pipeline data...</p>
                </div>
              </div>
            ) : (
              <>
                {/* Pipeline Summary */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
                  <Card className="bg-blue-50 border-blue-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-blue-600">{pipelineData?.summary?.listings || 0}</p>
                      <p className="text-xs text-blue-600">Listings</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-purple-50 border-purple-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-purple-600">{pipelineData?.summary?.leads || 0}</p>
                      <p className="text-xs text-purple-600">Active Leads</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-yellow-50 border-yellow-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-yellow-600">{pipelineData?.summary?.pending_verification || 0}</p>
                      <p className="text-xs text-yellow-600">Pending Verify</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-green-50 border-green-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-green-600">{pipelineData?.summary?.verified_tenants || 0}</p>
                      <p className="text-xs text-green-600">Verified</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-orange-50 border-orange-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-orange-600">{pipelineData?.summary?.pending_lease || 0}</p>
                      <p className="text-xs text-orange-600">Draft Lease</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-pink-50 border-pink-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-pink-600">{pipelineData?.summary?.pending_signature || 0}</p>
                      <p className="text-xs text-pink-600">Pending Sign</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-emerald-50 border-emerald-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold text-emerald-600">{pipelineData?.summary?.active_leases || 0}</p>
                      <p className="text-xs text-emerald-600">Active Leases</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Pipeline Kanban */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Leads Column */}
                  <Card>
                    <CardHeader className="bg-purple-50 py-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Users className="w-4 h-4 text-purple-600" />
                        Active Leads
                        <Badge className="bg-purple-100 text-purple-700 ml-auto">
                          {pipelineData?.pipeline?.leads?.length || 0}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 space-y-2 max-h-96 overflow-y-auto">
                      {pipelineData?.pipeline?.leads?.slice(0, 5).map((lead) => (
                        <Link 
                          key={lead.id} 
                          to="/lead-management"
                          className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <p className="font-medium text-sm">{lead.name}</p>
                          <p className="text-xs text-gray-500">{lead.email}</p>
                          <Badge className={`mt-2 text-xs ${
                            lead.status === 'qualified' ? 'bg-green-100 text-green-700' :
                            lead.status === 'negotiating' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {lead.status}
                          </Badge>
                        </Link>
                      ))}
                      {(!pipelineData?.pipeline?.leads || pipelineData.pipeline.leads.length === 0) && (
                        <p className="text-center text-sm text-gray-500 py-4">No active leads</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Pending Verification Column */}
                  <Card>
                    <CardHeader className="bg-yellow-50 py-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-yellow-600" />
                        Pending Verification
                        <Badge className="bg-yellow-100 text-yellow-700 ml-auto">
                          {pipelineData?.pipeline?.pending_verification?.length || 0}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 space-y-2 max-h-96 overflow-y-auto">
                      {pipelineData?.pipeline?.pending_verification?.map((tenant) => (
                        <Link 
                          key={tenant.id} 
                          to="/property-management"
                          className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <p className="font-medium text-sm">{tenant.name}</p>
                          <p className="text-xs text-gray-500">{tenant.email}</p>
                          <div className="mt-2">
                            <div className="w-full bg-gray-200 rounded-full h-1.5">
                              <div 
                                className="bg-yellow-500 h-1.5 rounded-full" 
                                style={{ width: `${tenant.progress || 0}%` }}
                              />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">{tenant.progress || 0}% verified</p>
                          </div>
                        </Link>
                      ))}
                      {(!pipelineData?.pipeline?.pending_verification || pipelineData.pipeline.pending_verification.length === 0) && (
                        <p className="text-center text-sm text-gray-500 py-4">No pending verifications</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Pending Signature Column */}
                  <Card>
                    <CardHeader className="bg-pink-50 py-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4 text-pink-600" />
                        Awaiting Signature
                        <Badge className="bg-pink-100 text-pink-700 ml-auto">
                          {pipelineData?.pipeline?.pending_signature?.length || 0}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 space-y-2 max-h-96 overflow-y-auto">
                      {pipelineData?.pipeline?.pending_signature?.map((lease) => (
                        <Link 
                          key={lease.id} 
                          to="/property-management"
                          className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <p className="font-medium text-sm">{lease.tenant_name}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              lease.landlord_signed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                              Landlord: {lease.landlord_signed ? '✓' : 'Pending'}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              lease.tenant_signed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                              Tenant: {lease.tenant_signed ? '✓' : 'Pending'}
                            </span>
                          </div>
                        </Link>
                      ))}
                      {(!pipelineData?.pipeline?.pending_signature || pipelineData.pipeline.pending_signature.length === 0) && (
                        <p className="text-center text-sm text-gray-500 py-4">No leases awaiting signature</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Active Leases Column */}
                  <Card>
                    <CardHeader className="bg-emerald-50 py-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        Active Leases
                        <Badge className="bg-emerald-100 text-emerald-700 ml-auto">
                          {pipelineData?.pipeline?.active_leases?.length || 0}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 space-y-2 max-h-96 overflow-y-auto">
                      {pipelineData?.pipeline?.active_leases?.slice(0, 5).map((lease) => (
                        <div 
                          key={lease.id} 
                          className="p-3 bg-gray-50 rounded-lg"
                        >
                          <p className="font-medium text-sm">{lease.tenant_name}</p>
                          <p className="text-xs text-gray-500">
                            {formatCurrency(lease.monthly_rent)}/month
                          </p>
                          {lease.end_date && (
                            <p className="text-xs text-gray-400 mt-1">
                              Ends: {new Date(lease.end_date).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      ))}
                      {(!pipelineData?.pipeline?.active_leases || pipelineData.pipeline.active_leases.length === 0) && (
                        <p className="text-center text-sm text-gray-500 py-4">No active leases</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Workflow Guide */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="text-lg">Rental Workflow Guide</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between overflow-x-auto py-4">
                      <div className="flex items-center min-w-max">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Home className="w-5 h-5 text-blue-600" />
                          </div>
                          <p className="text-xs mt-2 font-medium">1. Listing</p>
                        </div>
                        <div className="w-8 h-0.5 bg-gray-300 mx-2" />
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                            <Users className="w-5 h-5 text-purple-600" />
                          </div>
                          <p className="text-xs mt-2 font-medium">2. Leads</p>
                        </div>
                        <div className="w-8 h-0.5 bg-gray-300 mx-2" />
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                            <AlertCircle className="w-5 h-5 text-yellow-600" />
                          </div>
                          <p className="text-xs mt-2 font-medium">3. Verify</p>
                        </div>
                        <div className="w-8 h-0.5 bg-gray-300 mx-2" />
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                            <FileText className="w-5 h-5 text-orange-600" />
                          </div>
                          <p className="text-xs mt-2 font-medium">4. Lease</p>
                        </div>
                        <div className="w-8 h-0.5 bg-gray-300 mx-2" />
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-pink-100 flex items-center justify-center">
                            <Send className="w-5 h-5 text-pink-600" />
                          </div>
                          <p className="text-xs mt-2 font-medium">5. Sign</p>
                        </div>
                        <div className="w-8 h-0.5 bg-gray-300 mx-2" />
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                            <DollarSign className="w-5 h-5 text-emerald-600" />
                          </div>
                          <p className="text-xs mt-2 font-medium">6. Collect</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Tenants Tab Content */}
          <TabsContent value="tenants" className="mt-6">
            {rentLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="w-8 h-8 border-4 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading rent collection data...</p>
                </div>
              </div>
            ) : (
              <>
                {/* Rent Action Buttons */}
                <div className="flex justify-end gap-3 mb-6">
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setSelectedInvoice(null);
                      setShowRecordPayment(true);
                    }}
                    data-testid="record-payment-btn"
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    Record Payment
                  </Button>
                  <Button 
                    className="bg-brand-500 hover:bg-brand-600 text-white"
                    onClick={() => setShowCreateInvoice(true)}
                    data-testid="create-invoice-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Invoice
                  </Button>
                </div>

                {/* Rent Statistics Cards */}
                {rentStats && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card data-testid="stat-collected">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">Total Collected</p>
                            <p className="text-2xl font-bold text-green-600">
                              {formatCurrency(rentStats.total_collected)}
                            </p>
                          </div>
                          <div className="p-3 bg-green-100 rounded-full">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          Collection rate: {rentStats.collection_rate}%
                        </p>
                      </CardContent>
                    </Card>

                    <Card data-testid="stat-outstanding">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">Outstanding</p>
                            <p className="text-2xl font-bold text-yellow-600">
                              {formatCurrency(rentStats.total_outstanding)}
                            </p>
                          </div>
                          <div className="p-3 bg-yellow-100 rounded-full">
                            <Clock className="w-6 h-6 text-yellow-600" />
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          From {invoices.filter(i => i.status !== 'paid' && i.status !== 'cancelled').length} invoices
                        </p>
                      </CardContent>
                    </Card>

                    <Card data-testid="stat-overdue">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">Overdue</p>
                            <p className="text-2xl font-bold text-red-600">
                              {formatCurrency(rentStats.overdue_amount)}
                            </p>
                          </div>
                          <div className="p-3 bg-red-100 rounded-full">
                            <AlertTriangle className="w-6 h-6 text-red-600" />
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          {rentStats.overdue_count} overdue invoices
                        </p>
                      </CardContent>
                    </Card>

                    <Card data-testid="stat-upcoming">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">Due Soon</p>
                            <p className="text-2xl font-bold text-blue-600">
                              {formatCurrency(rentStats.upcoming_due)}
                            </p>
                          </div>
                          <div className="p-3 bg-blue-100 rounded-full">
                            <Calendar className="w-6 h-6 text-blue-600" />
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">Next 30 days</p>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Rent Sub-Tabs */}
                <Tabs value={rentTab} onValueChange={setRentTab}>
                  <TabsList className="mb-6">
                    <TabsTrigger value="overview" className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Overview
                    </TabsTrigger>
                    <TabsTrigger value="invoices" className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Invoices
                    </TabsTrigger>
                    <TabsTrigger value="payments" className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Payments
                    </TabsTrigger>
                  </TabsList>

                  {/* Rent Overview */}
                  <TabsContent value="overview">
                    <div className="grid lg:grid-cols-2 gap-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-brand-500" />
                            Collection Trend
                          </CardTitle>
                          <CardDescription>Last 6 months performance</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {rentStats?.monthly_breakdown?.slice(-6).map((month, idx) => (
                              <div key={idx} className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">{month.month_name}</span>
                                  <span className="font-medium">{formatCurrency(month.collected)}</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                  <div 
                                    className="bg-brand-500 h-2 rounded-full transition-all"
                                    style={{ width: `${month.invoiced > 0 ? (month.collected / month.invoiced * 100) : 0}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                            {(!rentStats?.monthly_breakdown || rentStats.monthly_breakdown.length === 0) && (
                              <p className="text-center text-gray-500 py-8">No data available</p>
                            )}
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Bell className="w-5 h-5 text-brand-500" />
                            Recent Payments
                          </CardTitle>
                          <CardDescription>Latest payments received</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {payments.slice(0, 5).map((payment, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-green-100 rounded-full">
                                    <CheckCircle className="w-4 h-4 text-green-600" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-sm">{payment.tenant?.name || 'Payment'}</p>
                                    <p className="text-xs text-gray-500">{payment.receipt_number}</p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="font-medium text-green-600">{formatCurrency(payment.amount)}</p>
                                  <p className="text-xs text-gray-500">
                                    {new Date(payment.payment_date).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                            ))}
                            {payments.length === 0 && (
                              <p className="text-center text-gray-500 py-8">No recent payments</p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  {/* Invoices Tab */}
                  <TabsContent value="invoices">
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle>Invoices</CardTitle>
                          <div className="flex gap-3">
                            <div className="relative">
                              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                              <Input 
                                placeholder="Search invoices..."
                                className="pl-9 w-64"
                                value={invoiceSearchQuery}
                                onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                                data-testid="invoice-search"
                              />
                            </div>
                            <SearchableSelect
                              options={[
                                { value: '', label: 'All Status' },
                                { value: 'draft', label: 'Draft' },
                                { value: 'sent', label: 'Sent' },
                                { value: 'paid', label: 'Paid' },
                                { value: 'partially_paid', label: 'Partially Paid' },
                                { value: 'overdue', label: 'Overdue' }
                              ]}
                              value={invoiceStatusFilter}
                              onValueChange={setInvoiceStatusFilter}
                              placeholder="Filter by status"
                              className="w-40"
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-gray-200">
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Invoice #</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Tenant</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Property</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Due Date</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Amount</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Balance</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredInvoices.map((invoice) => (
                                <tr key={invoice.id} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-3 px-4">
                                    <span className="font-medium text-gray-900">{invoice.invoice_number}</span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-gray-600">{invoice.tenant?.name || '-'}</span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-gray-600 text-sm">{invoice.property?.address || '-'}</span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-gray-600">
                                      {new Date(invoice.due_date).toLocaleDateString()}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <span className="font-medium">{formatCurrency(invoice.total_amount)}</span>
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <span className={invoice.balance_due > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>
                                      {formatCurrency(invoice.balance_due)}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <Badge className={getInvoiceStatusBadge(invoice.status)}>
                                      {invoice.status.replace('_', ' ')}
                                    </Badge>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center justify-center gap-1">
                                      {invoice.status === 'draft' && (
                                        <Button 
                                          variant="ghost" 
                                          size="sm"
                                          onClick={() => handleSendInvoice(invoice.id)}
                                          title="Send Invoice"
                                        >
                                          <Send className="w-4 h-4" />
                                        </Button>
                                      )}
                                      {invoice.balance_due > 0 && invoice.status !== 'draft' && (
                                        <>
                                          <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => copyPaymentLink(invoice.id)}
                                            title="Copy Payment Link"
                                          >
                                            <Link2 className="w-4 h-4" />
                                          </Button>
                                          <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => {
                                              setSelectedInvoice(invoice);
                                              setNewPayment({
                                                ...newPayment,
                                                invoice_id: invoice.id,
                                                amount: invoice.balance_due
                                              });
                                              setShowRecordPayment(true);
                                            }}
                                            title="Record Payment"
                                          >
                                            <CreditCard className="w-4 h-4" />
                                          </Button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {filteredInvoices.length === 0 && (
                            <div className="text-center py-12">
                              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                              <p className="text-gray-500">No invoices found</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Payments Tab */}
                  <TabsContent value="payments">
                    <Card>
                      <CardHeader>
                        <CardTitle>Payment History</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-gray-200">
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Receipt #</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Tenant</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Invoice</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Date</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Method</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {payments.map((payment) => (
                                <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-3 px-4">
                                    <span className="font-medium text-gray-900">{payment.receipt_number}</span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-gray-600">{payment.tenant?.name || '-'}</span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-gray-600">{payment.invoice?.invoice_number || '-'}</span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-gray-600">
                                      {new Date(payment.payment_date).toLocaleDateString()}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <Badge variant="outline">
                                      {payment.payment_method.replace('_', ' ')}
                                    </Badge>
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <span className="font-medium text-green-600">{formatCurrency(payment.amount)}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {payments.length === 0 && (
                            <div className="text-center py-12">
                              <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                              <p className="text-gray-500">No payments recorded yet</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Invoice Dialog */}
      <Dialog open={showCreateInvoice} onOpenChange={setShowCreateInvoice}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Rent Invoice</DialogTitle>
            <DialogDescription>Generate a new rent invoice for a tenant</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select Lease *</Label>
              <SearchableSelect
                options={leases.map(l => ({
                  value: l.id,
                  label: `${l.tenant?.name || 'Tenant'} - ${l.property?.title || 'Property'}`
                }))}
                value={newInvoice.lease_id}
                onValueChange={(value) => {
                  const lease = leases.find(l => l.id === value);
                  setNewInvoice({
                    ...newInvoice,
                    lease_id: value,
                    tenant_id: lease?.tenant_id || '',
                    property_id: lease?.property_id || '',
                    amount: lease?.monthly_rent || ''
                  });
                }}
                placeholder="Select a lease"
                searchPlaceholder="Search leases..."
              />
            </div>
            <div className="space-y-2">
              <Label>Due Date *</Label>
              <Input
                type="date"
                value={newInvoice.due_date}
                onChange={(e) => setNewInvoice({...newInvoice, due_date: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={newInvoice.description}
                onChange={(e) => setNewInvoice({...newInvoice, description: e.target.value})}
                placeholder="Monthly Rent"
              />
            </div>
            <div className="space-y-2">
              <Label>Amount (AED) *</Label>
              <Input
                type="number"
                value={newInvoice.amount}
                onChange={(e) => setNewInvoice({...newInvoice, amount: e.target.value})}
                placeholder="5000"
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                value={newInvoice.notes}
                onChange={(e) => setNewInvoice({...newInvoice, notes: e.target.value})}
                placeholder="Any additional notes..."
                rows={2}
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="auto_send"
                checked={newInvoice.auto_send}
                onChange={(e) => setNewInvoice({...newInvoice, auto_send: e.target.checked})}
                className="rounded border-gray-300"
              />
              <Label htmlFor="auto_send" className="text-sm font-normal">
                Send invoice immediately
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateInvoice(false)}>Cancel</Button>
            <Button 
              className="bg-brand-500 hover:bg-brand-600 text-white"
              onClick={handleCreateInvoice}
              disabled={!newInvoice.lease_id || !newInvoice.due_date || !newInvoice.amount}
            >
              Create Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={showRecordPayment} onOpenChange={setShowRecordPayment}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Record a rent payment received from tenant</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {!selectedInvoice && (
              <div className="space-y-2">
                <Label>Select Invoice *</Label>
                <SearchableSelect
                  options={invoices
                    .filter(i => i.balance_due > 0 && i.status !== 'draft')
                    .map(i => ({
                      value: i.id,
                      label: `${i.invoice_number} - ${i.tenant?.name || 'Tenant'} (${formatCurrency(i.balance_due)} due)`
                    }))}
                  value={newPayment.invoice_id}
                  onValueChange={(value) => {
                    const invoice = invoices.find(i => i.id === value);
                    setNewPayment({
                      ...newPayment,
                      invoice_id: value,
                      amount: invoice?.balance_due || ''
                    });
                  }}
                  placeholder="Select invoice"
                  searchPlaceholder="Search invoices..."
                />
              </div>
            )}
            {selectedInvoice && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="font-medium">{selectedInvoice.invoice_number}</p>
                <p className="text-sm text-gray-600">{selectedInvoice.tenant?.name}</p>
                <p className="text-sm text-gray-500">Balance: {formatCurrency(selectedInvoice.balance_due)}</p>
              </div>
            )}
            <div className="space-y-2">
              <Label>Payment Date *</Label>
              <Input
                type="date"
                value={newPayment.payment_date}
                onChange={(e) => setNewPayment({...newPayment, payment_date: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Amount (AED) *</Label>
              <Input
                type="number"
                value={newPayment.amount}
                onChange={(e) => setNewPayment({...newPayment, amount: e.target.value})}
                placeholder="5000"
              />
            </div>
            <div className="space-y-2">
              <Label>Payment Method *</Label>
              <SearchableSelect
                options={[
                  { value: 'bank_transfer', label: 'Bank Transfer' },
                  { value: 'cash', label: 'Cash' },
                  { value: 'cheque', label: 'Cheque' },
                  { value: 'card', label: 'Card' },
                  { value: 'online', label: 'Online Payment' }
                ]}
                value={newPayment.payment_method}
                onValueChange={(value) => setNewPayment({...newPayment, payment_method: value})}
                placeholder="Select method"
              />
            </div>
            <div className="space-y-2">
              <Label>Reference Number (Optional)</Label>
              <Input
                value={newPayment.reference_number}
                onChange={(e) => setNewPayment({...newPayment, reference_number: e.target.value})}
                placeholder="Transaction reference"
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                value={newPayment.notes}
                onChange={(e) => setNewPayment({...newPayment, notes: e.target.value})}
                placeholder="Any additional notes..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowRecordPayment(false);
              setSelectedInvoice(null);
            }}>
              Cancel
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={handleRecordPayment}
              disabled={!newPayment.invoice_id || !newPayment.amount || !newPayment.payment_date}
            >
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentDashboard;
