import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, CheckCircle, XCircle, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function FormaPaymentSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('checking'); // checking, success, failed
  const [paymentData, setPaymentData] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const maxAttempts = 10;

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (!sessionId) {
      setStatus('failed');
      return;
    }

    // Poll payment status
    checkPaymentStatus(sessionId);
  }, [searchParams]);

  const checkPaymentStatus = async (sessionId) => {
    if (attempts >= maxAttempts) {
      setStatus('failed');
      toast.error('Payment verification timed out. Please contact support.');
      return;
    }

    try {
      const token = localStorage.getItem('forma_token');
      const response = await fetch(`${API_URL}/api/forma/payments/status/${sessionId}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });

      if (!response.ok) {
        throw new Error('Failed to check payment status');
      }

      const data = await response.json();
      setPaymentData(data);

      if (data.payment_status === 'paid') {
        setStatus('success');
        // Store session_id for application creation
        localStorage.setItem('forma_payment_session', sessionId);
        toast.success('Payment successful!');
      } else if (data.status === 'expired') {
        setStatus('failed');
        toast.error('Payment session expired');
      } else {
        // Continue polling
        setAttempts(prev => prev + 1);
        setTimeout(() => checkPaymentStatus(sessionId), 2000);
      }
    } catch (error) {
      console.error('Payment check error:', error);
      setAttempts(prev => prev + 1);
      setTimeout(() => checkPaymentStatus(sessionId), 2000);
    }
  };

  const handleContinue = () => {
    navigate('/forma/new');
  };

  const handleRetry = () => {
    navigate('/forma/new');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center">
            <FileText className="w-8 h-8 text-white" />
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
          {status === 'checking' && (
            <>
              <Loader2 className="w-16 h-16 text-emerald-400 animate-spin mx-auto mb-6" />
              <h1 className="text-2xl font-bold text-white mb-2">Verifying Payment</h1>
              <p className="text-slate-400 mb-4">Please wait while we confirm your payment...</p>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div 
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${(attempts / maxAttempts) * 100}%` }}
                />
              </div>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-12 h-12 text-emerald-400" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">Payment Successful!</h1>
              <p className="text-slate-400 mb-6">
                Your payment of {paymentData?.currency?.toUpperCase()} {paymentData?.amount?.toFixed(2)} has been received.
              </p>
              
              <div className="bg-slate-900/50 rounded-lg p-4 mb-6">
                <p className="text-slate-500 text-sm">Transaction ID</p>
                <p className="text-white font-mono text-sm">{searchParams.get('session_id')?.slice(0, 24)}...</p>
              </div>

              <Button 
                onClick={handleContinue}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-6"
              >
                Continue to Create Application
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </>
          )}

          {status === 'failed' && (
            <>
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="w-12 h-12 text-red-400" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">Payment Failed</h1>
              <p className="text-slate-400 mb-6">
                We couldn't verify your payment. This could be due to cancellation or a technical issue.
              </p>

              <Button 
                onClick={handleRetry}
                className="w-full bg-slate-600 hover:bg-slate-500 text-white py-6"
              >
                Try Again
              </Button>
            </>
          )}
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          Having issues? Contact support@formadubai.com
        </p>
      </div>
    </div>
  );
}
