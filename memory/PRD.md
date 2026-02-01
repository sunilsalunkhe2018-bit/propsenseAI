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
