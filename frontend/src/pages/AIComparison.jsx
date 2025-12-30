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
    <div className=\"min-h-screen bg-gray-50\">
      {/* Header */}
      <div className=\"bg-gradient-to-r from-indigo-500 to-purple-500 text-white py-12\">
        <div className=\"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8\">
          <div className=\"flex items-center gap-3 mb-4\">
            <div className=\"w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center\">
              <Sparkles className=\"w-6 h-6\" />
            </div>
            <div>
              <h1 className=\"text-3xl font-bold\">AI Property Comparison</h1>
              <p className=\"text-indigo-100 mt-1\">Compare properties side-by-side with AI analysis</p>
            </div>
          </div>
          <Badge className=\"bg-white/20 text-white border-white/30\">
            <Sparkles className=\"w-3 h-3 mr-1\" />
            GPT-5.2 Powered
          </Badge>
        </div>
      </div>

      <div className=\"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8\">
        {/* Selection Panel */}
        {!comparison && (
          <Card className=\"mb-8\">
            <CardHeader>
              <div className=\"flex items-center justify-between\">
                <CardTitle>Select Properties to Compare</CardTitle>
                <div className=\"flex items-center gap-4\">
                  <span className=\"text-sm text-gray-600\">
                    Selected: {selectedIds.length} / 4
                  </span>
                  <Button
                    onClick={handleCompare}
                    disabled={selectedIds.length < 2 || loading}
                    className=\"bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white\"
                  >
                    {loading ? 'Analyzing...' : 'Compare with AI'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className=\"grid md:grid-cols-2 lg:grid-cols-4 gap-4\">
                {properties.map((prop) => (
                  <div
                    key={prop._id}
                    className={`relative border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${\n                      selectedIds.includes(prop._id)\n                        ? 'border-indigo-500 shadow-lg'\n                        : 'border-gray-200 hover:border-indigo-300'\n                    }`}
                    onClick={() => toggleSelection(prop._id)}
                  >
                    {selectedIds.includes(prop._id) && (
                      <div className=\"absolute top-2 right-2 z-10\">
                        <div className=\"w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center\">
                          <CheckCircle className=\"w-4 h-4 text-white\" />
                        </div>
                      </div>
                    )}
                    <img
                      src={getImageUrl(prop.images[0])}
                      alt={prop.title}
                      className=\"w-full h-32 object-cover\"
                    />
                    <div className=\"p-3\">
                      <h3 className=\"font-semibold text-sm text-gray-900 mb-1 line-clamp-1\">\n                        {prop.title}\n                      </h3>
                      <p className=\"text-xs text-gray-600 mb-1\">{prop.location.area}</p>
                      <p className=\"text-sm font-bold text-indigo-600\">\n                        AED {formatPrice(prop.price)}\n                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Comparison Results */}
        {comparison && (
          <div className=\"space-y-6\">
            <Button
              variant=\"outline\"
              onClick={() => {
                setComparison(null);
                setSelectedIds([]);
              }}
              className=\"mb-4\"
            >
              <X className=\"w-4 h-4 mr-2\" />
              New Comparison
            </Button>

            {/* Comparison Matrix */}
            <div className=\"grid md:grid-cols-2 lg:grid-cols-${comparison.comparison_matrix?.length || 2} gap-4\">
              {comparison.comparison_matrix?.map((item, idx) => (
                <Card key={idx} className=\"border-2 border-indigo-200\">
                  <CardHeader className=\"pb-3\">
                    <img
                      src={getImageUrl(item.property?.images?.[0])}
                      alt={item.property?.title}
                      className=\"w-full h-40 object-cover rounded-lg mb-3\"
                    />
                    <CardTitle className=\"text-lg line-clamp-2\">\n                      {item.property?.title}\n                    </CardTitle>
                    <Badge className=\"bg-indigo-500 text-white\">\n                      Overall Score: {item.overall_score}/100\n                    </Badge>
                  </CardHeader>
                  <CardContent className=\"space-y-4\">
                    {/* Scores */}
                    <div className=\"space-y-2\">\n                      <div>\n                        <div className=\"flex justify-between text-sm mb-1\">\n                          <span>Value</span>\n                          <span className=\"font-semibold\">{item.value_score}/100</span>\n                        </div>\n                        <div className=\"h-2 bg-gray-200 rounded-full\">\n                          <div className=\"h-full bg-green-500 rounded-full\" style={{width: `${item.value_score}%`}}></div>\n                        </div>\n                      </div>\n                      <div>\n                        <div className=\"flex justify-between text-sm mb-1\">\n                          <span>Location</span>\n                          <span className=\"font-semibold\">{item.location_score}/100</span>\n                        </div>\n                        <div className=\"h-2 bg-gray-200 rounded-full\">\n                          <div className=\"h-full bg-blue-500 rounded-full\" style={{width: `${item.location_score}%`}}></div>\n                        </div>\n                      </div>\n                      <div>\n                        <div className=\"flex justify-between text-sm mb-1\">\n                          <span>Amenities</span>\n                          <span className=\"font-semibold\">{item.amenities_score}/100</span>\n                        </div>\n                        <div className=\"h-2 bg-gray-200 rounded-full\">\n                          <div className=\"h-full bg-purple-500 rounded-full\" style={{width: `${item.amenities_score}%`}}></div>\n                        </div>\n                      </div>\n                    </div>

                    {/* Pros */}
                    <div>\n                      <h4 className=\"text-sm font-semibold text-green-700 mb-2\">Pros</h4>\n                      <ul className=\"space-y-1\">\n                        {item.pros?.map((pro, pidx) => (\n                          <li key={pidx} className=\"text-xs text-gray-700 flex items-start\">\n                            <CheckCircle className=\"w-3 h-3 text-green-500 mr-1 mt-0.5 flex-shrink-0\" />\n                            {pro}\n                          </li>\n                        ))}\n                      </ul>\n                    </div>

                    {/* Cons */}
                    <div>\n                      <h4 className=\"text-sm font-semibold text-red-700 mb-2\">Cons</h4>\n                      <ul className=\"space-y-1\">\n                        {item.cons?.map((con, cidx) => (\n                          <li key={cidx} className=\"text-xs text-gray-700 flex items-start\">\n                            <X className=\"w-3 h-3 text-red-500 mr-1 mt-0.5 flex-shrink-0\" />\n                            {con}\n                          </li>\n                        ))}\n                      </ul>\n                    </div>\n\n                    <Link to={`/property/${item.property?._id}`}>\n                      <Button variant=\"outline\" className=\"w-full\" size=\"sm\">\n                        View Details\n                      </Button>\n                    </Link>\n                  </CardContent>\n                </Card>\n              ))}\n            </div>\n\n            {/* Best For */}\n            <Card className=\"bg-gradient-to-r from-amber-50 to-orange-50\">\n              <CardHeader>\n                <CardTitle className=\"flex items-center\">\n                  <TrendingUp className=\"w-5 h-5 mr-2 text-amber-600\" />\n                  Best Choice For\n                </CardTitle>\n              </CardHeader>\n              <CardContent className=\"grid md:grid-cols-2 gap-4\">\n                {Object.entries(comparison.best_for || {}).map(([category, value], idx) => (\n                  <div key={idx} className=\"p-3 bg-white rounded-lg\">\n                    <h4 className=\"font-semibold text-gray-900 capitalize mb-1\">{category}</h4>\n                    <p className=\"text-sm text-gray-700\">{value}</p>\n                  </div>\n                ))}\n              </CardContent>\n            </Card>\n\n            {/* AI Recommendation */}\n            <Card className=\"bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200\">\n              <CardContent className=\"p-6\">\n                <div className=\"flex items-start gap-3\">\n                  <Sparkles className=\"w-6 h-6 text-indigo-500 mt-1\" />\n                  <div>\n                    <h3 className=\"font-semibold text-gray-900 mb-2\">AI Recommendation</h3>\n                    <p className=\"text-gray-700 mb-3\">{comparison.recommendation}</p>\n                    <div className=\"flex flex-wrap gap-2\">\n                      {comparison.key_differences?.map((diff, idx) => (\n                        <Badge key={idx} variant=\"outline\" className=\"text-indigo-600\">\n                          {diff}\n                        </Badge>\n                      ))}\n                    </div>\n                  </div>\n                </div>\n              </CardContent>\n            </Card>\n          </div>\n        )}\n      </div>\n    </div>\n  );\n};\n\nexport default AIComparison;
