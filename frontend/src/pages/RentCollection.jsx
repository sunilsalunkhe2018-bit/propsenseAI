import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  FileText, 
  Clock, 
  AlertTriangle, 
  Plus, 
  Search,
  Filter,
  Download,
  Send,
  CheckCircle,
  XCircle,
  TrendingUp,
  Calendar,
  CreditCard,
  Receipt,
  Bell,
  BarChart3,
  Link2,
  Copy
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { SearchableSelect } from '../components/ui/searchable-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from '../hooks/use-toast';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const RentCollection = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tenants, setTenants] = useState([]);
  const [leases, setLeases] = useState([]);
  
  // Dialogs
  const [showCreateInvoice, setShowCreateInvoice] = useState(false);
  const [showRecordPayment, setShowRecordPayment] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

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
    fetchData();
  }, [statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invoicesRes, paymentsRes, statsRes, tenantsRes, leasesRes] = await Promise.all([
        fetch(`${API_URL}/api/rent-collection/invoices${statusFilter ? `?status=${statusFilter}` : ''}`, { credentials: 'include' }),
        fetch(`${API_URL}/api/rent-collection/payments`, { credentials: 'include' }),
        fetch(`${API_URL}/api/rent-collection/statistics`, { credentials: 'include' }),
        fetch(`${API_URL}/api/property-management/tenants`, { credentials: 'include' }),
        fetch(`${API_URL}/api/property-management/leases?status=active`, { credentials: 'include' })
      ]);

      if (invoicesRes.ok) setInvoices(await invoicesRes.json());
      if (paymentsRes.ok) setPayments(await paymentsRes.json());
      if (statsRes.ok) setStatistics(await statsRes.json());
      if (tenantsRes.ok) setTenants(await tenantsRes.json());
      if (leasesRes.ok) setLeases(await leasesRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load rent collection data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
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
          vat_rate: 0 // Residential rent is VAT exempt in UAE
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
        toast({
          title: 'Invoice Created',
          description: 'Rent invoice has been created successfully'
        });
        setShowCreateInvoice(false);
        setNewInvoice({
          lease_id: '',
          tenant_id: '',
          property_id: '',
          due_date: '',
          description: 'Monthly Rent',
          amount: '',
          notes: '',
          auto_send: false
        });
        fetchData();
      } else {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create invoice');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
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
        toast({
          title: 'Payment Recorded',
          description: 'Payment has been recorded successfully'
        });
        setShowRecordPayment(false);
        setNewPayment({
          invoice_id: '',
          amount: '',
          payment_method: 'bank_transfer',
          payment_date: new Date().toISOString().split('T')[0],
          reference_number: '',
          notes: ''
        });
        fetchData();
      } else {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to record payment');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleSendInvoice = async (invoiceId) => {
    try {
      const response = await fetch(`${API_URL}/api/rent-collection/invoices/${invoiceId}/send`, {
        method: 'POST',
        credentials: 'include'
      });

      if (response.ok) {
        toast({
          title: 'Invoice Sent',
          description: 'Invoice has been sent to the tenant'
        });
        fetchData();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send invoice',
        variant: 'destructive'
      });
    }
  };

  const copyPaymentLink = (invoiceId) => {
    const paymentUrl = `${window.location.origin}/pay/${invoiceId}`;
    navigator.clipboard.writeText(paymentUrl).then(() => {
      toast({
        title: 'Payment Link Copied!',
        description: 'Send this link to your tenant for online payment'
      });
    }).catch(() => {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive'
      });
    });
  };

  const handleDownloadReceipt = async (paymentId) => {
    try {
      const response = await fetch(`${API_URL}/api/rent-collection/payments/${paymentId}/receipt`, {
        credentials: 'include'
      });

      if (response.ok) {
        const receiptData = await response.json();
        // Open receipt in new window for printing
        const receiptWindow = window.open('', '_blank');
        receiptWindow.document.write(generateReceiptHTML(receiptData));
        receiptWindow.document.close();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to generate receipt',
        variant: 'destructive'
      });
    }
  };

  const generateReceiptHTML = (data) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt ${data.receipt_number}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #0ea5e9; }
          .receipt-number { color: #666; margin-top: 10px; }
          .details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
          .section { padding: 15px; background: #f9f9f9; border-radius: 8px; }
          .section-title { font-weight: bold; margin-bottom: 10px; color: #333; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
          th { background: #f1f5f9; }
          .total-row { font-weight: bold; font-size: 18px; }
          .footer { text-align: center; margin-top: 40px; color: #666; font-size: 12px; }
          .vat-info { background: #fef3c7; padding: 10px; border-radius: 4px; margin-top: 20px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">PropertySense</div>
          <h1>PAYMENT RECEIPT</h1>
          <div class="receipt-number">Receipt #: ${data.receipt_number}</div>
          <div>Date: ${new Date(data.payment_date).toLocaleDateString('en-AE', { dateStyle: 'long' })}</div>
        </div>
        
        <div class="details">
          <div class="section">
            <div class="section-title">FROM (Landlord)</div>
            <div>${data.landlord_name}</div>
            <div>${data.landlord_email || ''}</div>
            <div>${data.landlord_phone || ''}</div>
            ${data.vat_number ? `<div>TRN: ${data.vat_number}</div>` : ''}
          </div>
          <div class="section">
            <div class="section-title">TO (Tenant)</div>
            <div>${data.tenant_name}</div>
            <div>${data.tenant_email || ''}</div>
            <div>${data.tenant_phone || ''}</div>
          </div>
        </div>
        
        <div class="section">
          <div class="section-title">Property</div>
          <div>${data.property_address}</div>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Amount (AED)</th>
              <th>VAT</th>
              <th>Total (AED)</th>
            </tr>
          </thead>
          <tbody>
            ${data.line_items.map(item => `
              <tr>
                <td>${item.description}</td>
                <td>${item.amount.toLocaleString()}</td>
                <td>${item.vat_amount?.toLocaleString() || '0.00'}</td>
                <td>${item.total?.toLocaleString() || item.amount.toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3">Subtotal</td>
              <td>AED ${data.subtotal.toLocaleString()}</td>
            </tr>
            <tr>
              <td colspan="3">VAT (5%)</td>
              <td>AED ${data.vat_total.toLocaleString()}</td>
            </tr>
            <tr class="total-row">
              <td colspan="3">Amount Paid</td>
              <td>AED ${data.amount_paid.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
        
        <div class="section">
          <div class="section-title">Payment Details</div>
          <div>Payment Method: ${data.payment_method.replace('_', ' ').toUpperCase()}</div>
          <div>Invoice #: ${data.invoice_number}</div>
        </div>
        
        <div class="vat-info">
          <strong>VAT Compliance Note:</strong> Residential rent in UAE is exempt from VAT. 
          This receipt is generated for record-keeping purposes.
        </div>
        
        <div class="footer">
          <p>This is a computer-generated receipt and does not require a signature.</p>
          <p>Generated on ${new Date().toLocaleString('en-AE')}</p>
        </div>
        
        <script>window.print();</script>
      </body>
      </html>
    `;
  };

  const getStatusBadge = (status) => {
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

  const formatCurrency = (amount) => {
    return `AED ${(amount || 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}`;
  };

  const filteredInvoices = invoices.filter(inv => {
    if (!searchQuery) return true;
    const search = searchQuery.toLowerCase();
    return (
      inv.invoice_number?.toLowerCase().includes(search) ||
      inv.tenant?.name?.toLowerCase().includes(search) ||
      inv.property?.title?.toLowerCase().includes(search)
    );
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading rent collection data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <DollarSign className="w-7 h-7 text-brand-500" />
                Rent Collection
              </h1>
              <p className="text-gray-600 mt-1">Manage invoices, payments, and track collections</p>
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline"
                onClick={() => {
                  setSelectedInvoice(null);
                  setShowRecordPayment(true);
                }}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Record Payment
              </Button>
              <Button 
                className="bg-brand-500 hover:bg-brand-600 text-white"
                onClick={() => setShowCreateInvoice(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Invoice
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        {statistics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Collected</p>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(statistics.total_collected)}
                    </p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Collection rate: {statistics.collection_rate}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Outstanding</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {formatCurrency(statistics.total_outstanding)}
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

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Overdue</p>
                    <p className="text-2xl font-bold text-red-600">
                      {formatCurrency(statistics.overdue_amount)}
                    </p>
                  </div>
                  <div className="p-3 bg-red-100 rounded-full">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {statistics.overdue_count} overdue invoices
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Due Soon</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {formatCurrency(statistics.upcoming_due)}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Next 30 days
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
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

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Monthly Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-brand-500" />
                    Collection Trend
                  </CardTitle>
                  <CardDescription>Last 12 months performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {statistics?.monthly_breakdown?.slice(-6).map((month, idx) => (
                      <div key={idx} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{month.month_name}</span>
                          <span className="font-medium">{formatCurrency(month.collected)}</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div 
                            className="bg-brand-500 h-2 rounded-full transition-all"
                            style={{ 
                              width: `${month.invoiced > 0 ? (month.collected / month.invoiced * 100) : 0}%` 
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-brand-500" />
                    Recent Activity
                  </CardTitle>
                  <CardDescription>Latest payments and invoices</CardDescription>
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
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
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
                      value={statusFilter}
                      onValueChange={setStatusFilter}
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
                            <Badge className={getStatusBadge(invoice.status)}>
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
                        <th className="text-center py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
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
                          <td className="py-3 px-4 text-center">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleDownloadReceipt(payment.id)}
                              title="Download Receipt"
                            >
                              <Receipt className="w-4 h-4" />
                            </Button>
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
      </div>

      {/* Create Invoice Dialog */}
      <Dialog open={showCreateInvoice} onOpenChange={setShowCreateInvoice}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Rent Invoice</DialogTitle>
            <DialogDescription>
              Generate a new rent invoice for a tenant
            </DialogDescription>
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
            <Button variant="outline" onClick={() => setShowCreateInvoice(false)}>
              Cancel
            </Button>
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
            <DialogDescription>
              Record a rent payment received from tenant
            </DialogDescription>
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

export default RentCollection;
