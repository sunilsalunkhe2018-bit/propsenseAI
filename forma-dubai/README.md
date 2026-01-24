# Form A Dubai

**Property Authorization Management for Dubai Brokers**

Form A Dubai is a standalone application that helps real estate brokers in Dubai manage Form A (property marketing authorization) contracts with property owners.

## Features

### For Brokers
- 📝 Create and manage Form A applications
- 📄 Upload required documents (Title Deed, Emirates ID, etc.)
- ✍️ Generate and sign NOC (No Objection Certificate)
- 📋 Copy-to-clipboard for DLD portal form fields
- 🔗 Deep linking to Dubai Land Department portal
- 📊 Dashboard with application statistics
- 📱 Track applications through workflow stages

### For Property Owners
- 🔐 Dedicated owner portal
- ✅ Review and approve/reject authorization requests
- ✍️ E-signature for NOC documents
- 🔑 API integration for external systems

## Tech Stack

- **Frontend**: React 18, TailwindCSS, react-signature-canvas
- **Backend**: FastAPI, Python 3.11+
- **Database**: MongoDB

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- MongoDB

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env
# Edit .env with your MongoDB URL

# Run server
uvicorn server:app --host 0.0.0.0 --port 8002 --reload
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
yarn install

# Copy environment file
cp .env.example .env
# Edit .env with your API URL

# Run development server
yarn start
```

## Environment Variables

### Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=forma_dubai
FRONTEND_URL=http://localhost:3001
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:8002
REACT_APP_NAME=Form A Dubai
```

## API Endpoints

### Broker APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/broker/register` | POST | Register new broker |
| `/api/broker/login` | POST | Broker login |
| `/api/broker/profile` | GET | Get broker profile |
| `/api/applications` | POST | Create application |
| `/api/applications` | GET | List applications |
| `/api/applications/{id}` | GET | Get application |
| `/api/applications/{id}` | PUT | Update application |
| `/api/applications/{id}/documents` | POST | Upload document |
| `/api/applications/{id}/generate-noc` | POST | Generate NOC |
| `/api/applications/{id}/sign-noc` | POST | Sign NOC |
| `/api/dashboard/stats` | GET | Dashboard statistics |

### Owner APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/owner/register` | POST | Register owner |
| `/api/owner/login` | POST | Owner login |
| `/api/owner/dashboard` | GET | Owner dashboard |
| `/api/owner/approve/{id}` | POST | Approve/reject |
| `/api/owner/api-keys` | POST/GET/DELETE | Manage API keys |

### REST API for External Systems
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/api/v1/authorizations` | GET | List authorizations |
| `/api/api/v1/authorizations/{id}` | GET | Get authorization |
| `/api/api/v1/authorizations/{id}/approve` | POST | Approve authorization |

## Deployment

### Docker (Coming Soon)

```bash
docker-compose up -d
```

### Manual Deployment

1. Deploy MongoDB
2. Deploy backend to any Python hosting (Heroku, Railway, AWS, etc.)
3. Deploy frontend to Vercel, Netlify, or any static hosting
4. Update environment variables

## License

Proprietary - All rights reserved

## Support

For support, email support@forma-dubai.ae
