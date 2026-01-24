# PropertySense AI - Product Requirements Document

## Original Problem Statement
Build a comprehensive real estate platform for Dubai with AI-powered features, agent/seller dashboards, and property management capabilities.

## New Feature: Form A Dubai
A standalone service for Dubai brokers to manage Form A (property marketing authorization) applications. Can be sold as independent product or embedded in PropertySense.

---

## What's Been Implemented

### Form A Dubai (Updated - January 2025)
**Standalone App at `/forma/*` + Embedded in PropertySense Toolkit**

#### Broker Features
- [x] Landing page with features showcase and pricing (AED 50/application)
- [x] Broker registration and login with session-based auth
- [x] Dashboard with application stats and list view
- [x] Multi-step application creation (Property Details → Owner Info → Review)
- [x] Application detail view with progress stages
- [x] Document upload (Title Deed, Emirates ID, etc.)
- [x] NOC (No Objection Certificate) generation
- [x] E-signature capture using react-signature-canvas
- [x] Copy-to-clipboard for DLD portal form fields
- [x] DLD portal deep linking
- [x] Activity log tracking
- [x] **Payments page** - View payment history and stats
- [x] **Settings page** - Profile, notifications, and security settings

#### Owner Portal
- [x] Owner registration and login
- [x] Dashboard showing pending/active/expired authorizations
- [x] Approve/reject Form A requests
- [x] Sign NOC documents electronically
- [x] API key management for system integration

#### SSO (Single Sign-On) - NEW
- [x] Token-based SSO from PropertySense to Form A Dubai
- [x] SSO endpoints: `/api/sso/generate-token`, `/api/sso/validate-token`, `/api/sso/user-info`
- [x] SSO callback page at `/forma/sso-callback`
- [x] "Sign in with PropertySense" button on Form A login page
- [x] Auto-create Form A broker/owner accounts from PropertySense users
- [x] Role mapping: Agents/Sellers → Brokers, Buyers → Owners

#### REST API for Owner Systems
- [x] GET `/api/forma/api/v1/authorizations` - List authorizations
- [x] GET `/api/forma/api/v1/authorizations/{id}` - Get single authorization
- [x] POST `/api/forma/api/v1/authorizations/{id}/approve` - Approve via API

#### Integration with PropertySense
- [x] Form A Dubai link in Toolkit dropdown with SSO support

### Previously Implemented Features
- Complete Authentication & Authorization (RBAC)
- Agent/Seller Registration with enhanced fields
- Agent Dashboard with stats and lead management
- Property Listings with approval workflow
- Lead Management with auto-creation from inquiries
- AI Features (Recommendations, Insights, Comparison, Valuation)
- Google OAuth integration
- Admin Dashboard

---

## Tech Stack
- **Frontend**: React, TailwindCSS, Shadcn/UI, react-signature-canvas
- **Backend**: FastAPI, Python
- **Database**: MongoDB
- **Auth**: Session-based authentication, Token-based SSO
- **PDF Generation**: ReportLab (for NOC documents)
- **Payments**: Stripe (emergentintegrations library)
- **Notifications**: Twilio WhatsApp Business API

---

## API Endpoints (Form A Dubai)

### SSO APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/sso/generate-token` | POST | Generate SSO token for authenticated user |
| `/api/sso/validate-token` | POST | Validate SSO token and create Form A session |
| `/api/sso/user-info` | GET | Get current user SSO status |

### Payment APIs (NEW)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/forma/payments/pricing` | GET | Get current application fee pricing |
| `/api/forma/payments/pricing` | PUT | Admin: Update pricing |
| `/api/forma/payments/initiate` | POST | Initiate Stripe checkout |
| `/api/forma/payments/status/{session_id}` | GET | Check payment status |
| `/api/forma/payments/verify/{session_id}` | GET | Verify payment for app creation |
| `/api/forma/payments/history` | GET | Get broker's payment history |

### Notification APIs (NEW)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/forma/notifications/send` | POST | Send WhatsApp notification |
| `/api/forma/notifications/send-form-a-request` | POST | Notify owner of new request |
| `/api/forma/notifications/send-noc-ready` | POST | Notify owner NOC is ready |
| `/api/forma/notifications/send-expiry-reminder` | POST | Send contract expiry reminder |
| `/api/forma/notifications/templates` | GET | Get notification templates |
| `/api/forma/notifications/settings` | GET/PUT | Get/Update notification settings |
| `/api/forma/notifications/logs` | GET | Get notification logs |

### Broker APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/forma/broker/register` | POST | Register new broker |
| `/api/forma/broker/login` | POST | Broker login |
| `/api/forma/broker/profile` | GET/PUT | Get/Update broker profile |
| `/api/forma/applications` | POST | Create application |
| `/api/forma/applications` | GET | List applications |
| `/api/forma/applications/{id}` | GET | Get application |
| `/api/forma/applications/{id}` | PUT | Update application |
| `/api/forma/applications/{id}/documents` | POST | Upload document |
| `/api/forma/applications/{id}/generate-noc` | POST | Generate NOC |
| `/api/forma/applications/{id}/sign-noc` | POST | Sign NOC |
| `/api/forma/applications/{id}/mark-submitted` | POST | Mark submitted to DLD |
| `/api/forma/dashboard/stats` | GET | Dashboard statistics |
| `/api/forma/payments` | GET | List payment history |

### Owner APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/forma/owner/register` | POST | Register owner |
| `/api/forma/owner/login` | POST | Owner login |
| `/api/forma/owner/dashboard` | GET | Owner dashboard |
| `/api/forma/owner/approve/{id}` | POST | Approve/reject |
| `/api/forma/owner/api-keys` | POST/GET/DELETE | Manage API keys |

---

## Database Collections (Form A)
- `forma_brokers` - Broker accounts (includes SSO users with `auth_provider: 'sso'`)
- `forma_owners` - Owner portal accounts
- `forma_applications` - Form A applications
- `forma_payments` - Payment records
- `forma_notifications` - Notification records
- `forma_api_keys` - Owner API keys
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
