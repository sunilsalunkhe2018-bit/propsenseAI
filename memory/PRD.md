# PropertySense AI - Product Requirements Document

## Original Problem Statement
Build a comprehensive real estate platform for Dubai with AI-powered features, agent/seller dashboards, and property management capabilities.

## Architecture Update (February 2025)
**Form A Dubai has been extracted as a standalone application** located at `/app/forma-dubai/`. The redundant Form A code has been **removed from PropertySense** to eliminate code duplication and maintenance overhead.

- **PropertySense (This App)**: Main real estate portal at `/app/backend` and `/app/frontend`
- **Form A Dubai (Standalone)**: Separate application at `/app/forma-dubai/` with its own backend/frontend

---

## What's Been Implemented

### PropertySense Core Features
- [x] Complete Authentication & Authorization (RBAC)
- [x] Agent/Seller Registration with enhanced fields
- [x] Agent Dashboard with stats and lead management
- [x] Property Listings with approval workflow
- [x] Lead Management with auto-creation from inquiries
- [x] AI Features (Recommendations, Insights, Comparison, Valuation)
- [x] Google OAuth integration
- [x] Admin Dashboard
- [x] SSO Routes (`/api/sso/*`) for cross-app authentication to Form A Dubai
- [x] Searchable dropdowns across all forms
- [x] Building selection in Valuation (based on Area)

### Rent Collection & Payment Tracking (NEW - February 2025)
- [x] Invoice management (create, update, send, delete)
- [x] Payment recording with automatic invoice status updates
- [x] VAT-compliant receipt generation
- [x] Automatic payment reminders (7 days, 3 days, due day, overdue)
- [x] Collection statistics and monthly breakdown
- [x] **Stripe online payment** for tenants (`/pay/:invoiceId`)
- [x] **Automated recurring invoice generation** (`/api/scheduler/generate-invoices`)
- [x] Payment link copying for sharing with tenants

### Form A Dubai (Standalone - `/app/forma-dubai/`)
**Note**: This is a separate application. See `/app/forma-dubai/` for its codebase.
- Broker dashboard, application management, document upload
- Owner portal with approval workflow
- SSO integration with PropertySense
- Stripe payments and Twilio WhatsApp notifications (scaffolded)

---

## Tech Stack
- **Frontend**: React, TailwindCSS, Shadcn/UI
- **Backend**: FastAPI, Python
- **Database**: MongoDB
- **Auth**: Session-based authentication, Token-based SSO

---

## API Endpoints (PropertySense)

### Rent Collection APIs (NEW)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/rent-collection/invoices` | GET/POST | List/Create invoices |
| `/api/rent-collection/invoices/{id}` | GET/PUT/DELETE | Manage invoice |
| `/api/rent-collection/invoices/{id}/send` | POST | Send invoice to tenant |
| `/api/rent-collection/payments` | GET/POST | List/Record payments |
| `/api/rent-collection/payments/{id}/receipt` | GET | Get VAT receipt |
| `/api/rent-collection/statistics` | GET | Collection statistics |
| `/api/rent-collection/reminders` | GET | Payment reminders |

### Tenant Payment APIs (Stripe)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/tenant-payments/invoice/{id}` | GET | Get invoice for payment |
| `/api/tenant-payments/checkout/{id}` | POST | Create Stripe checkout |
| `/api/tenant-payments/checkout/status/{id}` | GET | Check payment status |

### Invoice Scheduler APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/scheduler/generate-invoices` | POST | Trigger invoice generation |
| `/api/scheduler/status` | GET | Get scheduler status |

### SSO APIs (For Form A Dubai Integration)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/sso/generate-token` | POST | Generate SSO token for authenticated user |
| `/api/sso/validate-token` | POST | Validate SSO token and create Form A session |
| `/api/sso/user-info` | GET | Get current user SSO status |

### Core APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/*` | Various | Authentication routes |
| `/api/admin/*` | Various | Admin dashboard routes |
| `/api/agent/*` | Various | Agent dashboard routes |
| `/api/properties/*` | Various | Property management |
| `/api/leads/*` | Various | Lead management |
| `/api/chat/*` | Various | AI chat features |

---

## Database Collections (PropertySense)
- `users` - User accounts
- `properties` - Property listings
- `leads` - Lead records
- `chat_history` - AI chat history
- `user_sessions` - Shared session storage for SSO

---

## Prioritized Backlog

### P0 (Critical)
- [x] ~~Remove redundant Form A code from PropertySense~~ (DONE - Feb 2025)
- [ ] Fix broken PropertySense local development environment

### P1 (High Priority - from Competitive Analysis)
- [ ] Rent vs Buy Calculator
- [ ] Verified Listings badge UI
- [ ] Enhanced search filters (Pet-friendly, Chiller-free, View type)

### P2 (Medium Priority)
- [ ] Mortgage Calculator
- [ ] Area Price Maps
- [ ] Commercial Properties section
- [ ] Property Management Phase 2: Rent Collection
- [ ] Property Management Phase 3: Maintenance Ticketing

### P3 (Future)
- [ ] AI Property Valuation Tool
- [ ] Off-Plan Projects section
- [ ] Developer Profiles
- [ ] Mobile App (iOS/Android)
- [ ] 3D Virtual Tour solution

---

## Test Credentials
- **Admin**: admin@propertysense.ai / admin123
- **Seller**: seller@propertysense.ai / seller123

---

## URLs
- **PropertySense**: `/` (main app)
- **Form A Dubai**: Separate app at `/app/forma-dubai/`

---

## Cleanup Completed (February 2025)
Removed redundant Form A code from PropertySense:
- Deleted: `forma_models.py`, `forma_routes.py`, `forma_pdf_service.py`
- Deleted: `forma_payment_routes.py`, `forma_notification_routes.py`, `stripe_webhook_routes.py`
- Deleted: `/frontend/src/pages/forma/` directory
- Deleted: `/frontend/src/utils/formaApi.js`
- Deleted: `/frontend/src/pages/FormaSSOCallback.jsx`
- Updated: `server.py` to remove forma route imports
- Updated: `App.js` to remove forma routes and imports

## AWS Fargate Deployment (February 2025)
Created comprehensive deployment configurations for both applications:

### Files Created:
- `/app/backend/Dockerfile` - PropertySense backend container
- `/app/frontend/Dockerfile` - PropertySense frontend container
- `/app/frontend/nginx.conf` - Frontend nginx configuration
- `/app/docker-compose.yml` - Local development compose file
- `/app/forma-dubai/backend/Dockerfile` - Form A Dubai backend container
- `/app/forma-dubai/frontend/Dockerfile` - Form A Dubai frontend container  
- `/app/forma-dubai/docker-compose.yml` - Form A Dubai local compose file
- `/app/aws/deploy.sh` - Automated deployment script
- `/app/aws/DEPLOYMENT.md` - Comprehensive deployment guide
- `/app/aws/.env.template` - Environment variables template
- `/app/aws/task-definitions/*.json` - AWS Fargate task definitions

### Deployment Commands:
```bash
# Local testing
docker-compose up --build

# AWS Fargate deployment
./aws/deploy.sh all all
```

---

*Last Updated: February 2025*
