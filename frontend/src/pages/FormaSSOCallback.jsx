import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, Loader2, CheckCircle, XCircle } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function FormaSSOCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing'); // processing, success, error
  const [error, setError] = useState('');

  useEffect(() => {
    const handleSSO = async () => {
      const token = searchParams.get('token');
      const role = searchParams.get('role') || 'forma_broker';

      if (!token) {
        setStatus('error');
        setError('No SSO token provided');
        setTimeout(() => navigate('/forma/login'), 2000);
        return;
      }

      try {
        // Validate the SSO token and get a session
        const response = await fetch(`${API_URL}/api/sso/validate-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sso_token: token, target_role: role }),
        });

        if (response.ok) {
          const data = await response.json();
          
          // Store the Form A session
          localStorage.setItem('forma_token', data.access_token);
          localStorage.setItem('forma_user', JSON.stringify(data.user));
          localStorage.setItem('forma_role', data.role);
          
          // Store flag indicating user came from PropertySense
          if (data.from_propertysense) {
            localStorage.setItem('forma_from_propertysense', 'true');
          }

          setStatus('success');
          
          // Redirect based on role
          setTimeout(() => {
            if (data.role === 'forma_owner') {
              navigate('/forma/owner/dashboard');
            } else {
              navigate('/forma/dashboard');
            }
          }, 1000);
        } else {
          const errorData = await response.json();
          setStatus('error');
          setError(errorData.detail || 'SSO authentication failed');
          setTimeout(() => navigate('/forma/login'), 2000);
        }
      } catch (err) {
        setStatus('error');
        setError('Connection error. Please try again.');
        setTimeout(() => navigate('/forma/login'), 2000);
      }
    };

    handleSSO();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center">
            <FileText className="w-8 h-8 text-white" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-white mb-2">Form A Dubai</h1>
        
        {/* Status Display */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 mt-6">
          {status === 'processing' && (
            <>
              <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mx-auto mb-4" />
              <p className="text-slate-300 text-lg">Authenticating...</p>
              <p className="text-slate-500 text-sm mt-2">Connecting to Form A Dubai</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
              <p className="text-white text-lg font-medium">Authentication Successful!</p>
              <p className="text-slate-400 text-sm mt-2">Redirecting to dashboard...</p>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <p className="text-white text-lg font-medium">Authentication Failed</p>
              <p className="text-red-400 text-sm mt-2">{error}</p>
              <p className="text-slate-500 text-sm mt-4">Redirecting to login...</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
