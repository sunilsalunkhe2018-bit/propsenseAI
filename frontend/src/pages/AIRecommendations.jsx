import React, { useState } from 'react';
import { Sparkles, Heart, TrendingUp, MapPin, DollarSign, Home, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { SearchableSelect } from '../components/ui/searchable-select';
import { toast } from '../hooks/use-toast';
import { getAIRecommendations } from '../utils/api';
import PropertyCard from '../components/PropertyCard';
import { cities, propertyTypes } from '../mockData';

const AIRecommendations = () => {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [userProfile, setUserProfile] = useState({
    user_id: 'guest',
    max_budget: '',
    preferred_areas: [],
    bedrooms: '',
    property_type: '',
    must_have_features: [],
    lifestyle: ''
  });

  const bedroomOptions = [
    { value: 'Any', label: 'Any' },
    { value: '0', label: 'Studio' },
    { value: '1', label: '1 Bedroom' },
    { value: '2', label: '2 Bedrooms' },
    { value: '3', label: '3 Bedrooms' },
    { value: '4', label: '4+ Bedrooms' },
  ];

  const propertyTypeOptions = [
    { value: 'Any', label: 'Any' },
    ...propertyTypes.map(type => ({ value: type, label: type }))
  ];

  const handleGetRecommendations = async () => {
    if (!userProfile.max_budget) {
      toast({
        title: 'Budget Required',
        description: 'Please enter your maximum budget',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const response = await getAIRecommendations(userProfile);
      setRecommendations(response.data);
      toast({
        title: 'Recommendations Generated!',
        description: 'AI has analyzed and recommended properties for you',
      });
    } catch (error) {
      console.error('Error getting recommendations:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate recommendations',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-400 to-teal-500 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">AI-Powered Recommendations</h1>
              <p className="text-brand-100 mt-1">Get personalized property suggestions based on your preferences</p>
            </div>
          </div>
          <Badge className="bg-white/20 text-white border-white/30">
            <Sparkles className="w-3 h-3 mr-1" />
            GPT-5.2 Powered
          </Badge>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Preference Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Tell Us Your Preferences</CardTitle>
            <p className="text-sm text-gray-600">Help AI understand what you're looking for</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {/* Budget */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 flex items-center">
                  <DollarSign className="w-4 h-4 mr-1 text-brand-400" />
                  Maximum Budget (AED) *
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 3000000"
                  value={userProfile.max_budget}
                  onChange={(e) => setUserProfile({...userProfile, max_budget: e.target.value})}
                />
              </div>

              {/* Bedrooms */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 flex items-center">
                  <Home className="w-4 h-4 mr-1 text-brand-400" />
                  Bedrooms
                </label>
                <Select 
                  value={userProfile.bedrooms} 
                  onValueChange={(value) => setUserProfile({...userProfile, bedrooms: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="0">Studio</SelectItem>
                    <SelectItem value="1">1</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="4">4+</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Property Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Property Type</label>
                <Select 
                  value={userProfile.property_type} 
                  onValueChange={(value) => setUserProfile({...userProfile, property_type: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Any">Any</SelectItem>
                    {propertyTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Lifestyle */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Lifestyle</label>
                <Input
                  placeholder="e.g., Family with kids, Young professional"
                  value={userProfile.lifestyle}
                  onChange={(e) => setUserProfile({...userProfile, lifestyle: e.target.value})}
                />
              </div>
            </div>

            <Button
              onClick={handleGetRecommendations}
              disabled={loading}
              className="w-full bg-gradient-to-r from-brand-400 to-teal-500 hover:from-brand-500 hover:to-teal-600 text-white h-12"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Get AI Recommendations
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Recommendations Results */}
        {recommendations && (
          <div className="space-y-6">
            {/* AI Insights */}
            {recommendations.insights && (
              <Card className="bg-gradient-to-r from-brand-50 to-teal-50 border-brand-100">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-brand-400 mt-1" />
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">AI Insights</h3>
                      <p className="text-gray-700">{recommendations.insights}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recommended Properties */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Recommended Properties ({recommendations.recommendations?.length || 0})
              </h2>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendations.recommendations?.map((rec, idx) => (
                  <div key={idx} className="relative">
                    <Badge className="absolute top-4 left-4 z-10 bg-gradient-to-r from-brand-400 to-teal-500 text-white">
                      {rec.match_score}% Match
                    </Badge>
                    <PropertyCard property={rec.property} />
                    <Card className="mt-2 border-brand-100">
                      <CardContent className="p-3">
                        <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center">
                          <CheckCircle className="w-4 h-4 mr-1 text-brand-400" />
                          Why This Property?
                        </h4>
                        <ul className="space-y-1">
                          {rec.reasons?.map((reason, ridx) => (
                            <li key={ridx} className="text-xs text-gray-600 flex items-start">
                              <span className="text-brand-400 mr-1">•</span>
                              {reason.replace(/\\u2022/g, '•')}
                            </li>
                          ))}
                        </ul>
                        {rec.highlights && (
                          <p className="text-xs text-gray-500 mt-2 italic">{rec.highlights}</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!recommendations && !loading && (
          <Card className="text-center py-16">
            <CardContent>
              <Sparkles className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Ready for AI Recommendations?
              </h3>
              <p className="text-gray-600">
                Fill in your preferences above and let AI find your perfect property
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AIRecommendations;
