import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Bed, Bath, Maximize, MapPin, CheckCircle, Hand, Loader2 } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { toast } from '../hooks/use-toast';
import { getImageUrl, formatPrice } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const PropertyCard = ({ property }) => {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isInterested, setIsInterested] = useState(false);
  const [loadingInterest, setLoadingInterest] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorite(!isFavorite);
    toast({
      title: isFavorite ? 'Removed from favorites' : 'Added to favorites',
      description: property.title,
    });
  };

  const handleExpressInterest = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
      toast({
        title: 'Please sign in',
        description: 'You need to be logged in to express interest',
        variant: 'destructive'
      });
      navigate('/login');
      return;
    }
    
    setLoadingInterest(true);
    try {
      const response = await api.post(`/express-interest?property_id=${property._id}`);
      setIsInterested(true);
      toast({
        title: response.data.is_new ? 'Interest Expressed!' : 'Already Interested',
        description: response.data.is_new 
          ? 'The agent will contact you soon.' 
          : 'Your interest was recorded earlier.',
      });
    } catch (error) {
      console.error('Error expressing interest:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to express interest',
        variant: 'destructive'
      });
    } finally {
      setLoadingInterest(false);
    }
  };

  return (
    <Link to={`/property/${property._id}`}>
      <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 group">
        {/* Image */}
        <div className="relative h-56 overflow-hidden">
          <img
            src={getImageUrl(property.images[0])}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
          
          {/* Favorite Button */}
          <div className="absolute top-3 right-3 flex gap-2">
            <button
              onClick={handleFavorite}
              className="p-2 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors"
            >
              <Heart
                className={`w-5 h-5 ${
                  isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'
                }`}
              />
            </button>
          </div>

          {/* I'm Interested Button */}
          <button
            onClick={handleExpressInterest}
            disabled={loadingInterest || isInterested}
            className={`absolute bottom-3 right-3 px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 text-sm font-medium transition-all ${
              isInterested 
                ? 'bg-green-500 text-white cursor-default'
                : 'bg-white text-brand-600 hover:bg-brand-50 hover:scale-105'
            }`}
          >
            {loadingInterest ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isInterested ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Interested
              </>
            ) : (
              <>
                <Hand className="w-4 h-4" />
                I&apos;m Interested
              </>
            )}
          </button>

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {property.featured && (
              <Badge className="bg-yellow-500 text-white font-semibold">
                Featured
              </Badge>
            )}
            {property.verified && (
              <Badge className="bg-brand-400 text-white flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Verified
              </Badge>
            )}
          </div>

          {/* Type Badge */}
          <Badge className="absolute bottom-3 left-3 bg-black/70 text-white">
            For {property.type === 'sale' ? 'Sale' : 'Rent'}
          </Badge>
        </div>

        <CardContent className="p-4">
          {/* Price */}
          <div className="mb-2">
            <span className="text-2xl font-bold text-gray-900">
              AED {formatPrice(property.price)}
            </span>
            {property.type === 'rent' && (
              <span className="text-sm text-gray-600 ml-1">/ year</span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-brand-500 transition-colors">
            {property.title}
          </h3>

          {/* Location */}
          <div className="flex items-center text-sm text-gray-600 mb-3">
            <MapPin className="w-4 h-4 mr-1 text-brand-500" />
            {property.location.area}, {property.location.city}
          </div>

          {/* Property Details */}
          <div className="flex items-center gap-4 text-sm text-gray-600 pb-3 border-b border-gray-200">
            {property.bedrooms > 0 ? (
              <div className="flex items-center">
                <Bed className="w-4 h-4 mr-1 text-brand-500" />
                {property.bedrooms} Beds
              </div>
            ) : (
              <div className="flex items-center">
                <Bed className="w-4 h-4 mr-1 text-brand-500" />
                Studio
              </div>
            )}
            <div className="flex items-center">
              <Bath className="w-4 h-4 mr-1 text-brand-500" />
              {property.bathrooms} Baths
            </div>
            <div className="flex items-center">
              <Maximize className="w-4 h-4 mr-1 text-brand-500" />
              {property.area} sq ft
            </div>
          </div>

          {/* Property Type & Agent */}
          <div className="flex items-center justify-between mt-3">
            <span className="text-sm font-medium text-gray-700">
              {property.propertyType}
            </span>
            <span className="text-sm text-gray-600">
              {property.agent.name}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default PropertyCard;
