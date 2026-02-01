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
- None currently

### P1 (High Priority)
- [x] WhatsApp Business integration for owner notifications (Twilio)
- [x] Stripe payment integration for pay-per-application
- [ ] Email integration (SendGrid) for notifications
- [ ] PDF generation for NOC documents with signatures

### P2 (Medium Priority)
- [ ] Property Management Phase 2: Rent Collection
- [ ] Property Management Phase 3: Maintenance Ticketing
- [ ] Property Management Phase 4: Analytics Dashboard
- [ ] Contract expiry alerts

### P3 (Future)
- [ ] 3D Virtual Tour solution
- [ ] Blockchain Data Integrity
- [ ] Enhanced Data Security

---

## Test Credentials
- **Admin**: admin@propertysense.ai / admin123
- **Seller**: seller@propertysense.ai / seller123
- **Form A Broker**: testbroker@test.com / test123

---

## URLs
- **PropertySense**: `/` (main app)
- **Form A Dubai**: `/forma` (standalone)
- **Form A Owner Portal**: `/forma/owner/login`
- **Form A Payments**: `/forma/payments`
- **Form A Settings**: `/forma/settings`
- **Form A SSO Callback**: `/forma/sso-callback`

---

*Last Updated: January 2025*
