# 3D Virtual Tour Feature - API Integration Guide

## Overview
The VR conversion service is designed with a pluggable architecture that allows easy switching between different VR service providers.

## Architecture

### Service Abstraction Layer
Location: `/app/frontend/src/services/vrService.js`

The service provides a unified interface for:
- Converting 2D images to 360° VR tours
- Uploading images to VR platforms
- Retrieving tour data

### Supported Providers

#### 1. Mock Service (Default - Currently Active)
- **Purpose**: Development and demo
- **Features**: Simulates VR conversion with 2-second delay
- **No API Key Required**

#### 2. Matterport Integration
- **API URL**: `https://api.matterport.com/api/v1`
- **Authentication**: Bearer token
- **Setup**: Get API key from Matterport dashboard

#### 3. CloudPano Integration
- **API URL**: `https://api.cloudpano.com/v1`
- **Authentication**: API key
- **Setup**: Register at cloudpano.com

#### 4. Custom AI Service
- **Purpose**: For custom ML-based conversion
- **Configuration**: Custom API URL and key

## Switching Providers

### Step 1: Update Configuration
Edit `/app/frontend/src/services/vrService.js`:

```javascript
const vrServiceConfig = {
  provider: 'matterport', // Change this: 'mock', 'matterport', 'cloudpano', 'custom'
  apiKey: process.env.REACT_APP_VR_API_KEY || '',
  apiUrl: process.env.REACT_APP_VR_API_URL || ''
};
```

### Step 2: Set Environment Variables
Add to `/app/frontend/.env`:

```bash
# For Matterport
REACT_APP_VR_API_KEY=your_matterport_api_key

# For CloudPano
REACT_APP_VR_API_KEY=your_cloudpano_api_key

# For Custom Service
REACT_APP_VR_API_URL=https://your-api-url.com
REACT_APP_VR_API_KEY=your_custom_api_key
```

### Step 3: Implement Provider Methods (if needed)

For Matterport, update the `MatterportService` class:

```javascript
async convertToVR(images, options = {}) {
  const formData = new FormData();
  images.forEach((img, idx) => {
    formData.append(`image_${idx}`, img);
  });
  formData.append('options', JSON.stringify(options));

  const response = await fetch(`${this.apiUrl}/models`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${this.apiKey}`
    },
    body: formData
  });

  return await response.json();
}
```

## API Response Format

All providers should return this standardized format:

```javascript
{
  success: true,
  tourId: "unique_tour_id",
  panoramas: [
    {
      id: "pano_0",
      imageUrl: "https://...",
      title: "Living Room",
      hotspots: [
        { x: 50, y: 50, icon: '+', onClick: function }
      ]
    }
  ],
  metadata: {
    totalScenes: 3,
    createdAt: "2025-01-14T10:00:00Z",
    provider: "matterport"
  }
}
```

## Usage in Components

### VirtualTourUpload Component
Location: `/app/frontend/src/components/VirtualTourUpload.jsx`

```javascript
import { vrService } from '../services/vrService';

// Convert images to VR
const result = await vrService.convertToVR(imageUrls, { titles });
```

### VirtualTourViewer Component
Location: `/app/frontend/src/components/VirtualTourViewer.jsx`

```javascript
<VirtualTourViewer
  panoramas={result.panoramas}
  onClose={() => setShowViewer(false)}
/>
```

## Backend Integration (Optional)

If you want to store VR tour data in MongoDB, add this to your property model:

```python
# backend/models.py
class Property(PropertyBase):
    # ... existing fields
    virtual_tour: Optional[dict] = None  # Store VR tour data
```

Then update the property creation endpoint to accept VR tour data:

```python
# backend/routes.py
@router.post("/properties")
async def create_property(
    # ... existing parameters
    virtual_tour: Optional[str] = Form(None)  # JSON string
):
    property_doc = {
        # ... existing fields
        "virtual_tour": json.loads(virtual_tour) if virtual_tour else None
    }
```

## Testing the Integration

### 1. Test Mock Service (Current)
```bash
# No setup needed, works out of the box
# Upload images via List Property page
# Click "Convert to Virtual Tour"
# Preview the 360° viewer
```

### 2. Test with Real API
```bash
# Set your API key
echo "REACT_APP_VR_API_KEY=your_key" >> /app/frontend/.env

# Update vrServiceConfig provider
# Restart frontend: sudo supervisorctl restart frontend

# Test the conversion flow
```

## Features

### Current Implementation
- ✅ 360° panoramic viewer
- ✅ Drag-to-rotate navigation
- ✅ Zoom in/out controls
- ✅ Multi-scene support with thumbnails
- ✅ Hotspot support for interactive elements
- ✅ Fullscreen immersive mode

### Future Enhancements
- 🔄 WebXR support for VR headsets
- 🔄 Floor plan navigation
- 🔄 Virtual furniture placement
- 🔄 Measurement tools
- 🔄 Video walkthrough support
- 🔄 AI-powered scene stitching

## API Comparison

| Provider | Pros | Cons | Cost |
|----------|------|------|------|
| **Matterport** | Industry leader, high quality | Expensive, requires hardware | $99+/month |
| **CloudPano** | Easy to use, affordable | Limited features | $29+/month |
| **Custom AI** | Full control, custom features | Development effort | Variable |
| **Mock** | Free, instant testing | Not production-ready | Free |

## Troubleshooting

### CORS Issues
If you encounter CORS errors with external APIs, add proxy configuration:

```javascript
// In package.json
"proxy": "https://api.your-vr-provider.com"
```

### Image Size Limits
Most APIs have size limits. Compress images before upload:

```javascript
// Example compression before upload
const compressedImages = await Promise.all(
  images.map(img => compressImage(img, { maxWidth: 4096 }))
);
```

### Rate Limiting
Implement queuing for bulk uploads:

```javascript
async function uploadBatch(images, batchSize = 5) {
  for (let i = 0; i < images.length; i += batchSize) {
    const batch = images.slice(i, i + batchSize);
    await Promise.all(batch.map(img => vrService.uploadImages([img])));
  }
}
```

## Support

For issues or questions about integrating specific VR providers:
1. Check provider documentation
2. Review their API changelog
3. Contact their support team
4. Update the service implementation accordingly

The abstraction layer ensures that provider-specific details don't leak into your UI components, making it easy to switch or support multiple providers simultaneously.
