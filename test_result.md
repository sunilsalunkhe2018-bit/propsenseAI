# Lead Management Enhancement Testing

## Test Scenarios

### 1. Express Interest Button on Property Cards
- **Test**: Verify "I'm Interested" button appears on property cards
- **Expected**: Button visible on all property cards in /properties page
- **Steps**: Navigate to /properties, verify button presence

### 2. Express Interest Flow (Logged In User)
- **Test**: Click "I'm Interested" button as logged-in user
- **Expected**: 
  - Success toast "Interest Expressed! The agent will contact you soon."
  - Button changes to green "✓ Interested" state
  - Lead created for property owner
- **Steps**: Login as buyer, click button, verify toast and state change

### 3. Express Interest Flow (Not Logged In)
- **Test**: Click "I'm Interested" button when not logged in
- **Expected**: Redirect to login page with message
- **Steps**: Logout, click button, verify redirect

### 4. Lead Notifications Bell (Agent/Seller)
- **Test**: Verify notification bell appears for agents/sellers
- **Expected**: Bell icon in navbar with badge showing new lead count
- **Steps**: Login as seller, verify bell presence and count

### 5. Notification Dropdown
- **Test**: Click notification bell to see recent leads
- **Expected**: Dropdown shows lead names, property titles, source
- **Steps**: Click bell, verify dropdown content

### 6. Agent Dashboard Enhanced Leads
- **Test**: Verify enhanced lead info in dashboard
- **Expected**: 
  - Lead source badges (Inquiry/Interested/website)
  - Property title for each lead
  - Quick action buttons (call, email)
  - NEW badge for new leads
- **Steps**: Login as seller, check Recent Leads section

### 7. Auto-Lead Creation from Contact Form
- **Test**: Submit contact form on property detail page
- **Expected**: Lead auto-created for property owner
- **Steps**: Navigate to property, submit contact form

## Credentials
- Admin: admin@propertysense.ai / admin123
- Seller: seller@propertysense.ai / seller123

## Test Focus
Test all 7 scenarios above to verify Lead Management enhancements work correctly.
