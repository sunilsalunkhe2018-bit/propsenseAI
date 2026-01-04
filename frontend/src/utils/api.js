import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Include cookies for authentication
});

// Properties
export const getProperties = (params = {}) => {
  return api.get('/properties', { params });
};

export const getProperty = (id) => {
  return api.get(`/properties/${id}`);
};

export const createProperty = (formData) => {
  return api.post('/properties', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    withCredentials: true, // Explicitly include cookies for authentication
  });
};

export const updateProperty = (id, data) => {
  return api.put(`/properties/${id}`, data);
};

export const deleteProperty = (id) => {
  return api.delete(`/properties/${id}`);
};

// Favorites
export const getFavorites = (userId) => {
  return api.get('/favorites', { params: { user_id: userId } });
};

export const addFavorite = (userId, propertyId) => {
  return api.post('/favorites', { user_id: userId, property_id: propertyId });
};

export const removeFavorite = (userId, propertyId) => {
  return api.delete(`/favorites/${propertyId}`, { params: { user_id: userId } });
};

// Valuation
export const getValuation = (data) => {
  return api.post('/valuation', data);
};

// Contact
export const contactAgent = (data) => {
  return api.post('/contact', data);
};

// AI Services
export const getAIRecommendations = (userProfile) => {
  return api.post('/ai/recommendations', userProfile);
};

export const getAIMarketInsights = (location = null) => {
  return api.get('/ai/market-insights', { params: { location } });
};

export const compareProperties = (propertyIds) => {
  return api.post('/ai/compare', propertyIds);
};

// Location Insights
export const getLocationInsights = (area) => {
  return api.get(`/location-insights/${encodeURIComponent(area)}`);
};

// Market Insights (DLD Data)
export const getMarketInsights = (area, propertyType = 'Apartment', bedrooms = 2, transactionType = 'sale') => {
  return api.get(`/market-insights/${encodeURIComponent(area)}`, {
    params: { property_type: propertyType, bedrooms, transaction_type: transactionType }
  });
};

// Express Interest in a Property
export const expressInterest = (propertyId) => {
  return api.post(`/express-interest?property_id=${propertyId}`);
};

// Lead Notifications
export const getLeadNotifications = () => {
  return api.get('/leads/notifications');
};

export default api;
