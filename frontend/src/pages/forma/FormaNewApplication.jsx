import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FileText, ArrowLeft, ArrowRight, Building, User, 
  DollarSign, Calendar, Save, CheckCircle, CreditCard, Loader2
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { createApplication } from '../../utils/formaApi';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function FormaNewApplication() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // 0 = payment, 1-3 = form steps
  const [loading, setLoading] = useState(false);
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [paymentSessionId, setPaymentSessionId] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [checkingPayment, setCheckingPayment] = useState(true);
  
  const [formData, setFormData] = useState({
    // Property Details
    title_deed_number: '',
    title_deed_year: '',
    property_type: 'Apartment',
    property_number: '',
    building_number: '',
    building_name: '',
    floor_number: '',
    plot_number: '',
    size_sqm: '',
    is_freehold: true,
    num_car_parks: 0,
    // Owner Details
    owner_full_name: '',
    owner_email: '',
    owner_phone: '',
    owner_emirates_id: '',
    owner_verification_type: 'emirates_id',
    seller_type: 'owner'
  });

  useEffect(() => {
    const token = localStorage.getItem('forma_token');
    if (!token) {
      navigate('/forma/login');
      return;
    }
    
    // Check if there's a valid payment session
    checkExistingPayment();
    // Load pricing
    loadPricing();
  }, [navigate]);

  const checkExistingPayment = async () => {
    setCheckingPayment(true);
    const sessionId = localStorage.getItem('forma_payment_session');
    
    if (sessionId) {
      try {
        const token = localStorage.getItem('forma_token');
        const response = await fetch(`${API_URL}/api/forma/payments/verify/${sessionId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          setPaymentVerified(true);
          setPaymentSessionId(sessionId);
          setStep(1); // Skip payment step
        } else {
          localStorage.removeItem('forma_payment_session');
        }
      } catch (error) {
        console.error('Payment verification error:', error);
        localStorage.removeItem('forma_payment_session');
      }
    }
    setCheckingPayment(false);
  };

  const loadPricing = async () => {
    try {
      const response = await fetch(`${API_URL}/api/forma/payments/pricing`);
      if (response.ok) {
        const data = await response.json();
        setPricing(data);
      }
    } catch (error) {
      console.error('Failed to load pricing:', error);
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('forma_token');
      const broker = JSON.parse(localStorage.getItem('forma_user') || '{}');
      
      const response = await fetch(`${API_URL}/api/forma/payments/initiate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          origin_url: window.location.origin,
          application_type: 'forma_application',
          metadata: {
            broker_email: broker.email,
            broker_name: broker.name
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to initiate payment');
      }

      const data = await response.json();
      
      // Redirect to Stripe checkout
      window.location.href = data.checkout_url;
    } catch (error) {
      toast.error(error.message || 'Payment initiation failed');
      setLoading(false);
    }
  };

  const handleMockPayment = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('forma_token');
      
      const response = await fetch(`${API_URL}/api/forma/payments/mock-payment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to create mock payment');
      }

      const data = await response.json();
      
      // Store mock session and proceed
      localStorage.setItem('forma_payment_session', data.session_id);
      setPaymentVerified(true);
      setPaymentSessionId(data.session_id);
      setStep(1);
      toast.success('Test payment successful! You can now create an application.');
    } catch (error) {
      toast.error(error.message || 'Mock payment failed');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const applicationData = {
        property_details: {
          title_deed_number: formData.title_deed_number,
          title_deed_year: formData.title_deed_year,
          property_type: formData.property_type,
          property_number: formData.property_number,
          building_number: formData.building_number,
          building_name: formData.building_name,
          floor_number: formData.floor_number,
          plot_number: formData.plot_number,
          size_sqm: parseFloat(formData.size_sqm) || null,
          is_freehold: formData.is_freehold,
          num_car_parks: parseInt(formData.num_car_parks) || 0,
        },
        owner_details: {
          full_name: formData.owner_full_name,
          email: formData.owner_email,
          phone: formData.owner_phone,
          emirates_id: formData.owner_emirates_id,
          verification_type: formData.owner_verification_type,
        },
        seller_type: formData.seller_type,
        payment_session_id: paymentSessionId
      };

      const result = await createApplication(applicationData);
      
      // Mark payment as used
      if (paymentSessionId) {
        const token = localStorage.getItem('forma_token');
        await fetch(`${API_URL}/api/forma/payments/mark-used/${paymentSessionId}?application_id=${result.application_id}`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        localStorage.removeItem('forma_payment_session');
      }
      
      toast.success('Application created successfully!');
      navigate(`/forma/application/${result.application_id}`);
    } catch (error) {
      toast.error(error.message || 'Failed to create application');
    } finally {
      setLoading(false);
    }
  };

  const propertyTypes = ['Apartment', 'Villa', 'Townhouse', 'Penthouse', 'Office', 'Retail', 'Warehouse', 'Land'];

  const steps = [
    { num: 0, title: 'Payment', icon: <CreditCard className="w-5 h-5" /> },
    { num: 1, title: 'Property Details', icon: <Building className="w-5 h-5" /> },
    { num: 2, title: 'Owner Information', icon: <User className="w-5 h-5" /> },
    { num: 3, title: 'Review & Submit', icon: <CheckCircle className="w-5 h-5" /> },
  ];

  if (checkingPayment) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/forma/dashboard" className="text-slate-400 hover:text-white">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">New Application</h1>
                <p className="text-slate-400 text-sm">Create Form A application</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-slate-800/50 border-b border-slate-700">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {steps.map((s, index) => (
              <div key={s.num} className="flex items-center">
                <div className={`flex items-center gap-3 ${step >= s.num ? 'text-emerald-400' : 'text-slate-500'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                    step >= s.num ? 'border-emerald-400 bg-emerald-400/10' : 'border-slate-600 bg-slate-800'
                  }`}>
                    {s.icon}
                  </div>
                  <span className="font-medium hidden sm:block">{s.title}</span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 md:w-32 h-0.5 mx-4 ${step > s.num ? 'bg-emerald-400' : 'bg-slate-700'}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <form onSubmit={handleSubmit}>
          {/* Step 0: Payment */}
          {step === 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 md:p-8">
              <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
                <CreditCard className="w-6 h-6 text-emerald-400" />
                Application Fee
              </h2>

              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-500/10 rounded-full mb-6">
                  <CreditCard className="w-10 h-10 text-emerald-400" />
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-2">
                  {pricing?.currency?.toUpperCase() || 'AED'} {pricing?.amount?.toFixed(2) || '50.00'}
                </h3>
                <p className="text-slate-400 mb-6">
                  {pricing?.description || 'One-time fee for creating a Form A application'}
                </p>

                <div className="bg-slate-900/50 rounded-lg p-4 mb-6 text-left max-w-md mx-auto">
                  <h4 className="text-white font-medium mb-3">What's included:</h4>
                  <ul className="space-y-2 text-slate-400 text-sm">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      Complete Form A application creation
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      NOC document generation
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      Owner portal access & e-signatures
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      WhatsApp notifications to owner
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      DLD submission guidance
                    </li>
                  </ul>
                </div>

                <Button 
                  type="button"
                  onClick={handlePayment}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-6 text-lg"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5 mr-2" />
                      Pay {pricing?.currency?.toUpperCase() || 'AED'} {pricing?.amount?.toFixed(2) || '50.00'}
                    </>
                  )}
                </Button>

                <p className="text-slate-500 text-xs mt-4">
                  Secure payment powered by Stripe
                </p>

                {/* Test Mode Button */}
                <div className="mt-8 pt-6 border-t border-slate-700">
                  <p className="text-yellow-500 text-sm mb-3">🧪 Testing Mode</p>
                  <Button 
                    type="button"
                    onClick={handleMockPayment}
                    variant="outline"
                    className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
                    disabled={loading}
                  >
                    Skip Payment (Test Mode)
                  </Button>
                  <p className="text-slate-600 text-xs mt-2">
                    Use this to test the full flow without real payment
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Property Details */}
          {step === 1 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 md:p-8">
              <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
                <Building className="w-6 h-6 text-emerald-400" />
                Property Details
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-slate-300">Title Deed Number *</Label>
                  <Input
                    name="title_deed_number"
                    value={formData.title_deed_number}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="Enter title deed number"
                    required
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Title Deed Year *</Label>
                  <Input
                    name="title_deed_year"
                    value={formData.title_deed_year}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="e.g., 2023"
                    required
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Property Type *</Label>
                  <select
                    name="property_type"
                    value={formData.property_type}
                    onChange={handleChange}
                    className="w-full mt-1 bg-slate-900/50 border border-slate-600 text-white rounded-lg px-4 py-2"
                  >
                    {propertyTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-slate-300">Building Name</Label>
                  <Input
                    name="building_name"
                    value={formData.building_name}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="e.g., Burj Vista"
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Property Number</Label>
                  <Input
                    name="property_number"
                    value={formData.property_number}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="Unit/Property number"
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Floor Number</Label>
                  <Input
                    name="floor_number"
                    value={formData.floor_number}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="e.g., 15"
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Size (Sq.M)</Label>
                  <Input
                    name="size_sqm"
                    type="number"
                    value={formData.size_sqm}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="e.g., 150"
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Number of Car Parks</Label>
                  <Input
                    name="num_car_parks"
                    type="number"
                    value={formData.num_car_parks}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    min="0"
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Plot Number</Label>
                  <Input
                    name="plot_number"
                    value={formData.plot_number}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="Plot number"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_freehold"
                    name="is_freehold"
                    checked={formData.is_freehold}
                    onChange={handleChange}
                    className="w-5 h-5 rounded border-slate-600 bg-slate-900/50 text-emerald-500"
                  />
                  <Label htmlFor="is_freehold" className="text-slate-300">Freehold Property</Label>
                </div>
              </div>

              <div className="flex justify-end mt-8">
                <Button 
                  type="button" 
                  onClick={() => setStep(2)}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white"
                >
                  Next: Owner Details
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Owner Details */}
          {step === 2 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 md:p-8">
              <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
                <User className="w-6 h-6 text-emerald-400" />
                Owner Information
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-slate-300">Seller Type *</Label>
                  <select
                    name="seller_type"
                    value={formData.seller_type}
                    onChange={handleChange}
                    className="w-full mt-1 bg-slate-900/50 border border-slate-600 text-white rounded-lg px-4 py-2"
                  >
                    <option value="owner">Individual Owner</option>
                    <option value="company">Company</option>
                  </select>
                </div>

                <div>
                  <Label className="text-slate-300">Full Name *</Label>
                  <Input
                    name="owner_full_name"
                    value={formData.owner_full_name}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="Owner's full name"
                    required
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Email *</Label>
                  <Input
                    name="owner_email"
                    type="email"
                    value={formData.owner_email}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="owner@example.com"
                    required
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Phone *</Label>
                  <Input
                    name="owner_phone"
                    value={formData.owner_phone}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="+971 50 123 4567"
                    required
                  />
                </div>

                <div>
                  <Label className="text-slate-300">Verification Type</Label>
                  <select
                    name="owner_verification_type"
                    value={formData.owner_verification_type}
                    onChange={handleChange}
                    className="w-full mt-1 bg-slate-900/50 border border-slate-600 text-white rounded-lg px-4 py-2"
                  >
                    <option value="emirates_id">Emirates ID</option>
                    <option value="passport">Passport</option>
                    <option value="date_of_birth">Date of Birth</option>
                  </select>
                </div>

                <div>
                  <Label className="text-slate-300">Emirates ID / Passport Number</Label>
                  <Input
                    name="owner_emirates_id"
                    value={formData.owner_emirates_id}
                    onChange={handleChange}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                    placeholder="784-XXXX-XXXXXXX-X"
                  />
                </div>
              </div>

              <div className="flex justify-between mt-8">
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="border-slate-600 text-slate-300"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button 
                  type="button" 
                  onClick={() => setStep(3)}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white"
                >
                  Next: Review
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {step === 3 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 md:p-8">
              <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-emerald-400" />
                Review & Submit
              </h2>

              <div className="space-y-6">
                {/* Property Summary */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                    <Building className="w-4 h-4 text-emerald-400" />
                    Property Details
                  </h3>
                  <div className="grid md:grid-cols-2 gap-3 text-sm">
                    <div><span className="text-slate-500">Title Deed:</span> <span className="text-slate-300">{formData.title_deed_number} ({formData.title_deed_year})</span></div>
                    <div><span className="text-slate-500">Type:</span> <span className="text-slate-300">{formData.property_type}</span></div>
                    <div><span className="text-slate-500">Building:</span> <span className="text-slate-300">{formData.building_name || 'N/A'}</span></div>
                    <div><span className="text-slate-500">Unit:</span> <span className="text-slate-300">{formData.property_number || 'N/A'}</span></div>
                    <div><span className="text-slate-500">Floor:</span> <span className="text-slate-300">{formData.floor_number || 'N/A'}</span></div>
                    <div><span className="text-slate-500">Size:</span> <span className="text-slate-300">{formData.size_sqm ? `${formData.size_sqm} sqm` : 'N/A'}</span></div>
                    <div><span className="text-slate-500">Freehold:</span> <span className="text-slate-300">{formData.is_freehold ? 'Yes' : 'No'}</span></div>
                    <div><span className="text-slate-500">Car Parks:</span> <span className="text-slate-300">{formData.num_car_parks}</span></div>
                  </div>
                </div>

                {/* Owner Summary */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-400" />
                    Owner Information
                  </h3>
                  <div className="grid md:grid-cols-2 gap-3 text-sm">
                    <div><span className="text-slate-500">Name:</span> <span className="text-slate-300">{formData.owner_full_name}</span></div>
                    <div><span className="text-slate-500">Email:</span> <span className="text-slate-300">{formData.owner_email}</span></div>
                    <div><span className="text-slate-500">Phone:</span> <span className="text-slate-300">{formData.owner_phone}</span></div>
                    <div><span className="text-slate-500">ID:</span> <span className="text-slate-300">{formData.owner_emirates_id || 'N/A'}</span></div>
                    <div><span className="text-slate-500">Seller Type:</span> <span className="text-slate-300">{formData.seller_type === 'owner' ? 'Individual' : 'Company'}</span></div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between mt-8">
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => setStep(2)}
                  className="border-slate-600 text-slate-300"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button 
                  type="submit" 
                  className="bg-emerald-500 hover:bg-emerald-600 text-white"
                  disabled={loading}
                >
                  {loading ? 'Creating...' : 'Create Application'}
                  <Save className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
