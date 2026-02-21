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
      </div>
    </div>
  );
};

export default AgentDashboard;
