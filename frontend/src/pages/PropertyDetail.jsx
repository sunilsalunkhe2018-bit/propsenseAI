import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Heart,
  Share2,
  MapPin,
  Bed,
  Bath,
  Maximize,
  Calendar,
  CheckCircle,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
  GraduationCap,
  Building2,
  ShoppingBag,
  Coffee,
  Car,
  Train,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Navigation,
  Clock,
  Star,
  Hospital,
  Loader2,
  Megaphone
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from '../hooks/use-toast';
import { getProperty, contactAgent, getLocationInsights, getMarketInsights } from '../utils/api';
import { getImageUrl } from '../utils/helpers';
import VirtualTourViewer from '../components/VirtualTourViewer';
import SocialPublishModal from '../components/SocialPublishModal';
import { useAuth } from '../context/AuthContext';

const PropertyDetail = () => {
  const { id } = useParams();
  const { user, canListProperty } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showSocialPublish, setShowSocialPublish] = useState(false);
  const [showVirtualTour, setShowVirtualTour] = useState(false);
  const [locationData, setLocationData] = useState(null);
  const [marketData, setMarketData] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: ''
  });

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const response = await getProperty(id);
        setProperty(response.data);
        
        // Fetch location and market insights
        if (response.data?.location?.area) {
          fetchInsights(response.data);
        }
      } catch (error) {
        console.error('Error fetching property:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  const fetchInsights = async (propertyData) => {
    setLoadingInsights(true);
    try {
      const [locationRes, marketRes] = await Promise.all([
        getLocationInsights(propertyData.location.area),
        getMarketInsights(
          propertyData.location.area, 
          propertyData.property_type || 'Apartment',
          propertyData.bedrooms || 2,
          propertyData.type || 'sale'  // Pass transaction type (sale/rent)
        )
      ]);
      setLocationData(locationRes.data);
      setMarketData(marketRes.data);
    } catch (error) {
      console.error('Error fetching insights:', error);
    } finally {
      setLoadingInsights(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500 mx-auto mb-2" />
          <div className="text-lg text-gray-600">Loading property...</div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Property not found</h2>
          <Link to="/properties">
            <Button className="bg-brand-400 hover:bg-brand-500 text-white">Browse Properties</Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatPrice = (price) => {
    return price?.toLocaleString() || '0';
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) =>
      prev === 0 ? property.images.length - 1 : prev - 1
    );
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) =>
      prev === property.images.length - 1 ? 0 : prev + 1
    );
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    try {
      await contactAgent({
        property_id: id,
        ...contactForm
      });
      toast({
        title: 'Message sent!',
        description: 'The agent will contact you soon.',
      });
      setContactForm({ name: '', email: '', phone: '', message: '' });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const insights = locationData?.insights;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center text-sm text-gray-600">
            <Link to="/" className="hover:text-brand-500">Home</Link>
            <ChevronRight className="w-4 h-4 mx-2" />
            <Link to="/properties" className="hover:text-brand-500">Properties</Link>
            <ChevronRight className="w-4 h-4 mx-2" />
            <span className="text-gray-900">{property.title}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image Gallery */}
            <div className="relative bg-white rounded-lg overflow-hidden shadow-lg">
              <div className="relative h-96 md:h-[500px]">
                <img
                  src={getImageUrl(property.images?.[currentImageIndex])}
                  alt={property.title}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setShowLightbox(true)}
                />
                
                {/* Navigation Arrows */}
                {property.images?.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/90 rounded-full shadow-lg hover:bg-white transition-colors"
                    >
                      <ChevronLeft className="w-6 h-6 text-gray-900" />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/90 rounded-full shadow-lg hover:bg-white transition-colors"
                    >
                      <ChevronRight className="w-6 h-6 text-gray-900" />
                    </button>
                  </>
                )}

                {/* Image Counter */}
                <div className="absolute bottom-4 right-4 px-3 py-1 bg-black/70 text-white text-sm rounded-full">
                  {currentImageIndex + 1} / {property.images?.length || 1}
                </div>

                {/* Action Buttons */}
                <div className="absolute top-4 right-4 flex gap-2">
                  <button
                    onClick={() => {
                      setIsFavorite(!isFavorite);
                      toast({
                        title: isFavorite ? 'Removed from favorites' : 'Added to favorites',
                      });
                    }}
                    className="p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 transition-colors"
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'
                      }`}
                    />
                  </button>
                  <button className="p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 transition-colors">
                    <Share2 className="w-5 h-5 text-gray-600" />
                  </button>
                  {/* Social Publish Button - Only for Sellers/Agents */}
                  {canListProperty() && (
                    <button 
                      onClick={() => setShowSocialPublish(true)}
                      className="px-4 py-2 bg-gradient-to-r from-pink-500 to-orange-500 text-white rounded-full shadow-lg hover:from-pink-600 hover:to-orange-600 transition-colors flex items-center gap-2"
                    >
                      <Megaphone className="w-5 h-5" />
                      <span className="font-medium">Publish</span>
                    </button>
                  )}
                  <button 
                    onClick={() => setShowVirtualTour(true)}
                    className="px-4 py-2 bg-gradient-to-r from-brand-400 to-purple-500 text-white rounded-full shadow-lg hover:from-brand-500 hover:to-purple-600 transition-colors flex items-center gap-2"
                  >
                    <Eye className="w-5 h-5" />
                    <span className="font-medium">360° Tour</span>
                  </button>
                </div>
              </div>

              {/* Thumbnail Strip */}
              {property.images?.length > 1 && (
                <div className="flex gap-2 p-4 overflow-x-auto">
                  {property.images.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                        index === currentImageIndex
                          ? 'border-brand-500'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={getImageUrl(image)}
                        alt={`Thumbnail ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Property Details */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className="bg-brand-400 text-white">
                        For {property.type === 'sale' ? 'Sale' : 'Rent'}
                      </Badge>
                      {property.verified && (
                        <Badge variant="outline" className="text-brand-500 border-brand-500">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-3xl">{property.title}</CardTitle>
                    <div className="flex items-center text-gray-600 mt-2">
                      <MapPin className="w-4 h-4 mr-1 text-brand-500" />
                      {property.location?.address}, {property.location?.area}, {property.location?.city}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-brand-500">
                      AED {formatPrice(property.price)}
                    </div>
                    {property.type === 'rent' && (
                      <div className="text-sm text-gray-600">per year</div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Key Stats */}
                <div className="grid grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg mb-6">
                  <div className="text-center">
                    <div className="flex justify-center mb-2">
                      <Bed className="w-6 h-6 text-brand-500" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                      {property.bedrooms || 'Studio'}
                    </div>
                    <div className="text-sm text-gray-600">Bedrooms</div>
                  </div>
                  <div className="text-center">
                    <div className="flex justify-center mb-2">
                      <Bath className="w-6 h-6 text-brand-500" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{property.bathrooms}</div>
                    <div className="text-sm text-gray-600">Bathrooms</div>
                  </div>
                  <div className="text-center">
                    <div className="flex justify-center mb-2">
                      <Maximize className="w-6 h-6 text-brand-500" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{property.area}</div>
                    <div className="text-sm text-gray-600">sq ft</div>
                  </div>
                  <div className="text-center">
                    <div className="flex justify-center mb-2">
                      <Calendar className="w-6 h-6 text-brand-500" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                      {property.property_type || property.propertyType}
                    </div>
                    <div className="text-sm text-gray-600">Type</div>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Description</h3>
                  <p className="text-gray-700 leading-relaxed">{property.description}</p>
                </div>

                {/* Features */}
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Features & Amenities</h3>
                  <div className="grid md:grid-cols-2 gap-2">
                    {property.features?.map((feature, index) => (
                      <div key={index} className="flex items-center text-gray-700">
                        <CheckCircle className="w-4 h-4 text-brand-500 mr-2" />
                        {feature}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location & Neighborhood Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand-500" />
                  Location & Neighborhood
                </CardTitle>
                <p className="text-sm text-gray-600">Explore what&apos;s nearby in {property.location?.area}</p>
              </CardHeader>
              <CardContent>
                {/* Location Map */}
                <div className="mb-6">
                  <div className="rounded-lg overflow-hidden border border-gray-200 h-64">
                    <iframe
                      title="Property Location"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      loading="lazy"
                      allowFullScreen
                      referrerPolicy="no-referrer-when-downgrade"
                      src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${encodeURIComponent(
                        `${property.location?.address || ''} ${property.location?.area}, ${property.location?.city}, UAE`
                      )}&zoom=15`}
                    />
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4 text-brand-500" />
                    {property.location?.address && `${property.location.address}, `}
                    {property.location?.area}, {property.location?.city}
                  </div>
                </div>

                {loadingInsights ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
                    <span className="ml-2 text-gray-600">Loading neighborhood data...</span>
                  </div>
                ) : insights ? (
                  <Tabs defaultValue="schools" className="w-full">
                    <TabsList className="grid w-full grid-cols-4 mb-6">
                      <TabsTrigger value="schools" className="flex items-center gap-1">
                        <GraduationCap className="w-4 h-4" />
                        <span className="hidden sm:inline">Schools</span>
                      </TabsTrigger>
                      <TabsTrigger value="hospitals" className="flex items-center gap-1">
                        <Hospital className="w-4 h-4" />
                        <span className="hidden sm:inline">Healthcare</span>
                      </TabsTrigger>
                      <TabsTrigger value="shopping" className="flex items-center gap-1">
                        <ShoppingBag className="w-4 h-4" />
                        <span className="hidden sm:inline">Shopping</span>
                      </TabsTrigger>
                      <TabsTrigger value="lifestyle" className="flex items-center gap-1">
                        <Coffee className="w-4 h-4" />
                        <span className="hidden sm:inline">Lifestyle</span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="schools" className="space-y-3">
                      {insights.schools?.map((school, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <GraduationCap className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{school.name}</div>
                              <div className="text-sm text-gray-500">{school.type}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 text-amber-500">
                              <Star className="w-4 h-4 fill-current" />
                              <span className="font-medium">{school.rating}</span>
                            </div>
                            <div className="text-sm text-gray-500">{school.distance}</div>
                          </div>
                        </div>
                      ))}
                    </TabsContent>

                    <TabsContent value="hospitals" className="space-y-3">
                      {insights.hospitals?.map((hospital, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                              <Hospital className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{hospital.name}</div>
                              <div className="text-sm text-gray-500">{hospital.type}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 text-amber-500">
                              <Star className="w-4 h-4 fill-current" />
                              <span className="font-medium">{hospital.rating}</span>
                            </div>
                            <div className="text-sm text-gray-500">{hospital.distance}</div>
                          </div>
                        </div>
                      ))}
                    </TabsContent>

                    <TabsContent value="shopping" className="space-y-3">
                      {insights.shopping?.map((shop, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                              <ShoppingBag className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{shop.name}</div>
                              <div className="text-sm text-gray-500">{shop.type}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-gray-700">{shop.stores} stores</div>
                            <div className="text-sm text-gray-500">{shop.distance}</div>
                          </div>
                        </div>
                      ))}
                    </TabsContent>

                    <TabsContent value="lifestyle" className="space-y-3">
                      {insights.lifestyle?.map((place, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                              <Coffee className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{place.name}</div>
                              <div className="text-sm text-gray-500">{place.type}</div>
                            </div>
                          </div>
                          <div className="text-sm text-gray-500">{place.distance}</div>
                        </div>
                      ))}
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Location data not available for this area
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Transport & Connectivity Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Car className="w-5 h-5 text-brand-500" />
                  Transport & Connectivity
                </CardTitle>
                <p className="text-sm text-gray-600">Travel times and access to major routes</p>
              </CardHeader>
              <CardContent>
                {loadingInsights ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
                  </div>
                ) : insights?.transport ? (
                  <div className="space-y-6">
                    {/* Public Transport */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Train className="w-4 h-4 text-brand-500" />
                        Public Transport
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {insights.transport.metro && (
                          <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                            <div className="font-medium text-red-800">Metro</div>
                            <div className="text-sm text-red-600">{insights.transport.metro.station}</div>
                            <div className="text-xs text-red-500 mt-1">{insights.transport.metro.distance} away</div>
                          </div>
                        )}
                        {insights.transport.tram && (
                          <div className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                            <div className="font-medium text-orange-800">Tram</div>
                            <div className="text-sm text-orange-600">{insights.transport.tram.station}</div>
                            <div className="text-xs text-orange-500 mt-1">{insights.transport.tram.distance} away</div>
                          </div>
                        )}
                        {insights.transport.monorail && (
                          <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                            <div className="font-medium text-blue-800">Monorail</div>
                            <div className="text-sm text-blue-600">{insights.transport.monorail.station}</div>
                            <div className="text-xs text-blue-500 mt-1">{insights.transport.monorail.distance} away</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Highway Access */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Navigation className="w-4 h-4 text-brand-500" />
                        Highway Access
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {insights.transport.highways?.map((highway, idx) => (
                          <Badge key={idx} variant="outline" className="text-gray-700 border-gray-300">
                            {highway}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Travel Times */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-500" />
                        Travel Times by Car
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {insights.transport.travel_times?.map((travel, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <div className="font-medium text-gray-900">{travel.destination}</div>
                              <div className="text-sm text-gray-500">{travel.distance}</div>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold text-brand-500">{travel.time}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Transport data not available for this area
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Property Market Insights Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-brand-500" />
                  {property.type === 'rent' ? 'Rental Market Insights' : 'Property Sales Insights'}
                </CardTitle>
                <p className="text-sm text-gray-600">
                  {property.type === 'rent' 
                    ? 'Rental market data powered by Dubai Land Department (DLD) contracts'
                    : 'Market data powered by Dubai Land Department (DLD) transactions'}
                </p>
              </CardHeader>
              <CardContent>
                {loadingInsights ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
                  </div>
                ) : marketData?.insights ? (
                  <div className="space-y-6">
                    {/* Current Area Stats */}
                    {marketData.insights.current_area && (
                      <div className="p-4 bg-gradient-to-r from-brand-50 to-purple-50 rounded-lg border border-brand-100">
                        <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          {property.location?.area} - {marketData.property_type}
                          <Badge variant="outline" className="text-brand-500 border-brand-200">
                            <Bed className="w-3 h-3 mr-1" />
                            {marketData.bedrooms === 0 ? 'Studio' : `${marketData.bedrooms} BR`}
                          </Badge>
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                          {/* Bedrooms */}
                          <div>
                            <div className="text-sm text-gray-500">Bedrooms</div>
                            <div className="text-lg font-bold text-brand-500 flex items-center gap-1">
                              <Bed className="w-4 h-4" />
                              {marketData.insights.current_area.rooms === 'Studio' ? 'Studio' : marketData.insights.current_area.rooms}
                            </div>
                          </div>
                          {/* Price/Rent */}
                          <div>
                            <div className="text-sm text-gray-500">
                              {property.type === 'rent' ? 'Avg. Annual Rent' : 'Avg. Price'}
                            </div>
                            <div className="text-lg font-bold text-brand-500">
                              AED {formatPrice(property.type === 'rent' 
                                ? marketData.insights.current_area.avg_rent 
                                : marketData.insights.current_area.avg_price)}
                            </div>
                          </div>
                          {/* Price/Rent per sq ft */}
                          <div>
                            <div className="text-sm text-gray-500">
                              {property.type === 'rent' ? 'Rent/sq ft' : 'Price/sq ft'}
                            </div>
                            <div className="text-lg font-bold text-gray-900">
                              AED {formatPrice(property.type === 'rent'
                                ? marketData.insights.current_area.avg_rent_sqft
                                : marketData.insights.current_area.avg_price_sqft)}
                            </div>
                          </div>
                          {/* Transactions/Contracts */}
                          <div>
                            <div className="text-sm text-gray-500">
                              {property.type === 'rent' ? 'Contracts' : 'Transactions'}
                            </div>
                            <div className="text-lg font-bold text-gray-900">
                              {property.type === 'rent'
                                ? marketData.insights.current_area.contracts
                                : marketData.insights.current_area.transactions}
                            </div>
                          </div>
                          {/* Trend */}
                          <div>
                            <div className="text-sm text-gray-500">Trend</div>
                            <div className={`text-lg font-bold flex items-center gap-1 ${
                              marketData.insights.current_area.trend?.startsWith('+') 
                                ? 'text-green-600' 
                                : 'text-red-600'
                            }`}>
                              {marketData.insights.current_area.trend?.startsWith('+') ? (
                                <TrendingUp className="w-4 h-4" />
                              ) : (
                                <TrendingDown className="w-4 h-4" />
                              )}
                              {marketData.insights.current_area.trend}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Comparison Table */}
                    {marketData.insights.comparables?.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">Compare with Nearby Areas</h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-200">
                                <th className="text-left py-3 px-2 font-semibold text-gray-700">Area</th>
                                <th className="text-right py-3 px-2 font-semibold text-gray-700">
                                  {property.type === 'rent' ? 'Avg. Rent/yr' : 'Avg. Price'}
                                </th>
                                <th className="text-right py-3 px-2 font-semibold text-gray-700">
                                  {property.type === 'rent' ? 'Rent/sq ft' : 'Price/sq ft'}
                                </th>
                                <th className="text-right py-3 px-2 font-semibold text-gray-700">
                                  {property.type === 'rent' ? 'Contracts' : 'Transactions'}
                                </th>
                                <th className="text-right py-3 px-2 font-semibold text-gray-700">Trend</th>
                              </tr>
                            </thead>
                            <tbody>
                              {marketData.insights.current_area && (
                                <tr className="border-b border-gray-100 bg-brand-50">
                                  <td className="py-3 px-2 font-medium text-brand-600">
                                    {marketData.insights.current_area.area} (Current)
                                  </td>
                                  <td className="text-right py-3 px-2 font-medium text-brand-600">
                                    AED {formatPrice(property.type === 'rent'
                                      ? marketData.insights.current_area.avg_rent
                                      : marketData.insights.current_area.avg_price)}
                                  </td>
                                  <td className="text-right py-3 px-2 text-brand-500">
                                    {formatPrice(property.type === 'rent'
                                      ? marketData.insights.current_area.avg_rent_sqft
                                      : marketData.insights.current_area.avg_price_sqft)}
                                  </td>
                                  <td className="text-right py-3 px-2 text-brand-500">
                                    {property.type === 'rent'
                                      ? marketData.insights.current_area.contracts
                                      : marketData.insights.current_area.transactions}
                                  </td>
                                  <td className={`text-right py-3 px-2 font-medium ${
                                    marketData.insights.current_area.trend?.startsWith('+')
                                      ? 'text-green-600'
                                      : 'text-red-600'
                                  }`}>
                                    {marketData.insights.current_area.trend}
                                  </td>
                                </tr>
                              )}
                              {marketData.insights.comparables.map((comp, idx) => (
                                <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-3 px-2 font-medium text-gray-900">{comp.area}</td>
                                  <td className="text-right py-3 px-2 text-gray-700">
                                    AED {formatPrice(property.type === 'rent' ? comp.avg_rent : comp.avg_price)}
                                  </td>
                                  <td className="text-right py-3 px-2 text-gray-600">
                                    {formatPrice(property.type === 'rent' ? comp.avg_rent_sqft : comp.avg_price_sqft)}
                                  </td>
                                  <td className="text-right py-3 px-2 text-gray-600">
                                    {property.type === 'rent' ? comp.contracts : comp.transactions}
                                  </td>
                                  <td className={`text-right py-3 px-2 font-medium ${
                                    comp.trend?.startsWith('+') ? 'text-green-600' : 'text-red-600'
                                  }`}>
                                    {comp.trend}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Data Source */}
                    <div className="text-xs text-gray-400 flex items-center gap-1 pt-2 border-t">
                      <Building2 className="w-3 h-3" />
                      Data source: Dubai Land Department via Dubai Pulse Open Data
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Market data not available for this area
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Agent Card */}
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Contact Agent</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-brand-100 rounded-full flex items-center justify-center">
                    <span className="text-lg font-bold text-brand-500">
                      {property.agent?.name?.charAt(0) || 'A'}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">{property.agent?.name || 'Agent'}</div>
                    <div className="text-sm text-gray-600">Property Agent</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <a
                    href={`tel:${property.agent?.phone}`}
                    className="flex items-center gap-2 text-gray-700 hover:text-brand-500 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    {property.agent?.phone}
                  </a>
                  <a
                    href={`mailto:${property.agent?.email}`}
                    className="flex items-center gap-2 text-gray-700 hover:text-brand-500 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    {property.agent?.email}
                  </a>
                </div>

                <form onSubmit={handleContactSubmit} className="space-y-3 pt-4 border-t">
                  <Input
                    placeholder="Your Name"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({...contactForm, name: e.target.value})}
                    required
                  />
                  <Input
                    type="email"
                    placeholder="Your Email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({...contactForm, email: e.target.value})}
                    required
                  />
                  <Input
                    type="tel"
                    placeholder="Your Phone"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({...contactForm, phone: e.target.value})}
                    required
                  />
                  <Textarea
                    placeholder="Message (optional)"
                    value={contactForm.message}
                    onChange={(e) => setContactForm({...contactForm, message: e.target.value})}
                    rows={3}
                  />
                  <Button type="submit" className="w-full bg-brand-400 hover:bg-brand-500 text-white">
                    Send Message
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {showLightbox && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
          <button
            onClick={() => setShowLightbox(false)}
            className="absolute top-4 right-4 p-2 text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-8 h-8" />
          </button>
          <img
            src={getImageUrl(property.images?.[currentImageIndex])}
            alt={property.title}
            className="max-w-[90vw] max-h-[90vh] object-contain"
          />
          {property.images?.length > 1 && (
            <>
              <button
                onClick={handlePrevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-white hover:bg-white/10 rounded-full transition-colors"
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                onClick={handleNextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-white hover:bg-white/10 rounded-full transition-colors"
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Virtual Tour Viewer */}
      {showVirtualTour && property.images && (
        <VirtualTourViewer
          panoramas={property.images.map((img, idx) => ({
            id: `pano_${idx}`,
            imageUrl: getImageUrl(img),
            title: `${property.title} - View ${idx + 1}`,
            hotspots: []
          }))}
          onClose={() => setShowVirtualTour(false)}
        />
      )}

      {/* Social Publish Modal */}
      {showSocialPublish && property && (
        <SocialPublishModal
          property={property}
          isOpen={showSocialPublish}
          onClose={() => setShowSocialPublish(false)}
        />
      )}
    </div>
  );
};

export default PropertyDetail;
