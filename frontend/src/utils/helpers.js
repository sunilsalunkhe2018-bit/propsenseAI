// Generate or get user ID from localStorage
export const getUserId = () => {
  let userId = localStorage.getItem('userId');
  if (!userId) {
    userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('userId', userId);
  }
  return userId;
};

// Format price
export const formatPrice = (price) => {
  if (price >= 1000000) {
    return `${(price / 1000000).toFixed(2)}M`;
  }
  return price.toLocaleString();
};

// Format date
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

// Get image URL (handle both local and external URLs)
export const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  if (imagePath.startsWith('http')) return imagePath;
  const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
  // Ensure path starts with /api/uploads for proper routing
  // Handle legacy paths that start with /uploads (without /api)
  if (imagePath.startsWith('/uploads/') && !imagePath.startsWith('/api/uploads/')) {
    imagePath = '/api' + imagePath;
  }
  return `${backendUrl}${imagePath}`;
};
