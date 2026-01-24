import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, Mail, Lock, User, Phone, Building, ArrowLeft, ExternalLink } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { brokerRegister, brokerLogin } from '../../utils/formaApi';
import { toast } from 'sonner';

const PS_URL = process.env.REACT_APP_BACKEND_URL;

export default function FormaAuth({ mode = 'login' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isLogin, setIsLogin] = useState(mode === 'login');
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    company_name: '',
    rera_license: '',
  });

  // Check if already authenticated
  useEffect(() => {
    const token = localStorage.getItem('forma_token');
    if (token) {
      navigate('/forma/dashboard');
    }
    
    // Show error message if redirected from SSO failure
    const ssoError = searchParams.get('sso_error');
    if (ssoError) {
      toast.error('SSO authentication failed. Please sign in manually.');
    }
  }, [navigate, searchParams]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const result = await brokerLogin(formData.email, formData.password);
        localStorage.setItem('forma_token', result.access_token);
        localStorage.setItem('forma_broker', JSON.stringify(result.broker));
        toast.success('Welcome back!');
        navigate('/forma/dashboard');
      } else {
        const result = await brokerRegister(formData);
        localStorage.setItem('forma_token', result.access_token);
        localStorage.setItem('forma_broker', JSON.stringify(result.broker));
        toast.success('Account created successfully!');
        navigate('/forma/dashboard');
      }
    } catch (error) {
      toast.error(error.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  // Handle SSO login via PropertySense
  const handleSSOLogin = () => {
    // Redirect to PropertySense login with return URL
    const returnUrl = `${window.location.origin}/forma/sso-callback`;
    window.location.href = `${PS_URL}?sso_return=${encodeURIComponent(returnUrl)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Back Link */}
        <Link to="/forma" className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Form A Dubai</h1>
            <p className="text-slate-400 text-sm">Broker Portal</p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-slate-400">
              {isLogin ? 'Sign in to manage your Form A applications' : 'Start managing your Form A applications'}
            </p>
          </div>

          {/* SSO Button - PropertySense Login */}
          {isLogin && (
            <div className="mb-6">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  // Redirect to home page where they can login via PropertySense
                  window.location.href = '/login?redirect=/forma';
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-brand-500/20 border border-brand-500/30 rounded-lg text-brand-400 hover:bg-brand-500/30 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Sign in with PropertySense
              </a>
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-600"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-slate-800/50 text-slate-500">or continue with email</span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div>
                  <Label htmlFor="name" className="text-slate-300">Full Name</Label>
                  <div className="relative mt-1">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                      placeholder="Your full name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="phone" className="text-slate-300">Phone Number</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                      placeholder="+971 50 123 4567"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="company_name" className="text-slate-300">Company Name (Optional)</Label>
                  <div className="relative mt-1">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="company_name"
                      name="company_name"
                      type="text"
                      value={formData.company_name}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                      placeholder="Your brokerage company"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="rera_license" className="text-slate-300">RERA License (Optional)</Label>
                  <Input
                    id="rera_license"
                    name="rera_license"
                    type="text"
                    value={formData.rera_license}
                    onChange={handleChange}
                    className="bg-slate-900/50 border-slate-600 text-white mt-1"
                    placeholder="BRN-XXXXX"
                  />
                </div>
              </>
            )}

            <div>
              <Label htmlFor="email" className="text-slate-300">Email Address</Label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password" className="text-slate-300">Password</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-6"
              disabled={loading}
            >
              {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-emerald-400 hover:text-emerald-300 text-sm"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>

        {/* Owner Portal Link */}
        <div className="mt-6 text-center">
          <p className="text-slate-500 text-sm">
            Are you a property owner?{' '}
            <Link to="/forma/owner/login" className="text-emerald-400 hover:text-emerald-300">
              Access Owner Portal
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
