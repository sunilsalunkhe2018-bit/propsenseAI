import React, { useState } from 'react';
import {
  X,
  FileText,
  Calendar,
  DollarSign,
  Home,
  User,
  Sparkles,
  Loader2,
  Check,
  Zap,
  Car,
  Droplets,
  Dog
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';

const LeaseGenerator = ({ isOpen, onClose, onGenerated, tenants, properties }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    property_id: '',
    tenant_id: '',
    start_date: '',
    end_date: '',
    monthly_rent: '',
    security_deposit: '',
    payment_day: 1,
    utilities_included: [],
    pets_allowed: false,
    parking_included: false,
    furnished: false,
    custom_terms: ''
  });

  const utilityOptions = [
    { id: 'water', label: 'Water', icon: Droplets },
    { id: 'electricity', label: 'Electricity', icon: Zap },
    { id: 'internet', label: 'Internet', icon: null },
    { id: 'gas', label: 'Gas', icon: null },
    { id: 'ac', label: 'AC Maintenance', icon: null }
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUtilityToggle = (utilityId) => {
    setFormData(prev => ({
      ...prev,
      utilities_included: prev.utilities_included.includes(utilityId)
        ? prev.utilities_included.filter(u => u !== utilityId)
        : [...prev.utilities_included, utilityId]
    }));
  };

  const validateStep1 = () => {
    if (!formData.property_id || !formData.tenant_id) {
      toast({
        title: 'Missing selection',
        description: 'Please select both a property and a tenant',
        variant: 'destructive'
      });
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.start_date || !formData.end_date || !formData.monthly_rent || !formData.security_deposit) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required lease terms',
        variant: 'destructive'
      });
      return false;
    }
    
    if (new Date(formData.end_date) <= new Date(formData.start_date)) {
      toast({
        title: 'Invalid dates',
        description: 'End date must be after start date',
        variant: 'destructive'
      });
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleGenerateLease = async () => {
    setLoading(true);
    try {
      const payload = {
        ...formData,
        monthly_rent: parseFloat(formData.monthly_rent),
        security_deposit: parseFloat(formData.security_deposit),
        payment_day: parseInt(formData.payment_day)
      };

      const response = await api.post('/property-management/leases/generate', payload);
      
      toast({
        title: 'Lease Generated!',
        description: 'AI has created your lease agreement successfully.'
      });
      
      onGenerated(response.data.lease);
    } catch (error) {
      console.error('Lease generation error:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to generate lease',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const selectedProperty = properties.find(p => p._id === formData.property_id);
  const selectedTenant = tenants.find(t => t.id === formData.tenant_id);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-bold">AI Lease Generator</h2>
              <p className="text-sm text-indigo-100">Step {step} of 3</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-2 bg-gray-100">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Select Property & Tenant */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Home className="w-5 h-5 text-indigo-600" />
                  Select Property
                </h3>
                {properties.length === 0 ? (
                  <p className="text-gray-500 p-4 bg-gray-50 rounded-lg">No rental properties available. Please list a rental property first.</p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {properties.map(property => (
                      <div
                        key={property._id}
                        onClick={() => setFormData(prev => ({ ...prev, property_id: property._id }))}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.property_id === property._id
                            ? 'border-indigo-500 bg-indigo-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={property.images?.[0] || 'https://via.placeholder.com/60'}
                            alt={property.title}
                            className="w-16 h-16 rounded-lg object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{property.title}</p>
                            <p className="text-sm text-gray-500">{property.location?.area}</p>
                            <p className="text-sm font-semibold text-indigo-600">
                              AED {(property.price || 0).toLocaleString()}/year
                            </p>
                          </div>
                          {formData.property_id === property._id && (
                            <Check className="w-5 h-5 text-indigo-600" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-600" />
                  Select Tenant
                </h3>
                {tenants.length === 0 ? (
                  <p className="text-gray-500 p-4 bg-gray-50 rounded-lg">No tenants available. Please add a tenant first.</p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {tenants.map(tenant => (
                      <div
                        key={tenant.id}
                        onClick={() => setFormData(prev => ({ ...prev, tenant_id: tenant.id }))}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.tenant_id === tenant.id
                            ? 'border-indigo-500 bg-indigo-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-semibold">
                              {tenant.first_name?.[0]}{tenant.last_name?.[0]}
                            </span>
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">
                              {tenant.first_name} {tenant.last_name}
                            </p>
                            <p className="text-sm text-gray-500">{tenant.email}</p>
                          </div>
                          {formData.tenant_id === tenant.id && (
                            <Check className="w-5 h-5 text-indigo-600" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Lease Terms */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-indigo-600" />
                  Lease Duration
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">Start Date *</label>
                    <Input
                      type="date"
                      name="start_date"
                      value={formData.start_date}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">End Date *</label>
                    <Input
                      type="date"
                      name="end_date"
                      value={formData.end_date}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-indigo-600" />
                  Financial Terms
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">Monthly Rent (AED) *</label>
                    <Input
                      type="number"
                      name="monthly_rent"
                      value={formData.monthly_rent}
                      onChange={handleChange}
                      placeholder="5000"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">Security Deposit (AED) *</label>
                    <Input
                      type="number"
                      name="security_deposit"
                      value={formData.security_deposit}
                      onChange={handleChange}
                      placeholder="5000"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">Payment Day</label>
                    <Input
                      type="number"
                      name="payment_day"
                      value={formData.payment_day}
                      onChange={handleChange}
                      min="1"
                      max="28"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Utilities Included</h3>
                <div className="flex flex-wrap gap-3">
                  {utilityOptions.map(utility => (
                    <button
                      key={utility.id}
                      type="button"
                      onClick={() => handleUtilityToggle(utility.id)}
                      className={`px-4 py-2 rounded-lg border-2 transition-all ${
                        formData.utilities_included.includes(utility.id)
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {utility.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Options</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Car className="w-5 h-5 text-gray-500" />
                      <span>Parking Included</span>
                    </div>
                    <Switch
                      checked={formData.parking_included}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, parking_included: checked }))}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Dog className="w-5 h-5 text-gray-500" />
                      <span>Pets Allowed</span>
                    </div>
                    <Switch
                      checked={formData.pets_allowed}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, pets_allowed: checked }))}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Home className="w-5 h-5 text-gray-500" />
                      <span>Furnished</span>
                    </div>
                    <Switch
                      checked={formData.furnished}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, furnished: checked }))}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Review & Generate */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  Ready to Generate AI Lease
                </h3>
                <p className="text-gray-600 mb-4">
                  Our AI will generate a comprehensive, legally-compliant UAE residential lease agreement based on your inputs.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Home className="w-4 h-4 text-indigo-600" />
                    Property
                  </h4>
                  {selectedProperty && (
                    <div>
                      <p className="font-medium">{selectedProperty.title}</p>
                      <p className="text-sm text-gray-500">{selectedProperty.location?.area}, {selectedProperty.location?.city}</p>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4 text-indigo-600" />
                    Tenant
                  </h4>
                  {selectedTenant && (
                    <div>
                      <p className="font-medium">{selectedTenant.first_name} {selectedTenant.last_name}</p>
                      <p className="text-sm text-gray-500">{selectedTenant.email}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Lease Terms Summary</h4>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div><span className="text-gray-500">Duration:</span> {formData.start_date} to {formData.end_date}</div>
                  <div><span className="text-gray-500">Monthly Rent:</span> AED {parseFloat(formData.monthly_rent || 0).toLocaleString()}</div>
                  <div><span className="text-gray-500">Security Deposit:</span> AED {parseFloat(formData.security_deposit || 0).toLocaleString()}</div>
                  <div><span className="text-gray-500">Payment Day:</span> {formData.payment_day}th of each month</div>
                  <div><span className="text-gray-500">Parking:</span> {formData.parking_included ? 'Included' : 'Not included'}</div>
                  <div><span className="text-gray-500">Pets:</span> {formData.pets_allowed ? 'Allowed' : 'Not allowed'}</div>
                  <div><span className="text-gray-500">Furnished:</span> {formData.furnished ? 'Yes' : 'No'}</div>
                  <div><span className="text-gray-500">Utilities:</span> {formData.utilities_included.length > 0 ? formData.utilities_included.join(', ') : 'Tenant responsibility'}</div>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-600 mb-1 block">Custom Terms (Optional)</label>
                <Textarea
                  name="custom_terms"
                  value={formData.custom_terms}
                  onChange={handleChange}
                  placeholder="Any additional terms or conditions to include in the lease..."
                  rows={3}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50 flex items-center justify-between">
          <Button variant="outline" onClick={step === 1 ? onClose : () => setStep(s => s - 1)}>
            {step === 1 ? 'Cancel' : 'Back'}
          </Button>
          
          {step < 3 ? (
            <Button onClick={handleNextStep} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              Continue
            </Button>
          ) : (
            <Button
              onClick={handleGenerateLease}
              disabled={loading}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" /> Generate AI Lease</>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaseGenerator;
