import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, MapPin, DollarSign, BarChart3, Sparkles, Home, ArrowUp, ArrowDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { getAIMarketInsights } from '../utils/api';
import { formatPrice } from '../utils/helpers';

const AIInsights = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    fetchInsights();
  }, [selectedLocation]);

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const response = await getAIMarketInsights(selectedLocation);
      setInsights(response.data);
    } catch (error) {
      console.error('Error fetching insights:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading AI Insights...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">AI Market Insights & Analytics</h1>
              <p className="text-indigo-100 mt-1">Real-time market intelligence powered by AI</p>
            </div>
          </div>
          <Badge className="bg-white/20 text-white border-white/30">
            <Sparkles className="w-3 h-3 mr-1" />
            GPT-5.2 Powered
          </Badge>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Price Trends */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2 text-indigo-500" />
              Price Trends & Predictions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Current Average</div>
                <div className="text-2xl font-bold text-indigo-600">
                  AED {formatPrice(insights?.price_trends?.current_avg || 0)}
                </div>
              </div>
              <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Q1 2025 Prediction</div>
                <div className="text-2xl font-bold text-purple-600">
                  AED {formatPrice(insights?.price_trends?.quarter_prediction || 0)}
                </div>
                <div className="flex items-center text-xs text-green-600 mt-1">
                  <ArrowUp className="w-3 h-3 mr-1" />
                  Growth Expected
                </div>
              </div>
              <div className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Year Forecast</div>
                <div className="text-2xl font-bold text-amber-600">
                  AED {formatPrice(insights?.price_trends?.year_prediction || 0)}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {insights?.price_trends?.trend_direction === 'up' ? '↗' : '↘'} Trend Direction
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Investment Hotspots */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-indigo-500" />
              Investment Hotspots
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {insights?.hotspots?.map((hotspot, idx) => (
                <div key={idx} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">{hotspot.area}</h3>
                    <Badge className="bg-indigo-500 text-white">
                      {hotspot.score}/100
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600">{hotspot.reason}</p>
                  <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500"
                      style={{ width: `${hotspot.score}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Investment Opportunities */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="w-5 h-5 mr-2 text-indigo-500" />
              Investment Opportunities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {insights?.investment_opportunities?.map((opp, idx) => (
                <div key={idx} className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Home className="w-4 h-4 text-green-600" />
                        <h3 className="font-semibold text-gray-900">{opp.type}</h3>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">{opp.reason}</p>
                    </div>
                    <Badge className="bg-green-600 text-white ml-4">
                      ROI: {opp.expected_roi}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Market Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Sparkles className="w-5 h-5 mr-2 text-indigo-500" />
              AI Market Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 leading-relaxed mb-4">
              {insights?.market_summary}
            </p>
            <div className="flex flex-wrap gap-2">
              {insights?.key_factors?.map((factor, idx) => (
                <Badge key={idx} variant="outline" className="text-indigo-600 border-indigo-300">
                  {factor}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AIInsights;