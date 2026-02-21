import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  Home,
  Bell,
  TrendingUp,
  Calendar,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Building2,
  DollarSign,
  UserPlus,
  FileSignature,
  Shield,
  X
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';
import TenantForm from '../components/TenantForm';
import LeaseGenerator from '../components/LeaseGenerator';
import LeaseViewer from '../components/LeaseViewer';

const PropertyManagement = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [leases, setLeases] = useState([]);
  const [rentalProperties, setRentalProperties] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showTenantForm, setShowTenantForm] = useState(false);
  const [showLeaseGenerator, setShowLeaseGenerator] = useState(false);
  const [showLeaseViewer, setShowLeaseViewer] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [selectedLease, setSelectedLease] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState({
    emirates_id_verified: false,
    passport_verified: false,
    employment_verified: false
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, tenantsRes, leasesRes, propertiesRes, notifRes] = await Promise.all([
        api.get('/property-management/dashboard-stats'),
        api.get('/property-management/tenants'),
        api.get('/property-management/leases'),
        api.get('/property-management/rental-properties'),
        api.get('/property-management/notifications?unread_only=true')
      ]);

      setStats(statsRes.data);
      setTenants(tenantsRes.data);
      setLeases(leasesRes.data);
      setRentalProperties(propertiesRes.data);
      setNotifications(notifRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTenantSaved = (tenant) => {
    if (selectedTenant) {
      setTenants(prev => prev.map(t => t.id === tenant.id ? tenant : t));
    } else {
      setTenants(prev => [tenant, ...prev]);
    }
    setShowTenantForm(false);
    setSelectedTenant(null);
    fetchDashboardData();
  };

  const handleDeleteTenant = async (tenantId) => {
    if (!window.confirm('Are you sure you want to delete this tenant?')) return;
    
    try {
      await api.delete(`/property-management/tenants/${tenantId}`);
      setTenants(prev => prev.filter(t => t.id !== tenantId));
      toast({ title: 'Tenant deleted successfully' });
      fetchDashboardData();
    } catch (error) {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to delete tenant',
        variant: 'destructive'
      });
    }
  };

  const handleLeaseGenerated = (lease) => {
    setLeases(prev => [lease, ...prev]);
    setShowLeaseGenerator(false);
    fetchDashboardData();
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-700',
      pending_signature: 'bg-yellow-100 text-yellow-700',
      draft: 'bg-gray-100 text-gray-700',
      expired: 'bg-red-100 text-red-700',
      terminated: 'bg-red-100 text-red-700'
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredTenants = tenants.filter(t =>
    `${t.first_name} ${t.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500 mx-auto mb-2" />
          <p className="text-gray-600">Loading property management...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Building2 className="w-7 h-7 text-brand-500" />
                Property Management
              </h1>
              <p className="text-gray-600 mt-1">Manage tenants, leases, and rental properties</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedTenant(null);
                  setShowTenantForm(true);
                }}
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add Tenant
              </Button>
              <Button
                onClick={() => setShowLeaseGenerator(true)}
                className="bg-brand-500 hover:bg-brand-600 text-white"
              >
                <FileSignature className="w-4 h-4 mr-2" />
                Create Lease
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="tenants" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Tenants ({tenants.length})
            </TabsTrigger>
            <TabsTrigger value="leases" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Leases ({leases.length})
            </TabsTrigger>
            <TabsTrigger value="properties" className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              Properties ({rentalProperties.length})
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard">
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Active Tenants</p>
                      <p className="text-3xl font-bold text-gray-900">{stats?.tenants?.active || 0}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Active Leases</p>
                      <p className="text-3xl font-bold text-gray-900">{stats?.leases?.active || 0}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <FileText className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Monthly Income</p>
                      <p className="text-3xl font-bold text-gray-900">
                        AED {(stats?.income?.monthly || 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-emerald-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Expiring Soon</p>
                      <p className="text-3xl font-bold text-orange-600">{stats?.leases?.expiring_soon || 0}</p>
                    </div>
                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                      <AlertCircle className="w-6 h-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="w-5 h-5 text-brand-500" />
                    Pending Leases
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {leases.filter(l => l.status === 'pending_signature' || l.status === 'draft').length === 0 ? (
                    <p className="text-gray-500 text-center py-4">No pending leases</p>
                  ) : (
                    <div className="space-y-3">
                      {leases
                        .filter(l => l.status === 'pending_signature' || l.status === 'draft')
                        .slice(0, 5)
                        .map(lease => (
                          <div key={lease.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <p className="font-medium text-gray-900">{lease.tenant?.name || 'Unknown Tenant'}</p>
                              <p className="text-sm text-gray-500">{lease.property?.title || 'Property'}</p>
                            </div>
                            <Badge className={getStatusBadge(lease.status)}>
                              {lease.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Bell className="w-5 h-5 text-brand-500" />
                    Notifications
                    {notifications.length > 0 && (
                      <Badge className="bg-red-500 text-white">{notifications.length}</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {notifications.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">No new notifications</p>
                  ) : (
                    <div className="space-y-3">
                      {notifications.slice(0, 5).map(notif => (
                        <div key={notif.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                          <Bell className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-gray-900">{notif.title}</p>
                            <p className="text-sm text-gray-500">{notif.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tenants Tab */}
          <TabsContent value="tenants">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Tenants</CardTitle>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <Input
                        placeholder="Search tenants..."
                        className="pl-9 w-64"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Button
                      onClick={() => {
                        setSelectedTenant(null);
                        setShowTenantForm(true);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Tenant
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {filteredTenants.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No tenants found</p>
                    <Button
                      className="mt-4"
                      onClick={() => setShowTenantForm(true)}
                    >
                      Add Your First Tenant
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Name</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Contact</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Emirates ID</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Verification</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                          <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTenants.map(tenant => (
                          <tr key={tenant.id} className="border-b hover:bg-gray-50">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center">
                                  <span className="text-brand-500 font-semibold">
                                    {tenant.first_name?.[0]}{tenant.last_name?.[0]}
                                  </span>
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900">
                                    {tenant.first_name} {tenant.last_name}
                                  </p>
                                  <p className="text-sm text-gray-500">{tenant.occupation || 'Not specified'}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <p className="text-gray-900">{tenant.email}</p>
                              <p className="text-sm text-gray-500">{tenant.phone}</p>
                            </td>
                            <td className="py-3 px-4 text-gray-600">
                              {tenant.emirates_id || 'N/A'}
                            </td>
                            <td className="py-3 px-4">
                              {/* Verification Progress */}
                              {(() => {
                                const v = tenant.verification_status || {};
                                const verified = [v.emirates_id_verified, v.passport_verified, v.employment_verified].filter(Boolean).length;
                                const total = 3;
                                const percent = Math.round((verified / total) * 100);
                                
                                if (percent === 100) {
                                  return (
                                    <Badge className="bg-green-100 text-green-700">
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Verified
                                    </Badge>
                                  );
                                }
                                return (
                                  <div className="flex items-center gap-2">
                                    <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                      <div 
                                        className={`h-1.5 rounded-full ${percent > 50 ? 'bg-yellow-500' : 'bg-gray-400'}`}
                                        style={{ width: `${percent}%` }}
                                      />
                                    </div>
                                    <span className="text-xs text-gray-500">{percent}%</span>
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-4">
                              <Badge className={getStatusBadge(tenant.status)}>
                                {tenant.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {/* Verify Button - show for pending tenants */}
                                {tenant.status === 'pending' && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-yellow-600 border-yellow-300 hover:bg-yellow-50"
                                    onClick={() => {
                                      setSelectedTenant(tenant);
                                      setShowVerificationModal(true);
                                    }}
                                    data-testid="verify-tenant-btn"
                                  >
                                    <Shield className="w-4 h-4 mr-1" />
                                    Verify
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTenant(tenant);
                                    setShowTenantForm(true);
                                  }}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleDeleteTenant(tenant.id)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leases Tab */}
          <TabsContent value="leases">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Lease Agreements</CardTitle>
                  <Button onClick={() => setShowLeaseGenerator(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Lease
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {leases.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No leases found</p>
                    <Button
                      className="mt-4"
                      onClick={() => setShowLeaseGenerator(true)}
                    >
                      Create Your First Lease
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {leases.map(lease => (
                      <div
                        key={lease.id}
                        className="border rounded-lg p-4 hover:border-brand-300 transition-colors cursor-pointer"
                        onClick={() => {
                          setSelectedLease(lease);
                          setShowLeaseViewer(true);
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-brand-100 rounded-lg flex items-center justify-center">
                              <FileText className="w-6 h-6 text-brand-500" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {lease.tenant?.name || 'Unknown Tenant'}
                              </p>
                              <p className="text-sm text-gray-500">
                                {lease.property?.title || lease.property?.address || 'Property'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge className={getStatusBadge(lease.status)}>
                              {lease.status.replace('_', ' ')}
                            </Badge>
                            <p className="text-sm text-gray-500 mt-1">
                              AED {(lease.monthly_rent || 0).toLocaleString()}/month
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 flex items-center gap-6 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(lease.start_date)} - {formatDate(lease.end_date)}
                          </span>
                          {lease.landlord_signature && (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="w-4 h-4" />
                              Landlord Signed
                            </span>
                          )}
                          {lease.tenant_signature && (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="w-4 h-4" />
                              Tenant Signed
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Properties Tab */}
          <TabsContent value="properties">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Rental Properties</CardTitle>
                  <Link to="/list-property">
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Property
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {rentalProperties.length === 0 ? (
                  <div className="text-center py-12">
                    <Home className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No rental properties found</p>
                    <Link to="/list-property">
                      <Button className="mt-4">List a Rental Property</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {rentalProperties.map(property => (
                      <div key={property._id} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                        <img
                          src={property.images?.[0] || 'https://via.placeholder.com/300x200'}
                          alt={property.title}
                          className="w-full h-40 object-cover"
                        />
                        <div className="p-4">
                          <h3 className="font-semibold text-gray-900 truncate">{property.title}</h3>
                          <p className="text-sm text-gray-500">
                            {property.location?.area}, {property.location?.city}
                          </p>
                          <p className="text-lg font-bold text-brand-500 mt-2">
                            AED {(property.price || 0).toLocaleString()}/year
                          </p>
                          {property.current_lease ? (
                            <div className="mt-3 p-2 bg-green-50 rounded-lg">
                              <p className="text-sm text-green-700 font-medium">
                                Occupied: {property.current_lease.tenant_name}
                              </p>
                              <p className="text-xs text-green-600">
                                Until {formatDate(property.current_lease.end_date)}
                              </p>
                            </div>
                          ) : (
                            <div className="mt-3 p-2 bg-yellow-50 rounded-lg">
                              <p className="text-sm text-yellow-700 font-medium">Vacant</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modals */}
      {showTenantForm && (
        <TenantForm
          tenant={selectedTenant}
          isOpen={showTenantForm}
          onClose={() => {
            setShowTenantForm(false);
            setSelectedTenant(null);
          }}
          onSave={handleTenantSaved}
        />
      )}

      {showLeaseGenerator && (
        <LeaseGenerator
          isOpen={showLeaseGenerator}
          onClose={() => setShowLeaseGenerator(false)}
          onGenerated={handleLeaseGenerated}
          tenants={tenants}
          properties={rentalProperties}
        />
      )}

      {showLeaseViewer && selectedLease && (
        <LeaseViewer
          lease={selectedLease}
          isOpen={showLeaseViewer}
          onClose={() => {
            setShowLeaseViewer(false);
            setSelectedLease(null);
          }}
          onUpdate={() => fetchDashboardData()}
        />
      )}

      {/* Tenant Verification Modal */}
      <Dialog open={showVerificationModal} onOpenChange={setShowVerificationModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-yellow-600" />
              Tenant Verification
            </DialogTitle>
            <DialogDescription>
              Verify tenant documents before creating lease agreement
            </DialogDescription>
          </DialogHeader>
          
          {selectedTenant && (
            <div className="py-4">
              <div className="flex items-center gap-3 mb-6 p-3 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-brand-100 rounded-full flex items-center justify-center">
                  <span className="text-brand-600 font-semibold text-lg">
                    {selectedTenant.first_name?.[0]}{selectedTenant.last_name?.[0]}
                  </span>
                </div>
                <div>
                  <p className="font-medium">{selectedTenant.first_name} {selectedTenant.last_name}</p>
                  <p className="text-sm text-gray-500">{selectedTenant.email}</p>
                </div>
              </div>

              <div className="space-y-4">
                {/* Emirates ID Verification */}
                <div 
                  className={`flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                    verificationStatus.emirates_id_verified 
                      ? 'border-green-300 bg-green-50' 
                      : 'border-gray-200 hover:border-yellow-300'
                  }`}
                  onClick={() => setVerificationStatus(prev => ({
                    ...prev, 
                    emirates_id_verified: !prev.emirates_id_verified
                  }))}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      verificationStatus.emirates_id_verified ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      {verificationStatus.emirates_id_verified 
                        ? <CheckCircle className="w-5 h-5 text-green-600" />
                        : <FileText className="w-5 h-5 text-gray-400" />
                      }
                    </div>
                    <div>
                      <p className="font-medium">Emirates ID</p>
                      <p className="text-sm text-gray-500">Valid UAE Emirates ID card</p>
                    </div>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={verificationStatus.emirates_id_verified}
                    onChange={() => {}}
                    className="w-5 h-5 rounded border-gray-300"
                  />
                </div>

                {/* Passport Verification */}
                <div 
                  className={`flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                    verificationStatus.passport_verified 
                      ? 'border-green-300 bg-green-50' 
                      : 'border-gray-200 hover:border-yellow-300'
                  }`}
                  onClick={() => setVerificationStatus(prev => ({
                    ...prev, 
                    passport_verified: !prev.passport_verified
                  }))}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      verificationStatus.passport_verified ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      {verificationStatus.passport_verified 
                        ? <CheckCircle className="w-5 h-5 text-green-600" />
                        : <FileText className="w-5 h-5 text-gray-400" />
                      }
                    </div>
                    <div>
                      <p className="font-medium">Passport</p>
                      <p className="text-sm text-gray-500">Valid passport with visa</p>
                    </div>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={verificationStatus.passport_verified}
                    onChange={() => {}}
                    className="w-5 h-5 rounded border-gray-300"
                  />
                </div>

                {/* Employment Verification */}
                <div 
                  className={`flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                    verificationStatus.employment_verified 
                      ? 'border-green-300 bg-green-50' 
                      : 'border-gray-200 hover:border-yellow-300'
                  }`}
                  onClick={() => setVerificationStatus(prev => ({
                    ...prev, 
                    employment_verified: !prev.employment_verified
                  }))}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      verificationStatus.employment_verified ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      {verificationStatus.employment_verified 
                        ? <CheckCircle className="w-5 h-5 text-green-600" />
                        : <Building2 className="w-5 h-5 text-gray-400" />
                      }
                    </div>
                    <div>
                      <p className="font-medium">Employment Proof</p>
                      <p className="text-sm text-gray-500">Salary certificate or employment letter</p>
                    </div>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={verificationStatus.employment_verified}
                    onChange={() => {}}
                    className="w-5 h-5 rounded border-gray-300"
                  />
                </div>
              </div>

              {/* Progress */}
              <div className="mt-6 p-3 bg-gray-50 rounded-lg">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Verification Progress</span>
                  <span className="font-medium">
                    {[verificationStatus.emirates_id_verified, verificationStatus.passport_verified, verificationStatus.employment_verified].filter(Boolean).length}/3 Complete
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{ 
                      width: `${([verificationStatus.emirates_id_verified, verificationStatus.passport_verified, verificationStatus.employment_verified].filter(Boolean).length / 3) * 100}%` 
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVerificationModal(false)}>
              Cancel
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={async () => {
                try {
                  await api.put(`/property-management/tenants/${selectedTenant.id}/verification`, verificationStatus);
                  toast({ title: 'Verification Updated', description: 'Tenant verification status has been saved.' });
                  fetchDashboardData();
                  setShowVerificationModal(false);
                  setVerificationStatus({ emirates_id_verified: false, passport_verified: false, employment_verified: false });
                } catch (error) {
                  toast({ title: 'Error', description: 'Failed to update verification', variant: 'destructive' });
                }
              }}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Save Verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PropertyManagement;
