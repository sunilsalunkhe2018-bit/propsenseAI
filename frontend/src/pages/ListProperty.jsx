import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  X,
  MapPin,
  Home,
  DollarSign,
  Bed,
  Bath,
  Maximize,
  Sparkles,
  Image as ImageIcon,
  CheckCircle,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { toast } from '../hooks/use-toast';
import { cities, areas, propertyTypes } from '../mockData';
import { createProperty } from '../utils/api';
import VirtualTourUpload from '../components/VirtualTourUpload';
import { useAuth } from '../context/AuthContext';

const ListProperty = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, canListProperty } = useAuth();
  const [step, setStep] = useState(1);
  const [images, setImages] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [generatingDescription, setGeneratingDescription] = useState(false);
  const [virtualTour, setVirtualTour] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Redirect if not authenticated or doesn't have permission
  useEffect(() => {
    if (!isAuthenticated) {
      toast({
        title: 'Authentication Required',
        description: 'Please login to list a property',
        variant: 'destructive',
      });
      navigate('/login');
    } else if (!canListProperty()) {
      toast({
        title: 'Permission Denied',
        description: 'Only Sellers, Agents, and Admins can list properties',
        variant: 'destructive',
      });
      navigate('/');
    }
  }, [isAuthenticated, canListProperty, navigate]);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    type: 'sale',
    propertyType: '',
    bedrooms: '',
    bathrooms: '',
    area: '',
    city: '',
    areaLocation: '',
    address: '',
    features: []
  });

  const availableFeatures = [
    'Balcony', 'Pool', 'Gym', 'Parking', 'Security', 'Central AC',
    'Garden', 'Beach Access', 'Smart Home', 'Maid Room', 'Study',
    'BBQ Area', 'Pet Friendly', 'Furnished', 'Sea View', 'Golf Course View'
  ];

  // Handle image upload
  const handleImageUpload = (files) => {
    const newImages = Array.from(files).map(file => ({
      file,
      preview: URL.createObjectURL(file),
      id: Math.random().toString(36).substr(2, 9)
    }));
    setImages([...images, ...newImages]);
    toast({
      title: 'Images uploaded',
      description: `${newImages.length} image(s) added successfully`,
    });
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageUpload(e.dataTransfer.files);
    }
  };

  const removeImage = (id) => {
    setImages(images.filter(img => img.id !== id));
  };

  // AI Description Generator (Mock)
  const generateDescription = () => {
    setGeneratingDescription(true);
    setTimeout(() => {
      const descriptions = [
        `Stunning ${formData.bedrooms || '2'}-bedroom ${formData.propertyType || 'apartment'} located in the heart of ${formData.areaLocation || 'prime location'}. This exceptional property features modern design with premium finishes throughout. Enjoy breathtaking views and world-class amenities including ${formData.features.slice(0, 3).join(', ') || 'pool, gym, and parking'}. Perfect for those seeking luxury living in ${formData.city || 'UAE'}.`,
        `Discover this exquisite ${formData.propertyType || 'property'} offering ${formData.bedrooms || '2'} spacious bedrooms and ${formData.bathrooms || '2'} elegant bathrooms. Situated in the prestigious ${formData.areaLocation || 'area'}, this home combines comfort with sophistication. Features include ${formData.features.slice(0, 3).join(', ') || 'modern amenities'} and spans ${formData.area || '1500'} sq ft of thoughtfully designed living space.`,
        `Premium ${formData.propertyType || 'residence'} in ${formData.areaLocation || 'sought-after location'}, ${formData.city || 'UAE'}. This ${formData.bedrooms || '2'}-bedroom gem showcases contemporary architecture and high-end finishes. Residents enjoy access to ${formData.features.slice(0, 2).join(' and ') || 'exclusive facilities'}. An ideal choice for discerning buyers seeking quality and location.`
      ];
      const randomDescription = descriptions[Math.floor(Math.random() * descriptions.length)];
      setFormData({ ...formData, description: randomDescription });
      setGeneratingDescription(false);
      toast({
        title: 'AI Description Generated!',
        description: 'Feel free to edit and customize',
      });
    }, 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (isSubmitting) return;
    setIsSubmitting(true);
    
    try {
      // Create FormData for multipart upload
      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('price', formData.price);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('property_type', formData.propertyType);
      formDataToSend.append('bedrooms', formData.bedrooms);
      formDataToSend.append('bathrooms', formData.bathrooms);
      formDataToSend.append('area', formData.area);
      formDataToSend.append('city', formData.city);
      formDataToSend.append('area_location', formData.areaLocation);
      formDataToSend.append('address', formData.address || '');
      formDataToSend.append('features', JSON.stringify(formData.features));
      formDataToSend.append('agent_name', user?.name || 'PropSense Agent');
      formDataToSend.append('agent_phone', '+971 50 123 4567');
      formDataToSend.append('agent_email', user?.email || 'agent@propsense.ae');
      formDataToSend.append('featured', 'false');
      
      // Append image files
      images.forEach((img) => {
        formDataToSend.append('images', img.file);
      });
      
      const response = await createProperty(formDataToSend);
      const data = response.data;
      
      // Check if property needs approval
      if (data._message) {
        toast({
          title: 'Property Submitted',
          description: data._message,
        });
      } else {
        toast({
          title: 'Property Listed Successfully!',
          description: 'Your property is now live on PropSense AI',
        });
      }
      
      setTimeout(() => {
        navigate('/properties');
      }, 2000);
    } catch (error) {
      console.error('Error creating property:', error);
      
      // Handle specific error cases
      if (error.response?.status === 401) {
        toast({
          title: 'Authentication Required',
          description: 'Please login to list a property',
          variant: 'destructive',
        });
        navigate('/login');
      } else if (error.response?.status === 403) {
        toast({
          title: 'Permission Denied',
          description: 'You do not have permission to list properties',
          variant: 'destructive',
        });
      } else if (error.response?.status === 422) {
        const detail = error.response?.data?.detail;
        let errorMsg = 'Please check all required fields are filled correctly';
        if (Array.isArray(detail)) {
          errorMsg = detail.map(e => e.msg || e.message).join(', ');
        } else if (typeof detail === 'string') {
          errorMsg = detail;
        }
        toast({
          title: 'Validation Error',
          description: errorMsg,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: error.response?.data?.detail || 'Failed to list property. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleFeature = (feature) => {
    const updatedFeatures = formData.features.includes(feature)
      ? formData.features.filter(f => f !== feature)
      : [...formData.features, feature];
    setFormData({ ...formData, features: updatedFeatures });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white">
                  Premium Feature
                </Badge>
                <Badge variant="outline" className="text-indigo-600 border-indigo-600">
                  <Sparkles className="w-3 h-3 mr-1" />
                  AI-Powered
                </Badge>
              </div>
              <h1 className="text-3xl font-bold text-gray-900">List Your Property</h1>
              <p className="text-gray-600 mt-1">Upload images and details to list in minutes</p>
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step >= s
                      ? 'bg-indigo-500 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit}>
          {/* Step 1: Images */}
          {step === 1 && (
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <ImageIcon className="w-6 h-6 mr-2 text-indigo-600" />
                  Upload Property Images
                </CardTitle>
                <p className="text-gray-600">Add high-quality photos to attract buyers</p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Drag & Drop Area */}
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
                    dragActive
                      ? 'border-indigo-600 bg-indigo-50'
                      : 'border-gray-300 hover:border-indigo-400'
                  }`}
                >
                  <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Drag & Drop Images Here
                  </h3>
                  <p className="text-gray-600 mb-4">or click to browse</p>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e.target.files)}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload">
                    <Button type="button" className="bg-indigo-500 hover:bg-indigo-500 text-white" asChild>
                      <span>Choose Files</span>
                    </Button>
                  </label>
                  <p className="text-sm text-gray-500 mt-4">
                    Supports: JPG, PNG, WEBP (Max 10MB each)
                  </p>
                </div>

                {/* Image Preview Grid */}
                {images.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Uploaded Images ({images.length})
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {images.map((img, index) => (
                        <div key={img.id} className="relative group">
                          <img
                            src={img.preview}
                            alt={`Property ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          {index === 0 && (
                            <Badge className="absolute top-2 left-2 bg-indigo-500 text-white">
                              Cover
                            </Badge>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(img.id)}
                            className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-4">
                  <Button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={images.length === 0}
                    className="bg-indigo-500 hover:bg-indigo-500 text-white"
                  >
                    Next: Property Details
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Property Details */}
          {step === 2 && (
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <Home className="w-6 h-6 mr-2 text-indigo-600" />
                  Property Details
                </CardTitle>
                <p className="text-gray-600">Provide key information about your property</p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Type Selection */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Listing Type *
                    </label>
                    <Select
                      value={formData.type}
                      onValueChange={(value) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sale">For Sale</SelectItem>
                        <SelectItem value="rent">For Rent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Property Type *
                    </label>
                    <Select
                      value={formData.propertyType}
                      onValueChange={(value) => setFormData({ ...formData, propertyType: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {propertyTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Property Title *</label>
                  <Input
                    placeholder="e.g., Luxury 2BR Apartment in Downtown Dubai"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                {/* Location */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <MapPin className="w-4 h-4 mr-1 text-indigo-600" />
                      City *
                    </label>
                    <Select
                      value={formData.city}
                      onValueChange={(value) =>
                        setFormData({ ...formData, city: value, areaLocation: '' })
                      }
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select city" />
                      </SelectTrigger>
                      <SelectContent>
                        {cities.map((city) => (
                          <SelectItem key={city} value={city}>
                            {city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <MapPin className="w-4 h-4 mr-1 text-indigo-600" />
                      Area *
                    </label>
                    <Select
                      value={formData.areaLocation}
                      onValueChange={(value) => setFormData({ ...formData, areaLocation: value })}
                      disabled={!formData.city}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select area" />
                      </SelectTrigger>
                      <SelectContent>
                        {formData.city &&
                          areas[formData.city]?.map((area) => (
                            <SelectItem key={area} value={area}>
                              {area}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Street Address</label>
                  <Input
                    placeholder="Building name, street, etc."
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>

                {/* Property Specs */}
                <div className="grid md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <DollarSign className="w-4 h-4 mr-1 text-indigo-600" />
                      Price (AED) *
                    </label>
                    <Input
                      type="number"
                      placeholder="2500000"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <Bed className="w-4 h-4 mr-1 text-indigo-600" />
                      Bedrooms *
                    </label>
                    <Input
                      type="number"
                      min="0"
                      placeholder="2"
                      value={formData.bedrooms}
                      onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <Bath className="w-4 h-4 mr-1 text-indigo-600" />
                      Bathrooms *
                    </label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="2"
                      value={formData.bathrooms}
                      onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <Maximize className="w-4 h-4 mr-1 text-indigo-600" />
                      Area (sq ft) *
                    </label>
                    <Input
                      type="number"
                      placeholder="1450"
                      value={formData.area}
                      onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Features & Amenities */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-700">
                    Features & Amenities
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {availableFeatures.map((feature) => (
                      <div key={feature} className="flex items-center space-x-2">
                        <Checkbox
                          id={feature}
                          checked={formData.features.includes(feature)}
                          onCheckedChange={() => toggleFeature(feature)}
                        />
                        <label
                          htmlFor={feature}
                          className="text-sm text-gray-700 cursor-pointer"
                        >
                          {feature}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setStep(3)}
                    className="bg-indigo-500 hover:bg-indigo-500 text-white"
                  >
                    Next: Description
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Description & Preview */}
          {step === 3 && (
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <Sparkles className="w-6 h-6 mr-2 text-indigo-600" />
                  Description & Preview
                </CardTitle>
                <p className="text-gray-600">Add a compelling description or let AI help you</p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* AI Description Generator */}
                <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-lg p-6 border-2 border-indigo-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                        <Sparkles className="w-5 h-5 mr-2 text-indigo-600" />
                        AI Description Generator
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Generate a professional property description instantly
                      </p>
                    </div>
                    <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white">
                      Premium
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    onClick={generateDescription}
                    disabled={generatingDescription || !formData.propertyType}
                    className="w-full bg-gradient-to-r from-indigo-400 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 text-white"
                  >
                    {generatingDescription ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        Generating with AI...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Generate Description
                      </>
                    )}
                  </Button>
                </div>

                {/* Description Textarea */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Property Description *
                  </label>
                  <Textarea
                    rows={8}
                    placeholder="Describe your property in detail..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    className="resize-none"
                  />
                  <p className="text-sm text-gray-500">
                    {formData.description.length} characters
                  </p>
                </div>

                {/* Preview */}
                {formData.description && (
                  <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Preview</h3>
                    <div className="space-y-3">
                      <div>
                        <span className="text-2xl font-bold text-indigo-600">
                          AED {parseInt(formData.price || 0).toLocaleString()}
                        </span>
                        {formData.type === 'rent' && (
                          <span className="text-sm text-gray-600 ml-2">/ year</span>
                        )}
                      </div>
                      <h4 className="text-xl font-semibold text-gray-900">{formData.title}</h4>
                      <p className="text-gray-600 flex items-center">
                        <MapPin className="w-4 h-4 mr-1 text-indigo-600" />
                        {formData.areaLocation}, {formData.city}
                      </p>
                      <div className="flex gap-4 text-sm text-gray-600">
                        <span>{formData.bedrooms || 0} Beds</span>
                        <span>•</span>
                        <span>{formData.bathrooms || 0} Baths</span>
                        <span>•</span>
                        <span>{formData.area || 0} sq ft</span>
                      </div>
                      <p className="text-gray-700 leading-relaxed">{formData.description}</p>
                      {formData.features.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {formData.features.map((feature) => (
                            <Badge key={feature} variant="outline" className="text-indigo-600">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-between pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setStep(4)}
                    disabled={!formData.description}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white"
                  >
                    Next: Virtual Tour
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 4: Virtual Tour (Optional) */}
          {step === 4 && (
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <Sparkles className="w-6 h-6 mr-2 text-indigo-500" />
                  3D Virtual Tour (Optional)
                </CardTitle>
                <p className="text-gray-600">Add an immersive 360° tour to showcase your property</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <VirtualTourUpload 
                  onTourCreated={(tour) => {
                    setVirtualTour(tour);
                    toast({
                      title: 'Virtual Tour Added!',
                      description: 'Your property now has a 3D virtual tour',
                    });
                  }}
                />

                <div className="flex justify-between pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(3)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <div className="flex gap-3">
                    <Button
                      type="submit"
                      variant="outline"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Submitting...' : 'Skip Virtual Tour'}
                    </Button>
                    <Button
                      type="submit"
                      onClick={handleSubmit}
                      disabled={!virtualTour || isSubmitting}
                      className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Publish with Virtual Tour
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </form>
      </div>
    </div>
  );
};

export default ListProperty;
