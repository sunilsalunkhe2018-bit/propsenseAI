import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, CheckCircle, X, TrendingUp, MapPin, DollarSign, Home } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { toast } from '../hooks/use-toast';
import { getProperties, compareProperties } from '../utils/api';
import { formatPrice, getImageUrl } from '../utils/helpers';

const AIComparison = () => {
  const [properties, setProperties] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      const response = await getProperties({ limit: 20 });
      setProperties(response.data.properties);
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const toggleSelection = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(sid => sid !== id));
    } else if (selectedIds.length < 4) {
      setSelectedIds([...selectedIds, id]);
    } else {
      toast({
        title: 'Maximum Reached',
        description: 'You can compare up to 4 properties',
        variant: 'destructive'
      });
    }
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) {
      toast({
        title: 'Select Properties',
        description: 'Please select at least 2 properties to compare',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const response = await compareProperties(selectedIds);
      setComparison(response.data);
      toast({
        title: 'Comparison Complete!',
        description: 'AI has analyzed the properties',
      });
    } catch (error) {
      console.error('Error comparing:', error);
      toast({
        title: 'Error',
        description: 'Failed to compare properties',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">AI Property Comparison</h1>
              <p className="text-indigo-100 mt-1">Compare properties side-by-side with AI analysis</p>
            </div>
          </div>
          <Badge className="bg-white/20 text-white border-white/30">
            <Sparkles className="w-3 h-3 mr-1" />
            GPT-5.2 Powered
          </Badge>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Selection Panel */}
        {!comparison && (
          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Select Properties to Compare</CardTitle>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600">
                    Selected: {selectedIds.length} / 4
                  </span>
                  <Button
                    onClick={handleCompare}
                    disabled={selectedIds.length < 2 || loading}
                    className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white"
                  >
                    {loading ? 'Analyzing...' : 'Compare with AI'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {properties.map((prop) => (
                  <div
                    key={prop._id}
                    className={`relative border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${
                      selectedIds.includes(prop._id)
                        ? 'border-indigo-500 shadow-lg'
                        : 'border-gray-200 hover:border-indigo-300'
                    }`}
                    onClick={() => toggleSelection(prop._id)}
                  >
                    {selectedIds.includes(prop._id) && (
                      <div className="absolute top-2 right-2 z-10">
                        <div className="w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 text-white" />
                        </div>
                      </div>
                    )}
                    <img
                      src={getImageUrl(prop.images[0])}
                      alt={prop.title}
                      className="w-full h-32 object-cover"
                    />
                    <div className="p-3">
                      <h3 className="font-semibold text-sm text-gray-900 mb-1 line-clamp-1">
                        {prop.title}
                      </h3>
                      <p className="text-xs text-gray-600 mb-1">{prop.location.area}</p>
                      <p className="text-sm font-bold text-indigo-600">
                        AED {formatPrice(prop.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Comparison Results */}
        {comparison && (
          <div className="space-y-6">
            <Button
              variant="outline"
              onClick={() => {
                setComparison(null);
                setSelectedIds([]);
              }}
              className="mb-4"
            >
              <X className="w-4 h-4 mr-2" />
              New Comparison
            </Button>

            {/* Comparison Matrix */}
            <div className={`grid md:grid-cols-2 lg:grid-cols-${comparison.comparison_matrix?.length || 2} gap-4`}>
              {comparison.comparison_matrix?.map((item, idx) => (
                <Card key={idx} className="border-2 border-indigo-200">
                  <CardHeader className="pb-3">
                    <img
                      src={getImageUrl(item.property?.images?.[0])}
                      alt={item.property?.title}
                      className="w-full h-40 object-cover rounded-lg mb-3"
                    />
                    <CardTitle className="text-lg line-clamp-2">
                      {item.property?.title}
                    </CardTitle>
                    <Badge className="bg-indigo-500 text-white">
                      Overall Score: {item.overall_score}/100
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Scores */}
                    <div className="space-y-2">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Value</span>
                          <span className="font-semibold">{item.value_score}/100</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full">
                          <div className="h-full bg-green-500 rounded-full" style={{width: `${item.value_score}%`}}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Location</span>
                          <span className="font-semibold">{item.location_score}/100</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full">
                          <div className="h-full bg-blue-500 rounded-full" style={{width: `${item.location_score}%`}}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Amenities</span>
                          <span className="font-semibold">{item.amenities_score}/100</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full">
                          <div className="h-full bg-purple-500 rounded-full" style={{width: `${item.amenities_score}%`}}></div>
                        </div>
                      </div>
                    </div>

                    {/* Pros */}
                    <div>
                      <h4 className="text-sm font-semibold text-green-700 mb-2">Pros</h4>
                      <ul className="space-y-1">
                        {item.pros?.map((pro, pidx) => (
                          <li key={pidx} className="text-xs text-gray-700 flex items-start">
                            <CheckCircle className="w-3 h-3 text-green-500 mr-1 mt-0.5 flex-shrink-0" />
                            {pro}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Cons */}
                    <div>
                      <h4 className="text-sm font-semibold text-red-700 mb-2">Cons</h4>
                      <ul className="space-y-1">
                        {item.cons?.map((con, cidx) => (
                          <li key={cidx} className="text-xs text-gray-700 flex items-start">
                            <X className="w-3 h-3 text-red-500 mr-1 mt-0.5 flex-shrink-0" />
                            {con}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link to={`/property/${item.property?._id}`}>
                      <Button variant="outline" className="w-full" size="sm">
                        View Details
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Best For */}
            <Card className="bg-gradient-to-r from-amber-50 to-orange-50">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-amber-600" />
                  Best Choice For
                </CardTitle>
              </CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-4">
                {Object.entries(comparison.best_for || {}).map(([category, value], idx) => (
                  <div key={idx} className="p-3 bg-white rounded-lg">
                    <h4 className="font-semibold text-gray-900 capitalize mb-1">{category}</h4>
                    <p className="text-sm text-gray-700">{value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* AI Recommendation */}
            <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-indigo-500 mt-1" />
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">AI Recommendation</h3>
                    <p className="text-gray-700 mb-3">{comparison.recommendation}</p>
                    <div className="flex flex-wrap gap-2">
                      {comparison.key_differences?.map((diff, idx) => (
                        <Badge key={idx} variant="outline" className="text-indigo-600">
                          {diff}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIComparison;
