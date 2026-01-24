import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { LanguageProvider } from "./context/LanguageContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ChatWidget from "./components/ChatWidget";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Properties from "./pages/Properties";
import PropertyDetail from "./pages/PropertyDetail";
import Valuation from "./pages/Valuation";
import Favorites from "./pages/Favorites";
import ListProperty from "./pages/ListProperty";
import Account from "./pages/Account";
import AIInsights from "./pages/AIInsights";
import AIRecommendations from "./pages/AIRecommendations";
import AIComparison from "./pages/AIComparison";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AuthCallback from "./pages/AuthCallback";
import AdminDashboard from "./pages/AdminDashboard";
import AgentDashboard from "./pages/AgentDashboard";
import PropertyManagement from "./pages/PropertyManagement";
import LeadManagement from "./pages/LeadManagement";
import { Toaster } from "./components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";

// Form A Dubai Pages
import FormaLanding from "./pages/forma/FormaLanding";
import FormaAuth from "./pages/forma/FormaAuth";
import FormaDashboard from "./pages/forma/FormaDashboard";
import FormaNewApplication from "./pages/forma/FormaNewApplication";
import FormaApplicationDetail from "./pages/forma/FormaApplicationDetail";
import FormaOwnerAuth from "./pages/forma/FormaOwnerAuth";
import FormaOwnerDashboard from "./pages/forma/FormaOwnerDashboard";
import FormaPayments from "./pages/forma/FormaPayments";
import FormaSettings from "./pages/forma/FormaSettings";
import FormaPaymentSuccess from "./pages/forma/FormaPaymentSuccess";
import FormaSSOCallback from "./pages/FormaSSOCallback";

// Home page wrapper that redirects agents to their dashboard
function HomeWithRedirect() {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <Home />;
  }
  
  // Redirect agents and sellers to their dashboard
  if (user && (user.role === 'agent' || user.role === 'seller')) {
    return <Navigate to="/agent-dashboard" replace />;
  }
  
  // Redirect admins to admin dashboard
  if (user && user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  
  return <Home />;
}

// Form A Dubai standalone routes (no navbar/footer)
function FormaRoutes() {
  return (
    <Routes>
      <Route path="/forma" element={<FormaLanding />} />
      <Route path="/forma/login" element={<FormaAuth mode="login" />} />
      <Route path="/forma/register" element={<FormaAuth mode="register" />} />
      <Route path="/forma/dashboard" element={<FormaDashboard />} />
      <Route path="/forma/new" element={<FormaNewApplication />} />
      <Route path="/forma/application/:id" element={<FormaApplicationDetail />} />
      <Route path="/forma/payments" element={<FormaPayments />} />
      <Route path="/forma/settings" element={<FormaSettings />} />
      <Route path="/forma/payment/success" element={<FormaPaymentSuccess />} />
      <Route path="/forma/owner/login" element={<FormaOwnerAuth mode="login" />} />
      <Route path="/forma/owner/register" element={<FormaOwnerAuth mode="register" />} />
      <Route path="/forma/owner/dashboard" element={<FormaOwnerDashboard />} />
      <Route path="/forma/sso-callback" element={<FormaSSOCallback />} />
    </Routes>
  );
}

// Router wrapper to handle OAuth callback
function AppRouter() {
  const location = useLocation();
  
  // Check URL hash for session_id (OAuth callback) - must be synchronous
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }
  
  // Form A Dubai standalone routes
  if (location.pathname.startsWith('/forma')) {
    return (
      <>
        <FormaRoutes />
        <SonnerToaster position="top-right" theme="dark" />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomeWithRedirect />} />
        <Route path="/properties" element={<Properties />} />
        <Route path="/property/:id" element={<PropertyDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        
        {/* Protected routes - require authentication */}
        <Route path="/favorites" element={
          <ProtectedRoute>
            <Favorites />
          </ProtectedRoute>
        } />
        <Route path="/account" element={
          <ProtectedRoute>
            <Account />
          </ProtectedRoute>
        } />
        
        {/* AI Features - require authentication */}
        <Route path="/valuation" element={
          <ProtectedRoute>
            <Valuation />
          </ProtectedRoute>
        } />
        <Route path="/ai-insights" element={
          <ProtectedRoute>
            <AIInsights />
          </ProtectedRoute>
        } />
        <Route path="/ai-recommendations" element={
          <ProtectedRoute>
            <AIRecommendations />
          </ProtectedRoute>
        } />
        <Route path="/ai-comparison" element={
          <ProtectedRoute>
            <AIComparison />
          </ProtectedRoute>
        } />
        
        {/* Agent Dashboard - requires agent/seller role */}
        <Route path="/agent-dashboard" element={
          <ProtectedRoute roles={['seller', 'agent', 'admin']}>
            <AgentDashboard />
          </ProtectedRoute>
        } />
        
        {/* List Property - requires seller/agent/admin role */}
        <Route path="/list-property" element={
          <ProtectedRoute roles={['seller', 'agent', 'admin']}>
            <ListProperty />
          </ProtectedRoute>
        } />
        
        {/* Property Management - requires seller/agent/admin role */}
        <Route path="/property-management" element={
          <ProtectedRoute roles={['seller', 'agent', 'admin']}>
            <PropertyManagement />
          </ProtectedRoute>
        } />
        
        {/* Lead Management - requires seller/agent/admin role */}
        <Route path="/lead-management" element={
          <ProtectedRoute roles={['seller', 'agent', 'admin']}>
            <LeadManagement />
          </ProtectedRoute>
        } />
        
        {/* Admin Dashboard - requires admin role */}
        <Route path="/admin" element={
          <ProtectedRoute roles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
      </Routes>
      <Footer />
      <ChatWidget />
      <Toaster />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <div className="App">
          <BrowserRouter>
            <AppRouter />
          </BrowserRouter>
        </div>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
