import React, { useState } from 'react';
import { TrendingUp, Home, MapPin, DollarSign, BarChart3, Sparkles, Building2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from '../hooks/use-toast';
import { cities, areas, buildings, propertyTypes } from '../mockData';
import { getValuation } from '../utils/api';

const Valuation = () => {
  const [formData, setFormData] = useState({
    city: '',
    area: '',
    building: '',
    propertyType: '',
    bedrooms: '',
    bathrooms: '',
    sqft: ''
  });
  const [valuation, setValuation] = useState(null);
  const [loading, setLoading] = useState(false);

  // Get available buildings for selected area
  const availableBuildings = formData.area ? (buildings[formData.area] || []) : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await getValuation({
        city: formData.city,
        area: formData.area,
        building: formData.building,
        property_type: formData.propertyType,
        bedrooms: parseInt(formData.bedrooms),
        bathrooms: parseInt(formData.bathrooms),
        sqft: parseInt(formData.sqft)
      });

      setValuation(response.data);
      
      toast({
        title: 'Valuation Complete!',
        description: 'Your property has been analyzed using AI.',
      });
    } catch (error) {
      console.error('Error getting valuation:', error);
      toast({
        title: 'Error',
        description: 'Failed to get valuation. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return price?.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-brand-50 to-blue-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-brand-400 rounded-full flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            AI-Powered Home Valuation
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Get instant property value estimates with 6-month forecasts and rental analysis
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Property Details</CardTitle>
              <p className="text-gray-600">Enter your property information for valuation</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* City */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 flex items-center">
                    <MapPin className="w-4 h-4 mr-1 text-brand-500" />
                    City *
                  </label>
                  <Select 
                    value={formData.city} 
                    onValueChange={(value) => setFormData({...formData, city: value, area: '', building: ''})}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select city" />
                    </SelectTrigger>
                    <SelectContent>
                      {cities.map((city) => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Area */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 flex items-center">
                    <MapPin className="w-4 h-4 mr-1 text-brand-500" />
                    Area *
                  </label>
                  <Select 
                    value={formData.area} 
                    onValueChange={(value) => setFormData({...formData, area: value, building: ''})}
                    disabled={!formData.city}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select area" />
                    </SelectTrigger>
                    <SelectContent>
                      {formData.city && areas[formData.city]?.map((area) => (
                        <SelectItem key={area} value={area}>{area}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Building */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 flex items-center">
                    <Building2 className="w-4 h-4 mr-1 text-brand-500" />
                    Building
                  </label>
                  <Select 
                    value={formData.building} 
                    onValueChange={(value) => setFormData({...formData, building: value})}
                    disabled={!formData.area || availableBuildings.length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={availableBuildings.length > 0 ? "Select building (optional)" : "No buildings in this area"} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableBuildings.map((building) => (
                        <SelectItem key={building} value={building}>{building}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formData.area && availableBuildings.length > 0 && (
                    <p className="text-xs text-gray-500">{availableBuildings.length} buildings available</p>
                  )}
                </div>

                {/* Property Type */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 flex items-center">
                    <Home className="w-4 h-4 mr-1 text-brand-500" />
                    Property Type *
                  </label>
                  <Select 
                    value={formData.propertyType} 
                    onValueChange={(value) => setFormData({...formData, propertyType: value})}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {propertyTypes.map((type) => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Bedrooms & Bathrooms */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Bedrooms *</label>
                    <Input
                      type="number"
                      min="0"
                      max="10"
                      placeholder="e.g., 2"
                      value={formData.bedrooms}
                      onChange={(e) => setFormData({...formData, bedrooms: e.target.value})}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Bathrooms *</label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      placeholder="e.g., 2"
                      value={formData.bathrooms}
                      onChange={(e) => setFormData({...formData, bathrooms: e.target.value})}
                      required
                    />
                  </div>
                </div>

                {/* Area in sqft */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Area (sq ft) *</label>
                  <Input
                    type="number"
                    min="100"
                    placeholder="e.g., 1500"
                    value={formData.sqft}
                    onChange={(e) => setFormData({...formData, sqft: e.target.value})}
                    required
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-brand-400 hover:bg-brand-400 text-white h-12"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Analyzing with AI...
                    </div>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Get AI Valuation
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Results */}
          <div className="space-y-6">
            {valuation ? (
              <>
                {/* Current Value */}
                <Card className="bg-gradient-to-br from-brand-400 to-brand-500 text-white">
                  <CardHeader>
                    <CardTitle className="flex items-center text-white">
                      <DollarSign className="w-6 h-6 mr-2" />
                      Current Market Value
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold mb-2">
                      AED {formatPrice(valuation.current_value)}
                    </div>
                    <div className="flex items-center text-brand-100">
                      <TrendingUp className={`w-4 h-4 mr-1 ${
                        valuation.market_trend === 'up' ? '' : 'rotate-180'
                      }`} />
                      {valuation.market_trend === 'up' ? '+' : '-'}{valuation.trend_percentage}% from last month
                    </div>
                  </CardContent>
                </Card>

                {/* Forecast & Rental */}
                <div className="grid md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">6-Month Forecast</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-brand-500">
                        AED {formatPrice(valuation.six_month_forecast)}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Predicted value in 6 months
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Annual Rental Value</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-brand-500">
                        AED {formatPrice(valuation.rental_value)}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Expected yearly rental income
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Price per sqft */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <BarChart3 className="w-5 h-5 mr-2 text-brand-500" />
                      Market Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Price per sq ft</span>
                        <span className="font-bold text-gray-900">
                          AED {formatPrice(valuation.price_per_sqft)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Location</span>
                        <span className="font-bold text-gray-900">
                          {formData.area}, {formData.city}
                        </span>
                      </div>
                      {formData.building && (
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">Building</span>
                          <span className="font-bold text-gray-900">{formData.building}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Property Type</span>
                        <span className="font-bold text-gray-900">{formData.propertyType}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="bg-brand-50 border border-brand-100 rounded-lg p-4">
                  <p className="text-sm text-teal-900">
                    <strong>Note:</strong> This valuation is generated using AI analysis of market trends, 
                    comparable properties, and location data. For a detailed assessment, 
                    contact our property experts.
                  </p>
                </div>
              </>
            ) : (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center py-16">
                  <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="w-8 h-8 text-brand-500" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Ready to Value Your Property?
                  </h3>
                  <p className="text-gray-600">
                    Fill in the form to get instant AI-powered valuation
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Valuation;
