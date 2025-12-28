# PropertySense AI - Backend Integration Contracts

## Overview
This document outlines the API contracts, data models, and integration plan for PropertySense AI.

## Database Models

### Property Model
```python
{
    "_id": ObjectId,
    "title": str,
    "description": str,
    "price": int,
    "currency": str (default: "AED"),
    "type": str ("sale" | "rent"),
    "property_type": str ("Apartment" | "Villa" | "Townhouse" | "Penthouse" | "Commercial" | "Land"),
    "bedrooms": int,
    "bathrooms": int,
    "area": int,  # in sq ft
    "location": {
        "city": str,
        "area": str,
        "address": str
    },
    "images": [str],  # Array of image URLs/paths
    "features": [str],  # Array of feature names
    "agent": {
        "name": str,
        "phone": str,
        "email": str
    },
    "featured": bool,
    "verified": bool,
    "posted_date": datetime,
    "created_at": datetime,
    "updated_at": datetime
}
```

### User Model (Basic)
```python
{
    "_id": ObjectId,
    "name": str,
    "email": str,
    "phone": str,
    "created_at": datetime
}
```

### Favorite Model
```python
{
    "_id": ObjectId,
    "user_id": str,  # For now, using session/local storage
    "property_id": ObjectId,
    "created_at": datetime
}
```

## API Endpoints

### Properties

#### GET /api/properties
**Query Parameters:**
- type: "sale" | "rent"
- city: string
- area: string
- property_type: string
- bedrooms: number
- min_price: number
- max_price: number
- sort_by: "newest" | "price_asc" | "price_desc" | "area_desc"
- limit: number (default: 50)
- skip: number (default: 0)

**Response:**
```json
{
    "properties": [Property],
    "total": number,
    "page": number,
    "limit": number
}
```

#### GET /api/properties/:id
**Response:** Single Property object

#### POST /api/properties
**Request Body:**
```json
{
    "title": string,
    "description": string,
    "price": number,
    "type": "sale" | "rent",
    "property_type": string,
    "bedrooms": number,
    "bathrooms": number,
    "area": number,
    "location": {
        "city": string,
        "area": string,
        "address": string
    },
    "features": [string],
    "agent": {
        "name": string,
        "phone": string,
        "email": string
    },
    "images": [File] // multipart/form-data
}
```
**Response:** Created Property object

#### PUT /api/properties/:id
**Request Body:** Same as POST (partial updates allowed)
**Response:** Updated Property object

#### DELETE /api/properties/:id
**Response:** Success message

### Favorites

#### GET /api/favorites
**Query Parameters:**
- user_id: string (from session/local storage for now)

**Response:**
```json
{
    "favorites": [Property]  // Populated with full property data
}
```

#### POST /api/favorites
**Request Body:**
```json
{
    "user_id": string,
    "property_id": string
}
```
**Response:** Created Favorite object

#### DELETE /api/favorites/:property_id
**Query Parameters:**
- user_id: string

**Response:** Success message

### Other Endpoints

#### POST /api/valuation
**Request Body:**
```json
{
    "city": string,
    "area": string,
    "property_type": string,
    "bedrooms": number,
    "bathrooms": number,
    "sqft": number
}
```
**Response:**
```json
{
    "current_value": number,
    "six_month_forecast": number,
    "rental_value": number,
    "price_per_sqft": number,
    "market_trend": "up" | "down",
    "trend_percentage": number
}
```

#### POST /api/contact
**Request Body:**
```json
{
    "property_id": string,
    "name": string,
    "email": string,
    "phone": string,
    "message": string
}
```
**Response:** Success message

## Frontend Integration Plan

### Files to Update

1. **mockData.js** → Remove and replace with API calls
2. **Home.jsx** → Fetch featured properties from API
3. **Properties.jsx** → Fetch filtered properties from API
4. **PropertyDetail.jsx** → Fetch single property from API
5. **ListProperty.jsx** → POST new property with images to API
6. **Favorites.jsx** → Fetch user favorites from API
7. **Valuation.jsx** → POST valuation request to API

### New Utility Files

1. **src/utils/api.js** - API client with axios
2. **src/utils/constants.js** - API endpoints and constants
3. **src/context/AppContext.jsx** - Global state for user, favorites

## Image Upload Strategy

- Use multipart/form-data for image uploads
- Store images in `/app/backend/uploads/properties/` directory
- Serve static files via FastAPI StaticFiles
- Return image URLs in format: `${BACKEND_URL}/uploads/properties/{filename}`

## Mock Data Migration

Current mock data in `mockData.js` will be:
1. Seeded into MongoDB on first backend startup
2. Removed from frontend
3. All frontend components will fetch from backend APIs

## Authentication (Future)

For now, using simple user_id from local storage. Future implementation:
- JWT-based authentication
- User registration/login
- Protected routes for listing properties
- User profile management
