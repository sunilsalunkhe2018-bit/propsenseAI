import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { 
  CreditCard, 
  CheckCircle, 
  XCircle, 
  Loader2,
  FileText,
  Calendar,
  DollarSign,
  Building2,
  AlertCircle
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { toast } from '../hooks/use-toast';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const TenantPayment = () => {
  const { invoiceId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);
  
  // Check if returning from Stripe
  const sessionId = searchParams.get('session_id');
  const isSuccess = window.location.pathname.includes('/success');

  useEffect(() => {
    if (sessionId && isSuccess) {
      // Returning from successful Stripe payment
      pollPaymentStatus(sessionId);
    } else if (invoiceId) {
      fetchInvoice();
    }
  }, [invoiceId, sessionId, isSuccess]);

  const fetchInvoice = async () => {
    try {
      const response = await fetch(`${API_URL}/api/tenant-payments/invoice/${invoiceId}`);
      
      if (response.ok) {
        const data = await response.json();
        setInvoice(data);
      } else {
        const error = await response.json();
        toast({
          title: 'Error',
          description: error.detail || 'Invoice not found',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error fetching invoice:', error);
      toast({
        title: 'Error',
        description: 'Failed to load invoice',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const pollPaymentStatus = async (sessionId, attempts = 0) => {
    const maxAttempts = 10;
    const pollInterval = 2000;

    if (attempts >= maxAttempts) {
      setPaymentStatus('timeout');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/tenant-payments/checkout/status/${sessionId}`);
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.payment_status === 'paid') {
          setPaymentStatus('success');
          setLoading(false);
          return;
        } else if (data.status === 'expired') {
          setPaymentStatus('expired');
          setLoading(false);
          return;
        }
        
        // Continue polling
        setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
    }
  };

  const handlePayNow = async () => {
    setProcessing(true);
    
    try {
      const originUrl = window.location.origin;
      
      const response = await fetch(`${API_URL}/api/tenant-payments/checkout/${invoiceId}?origin_url=${encodeURIComponent(originUrl)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        // Redirect to Stripe Checkout
        window.location.href = data.checkout_url;
      } else {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create checkout');
      }
    } catch (error) {
      toast({
        title: 'Payment Error',
        description: error.message,
        variant: 'destructive'
      });
      setProcessing(false);
    }
  };

  const formatCurrency = (amount) => {
    return `AED ${(amount || 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}`;
  };

  // Success page after payment
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            {paymentStatus === 'success' ? (
              <>
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
                <p className="text-gray-600 mb-6">
                  Your rent payment has been processed successfully. A receipt has been sent to your email.
                </p>
                <Button 
                  className="bg-brand-500 hover:bg-brand-600 text-white"
                  onClick={() => navigate('/')}
                >
                  Back to Home
                </Button>
              </>
            ) : paymentStatus === 'expired' || paymentStatus === 'timeout' ? (
              <>
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <XCircle className="w-10 h-10 text-red-600" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Issue</h1>
                <p className="text-gray-600 mb-6">
                  There was an issue processing your payment. Please try again or contact support.
                </p>
                <Button 
                  variant="outline"
                  onClick={() => window.history.back()}
                >
                  Try Again
                </Button>
              </>
            ) : (
              <>
                <Loader2 className="w-12 h-12 text-brand-500 animate-spin mx-auto mb-6" />
                <h1 className="text-xl font-bold text-gray-900 mb-2">Processing Payment...</h1>
                <p className="text-gray-600">Please wait while we confirm your payment.</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  // Invoice not found
  if (!invoice) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-10 h-10 text-gray-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Invoice Not Found</h1>
            <p className="text-gray-600">
              The invoice you're looking for doesn't exist or has been removed.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Invoice already paid
  if (!invoice.can_pay) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Already Paid</h1>
            <p className="text-gray-600 mb-4">
              This invoice has already been paid. Thank you!
            </p>
            <p className="text-sm text-gray-500">
              Invoice: {invoice.invoice_number}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main payment page
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pay Rent Online</h1>
          <p className="text-gray-600">Secure payment powered by Stripe</p>
        </div>

        {/* Invoice Details Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">{invoice.invoice_number}</CardTitle>
                <CardDescription>Rent Invoice</CardDescription>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                invoice.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {invoice.status === 'overdue' ? 'Overdue' : 'Due'}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-gray-600">
              <Building2 className="w-5 h-5 text-gray-400" />
              <span>{invoice.tenant_name}</span>
            </div>
            
            <div className="flex items-center gap-3 text-gray-600">
              <Calendar className="w-5 h-5 text-gray-400" />
              <span>Due: {new Date(invoice.due_date).toLocaleDateString('en-AE', { dateStyle: 'long' })}</span>
            </div>

            <div className="border-t border-gray-200 pt-4">
              <h4 className="font-medium text-gray-900 mb-3">Invoice Details</h4>
              {invoice.line_items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm py-2">
                  <span className="text-gray-600">{item.description}</span>
                  <span className="font-medium">{formatCurrency(item.amount)}</span>
                </div>
              ))}
              {invoice.line_items.some(item => item.vat_amount > 0) && (
                <div className="flex justify-between text-sm py-2 text-gray-500">
                  <span>VAT (5%)</span>
                  <span>{formatCurrency(invoice.line_items.reduce((sum, item) => sum + (item.vat_amount || 0), 0))}</span>
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex justify-between items-center">
                <span className="text-lg font-medium text-gray-900">Amount Due</span>
                <span className="text-2xl font-bold text-brand-600">
                  {formatCurrency(invoice.balance_due)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Button */}
        <Button
          className="w-full h-14 text-lg bg-brand-500 hover:bg-brand-600 text-white"
          onClick={handlePayNow}
          disabled={processing}
        >
          {processing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5 mr-2" />
              Pay {formatCurrency(invoice.balance_due)}
            </>
          )}
        </Button>

        {/* Security Note */}
        <div className="mt-6 flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Secure Payment</p>
            <p>Your payment is processed securely by Stripe. We never store your card details.</p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-gray-500 mt-8">
          Powered by PropertySense
        </p>
      </div>
    </div>
  );
};

export default TenantPayment;
