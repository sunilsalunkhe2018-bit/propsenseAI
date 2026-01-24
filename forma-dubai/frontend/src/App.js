import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import NewApplication from './pages/NewApplication';
import ApplicationDetail from './pages/ApplicationDetail';
import OwnerAuth from './pages/OwnerAuth';
import OwnerDashboard from './pages/OwnerDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/new" element={<NewApplication />} />
        <Route path="/application/:id" element={<ApplicationDetail />} />
        <Route path="/owner/login" element={<OwnerAuth mode="login" />} />
        <Route path="/owner/register" element={<OwnerAuth mode="register" />} />
        <Route path="/owner/dashboard" element={<OwnerDashboard />} />
      </Routes>
      <Toaster position="top-right" theme="dark" />
    </BrowserRouter>
  );
}

export default App;
