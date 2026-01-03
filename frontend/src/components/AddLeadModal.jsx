import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, Building2, DollarSign, Calendar, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';

const AddLeadModal = ({ isOpen, onClose, onSuccess, agentId }) => {
  const [loading, setLoading] = useState(false);
  const [properties, setProperties] = useState([]);
  const [formData, setFormData] = useState({
    property_id: '',
    buyer: {
      name: '',
      email: '',
      phone: '',
      budget_min: '',
      budget_max: '',
      preferred_areas: [],
      preferred_property_types: [],
      bedrooms_min: '',
      bedrooms_max: '',
      pre_approved: false,
      investment_timeline: '',
      buyer_type: ''
    },
    source: 'website',
    notes: ''
  });

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      const response = await api.get('/properties?limit=100');
      setProperties(response.data.properties || []);
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.buyer.name || !formData.buyer.email) {
      toast({
        title: 'Error',
        description: 'Name and email are required',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        buyer: {
          ...formData.buyer,
          budget_min: formData.buyer.budget_min ? parseFloat(formData.buyer.budget_min) : null,
          budget_max: formData.buyer.budget_max ? parseFloat(formData.buyer.budget_max) : null,
          bedrooms_min: formData.buyer.bedrooms_min ? parseInt(formData.buyer.bedrooms_min) : null,
          bedrooms_max: formData.buyer.bedrooms_max ? parseInt(formData.buyer.bedrooms_max) : null
        }
      };

      await api.post(`/leads?agent_id=${agentId}`, payload);
      
      toast({
        title: 'Success',
        description: 'Lead added successfully'
      });
      
      onSuccess();
    } catch (error) {
      console.error('Error adding lead:', error);
      toast({
        title: 'Error',
        description: 'Failed to add lead',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const updateBuyer = (field, value) => {
    setFormData(prev => ({
      ...prev,
      buyer: { ...prev.buyer, [field]: value }
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Add New Lead</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Property Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Building2 className="w-4 h-4 inline mr-1" />
              Property Interest
            </label>
            <Select value={formData.property_id} onValueChange={(val) => setFormData({...formData, property_id: val})}>
              <SelectTrigger>
                <SelectValue placeholder="Select a property" />
              </SelectTrigger>
              <SelectContent>
                {properties.map((prop) => (
                  <SelectItem key={prop._id || prop.id} value={prop._id || prop.id}>
                    {prop.title} - AED {prop.price?.toLocaleString()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Buyer Information */}
          <div className="border-t pt-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="w-4 h-4" />
              Buyer Information
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Name *</label>
                <Input
                  value={formData.buyer.name}
                  onChange={(e) => updateBuyer('name', e.target.value)}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Email *</label>
                <Input
                  type="email"
                  value={formData.buyer.email}
                  onChange={(e) => updateBuyer('email', e.target.value)}
                  placeholder="john@example.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Phone</label>
                <Input
                  value={formData.buyer.phone}
                  onChange={(e) => updateBuyer('phone', e.target.value)}
                  placeholder="+971 50 123 4567"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Buyer Type</label>
                <Select value={formData.buyer.buyer_type} onValueChange={(val) => updateBuyer('buyer_type', val)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="first_time">First Time Buyer</SelectItem>
                    <SelectItem value="investor">Investor</SelectItem>
                    <SelectItem value="upgrade">Upgrading</SelectItem>
                    <SelectItem value="relocating">Relocating</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Budget & Preferences */}
          <div className="border-t pt-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Budget & Preferences
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Min Budget (AED)</label>
                <Input
                  type="number"
                  value={formData.buyer.budget_min}
                  onChange={(e) => updateBuyer('budget_min', e.target.value)}
                  placeholder="500,000"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Max Budget (AED)</label>
                <Input
                  type="number"
                  value={formData.buyer.budget_max}
                  onChange={(e) => updateBuyer('budget_max', e.target.value)}
                  placeholder="2,000,000"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Investment Timeline</label>
                <Select value={formData.buyer.investment_timeline} onValueChange={(val) => updateBuyer('investment_timeline', val)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select timeline" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Immediate</SelectItem>
                    <SelectItem value="1-3 months">1-3 Months</SelectItem>
                    <SelectItem value="3-6 months">3-6 Months</SelectItem>
                    <SelectItem value="6+ months">6+ Months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Pre-Approved?</label>
                <Select 
                  value={formData.buyer.pre_approved ? 'yes' : 'no'} 
                  onValueChange={(val) => updateBuyer('pre_approved', val === 'yes')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Lead Source & Notes */}
          <div className="border-t pt-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Lead Source</label>
                <Select value={formData.source} onValueChange={(val) => setFormData({...formData, source: val})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                    <SelectItem value="social_media">Social Media</SelectItem>
                    <SelectItem value="direct">Direct</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="mt-4">
              <label className="block text-sm text-gray-600 mb-1">Notes</label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Additional notes about this lead..."
                rows={3}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700">
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Adding...</>
              ) : (
                'Add Lead'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLeadModal;
