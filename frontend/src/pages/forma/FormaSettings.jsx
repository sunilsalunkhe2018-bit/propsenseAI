import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FileText, CreditCard, Settings, LogOut, User,
  FileStack, Bell, Lock, Building, Phone, Mail,
  Save, Eye, EyeOff, ArrowLeft
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function FormaSettings() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [broker, setBroker] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [fromPropertySense, setFromPropertySense] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company_name: '',
    rera_license: '',
    broker_card_number: '',
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  const [notifications, setNotifications] = useState({
    email_notifications: true,
    sms_notifications: false,
    application_updates: true,
    expiry_reminders: true,
    marketing: false
  });

  useEffect(() => {
    const token = localStorage.getItem('forma_token');
    if (!token) {
      navigate('/forma/login');
      return;
    }
    const fromPS = localStorage.getItem('forma_from_propertysense') === 'true';
    setFromPropertySense(fromPS);
    loadProfile();
  }, [navigate]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('forma_token');
      
      const response = await fetch(`${API_URL}/api/forma/broker/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setBroker(data);
        setFormData({
          ...formData,
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          company_name: data.company_name || '',
          rera_license: data.rera_license || '',
          broker_card_number: data.broker_card_number || ''
        });
      }
    } catch (error) {
      toast.error('Failed to load profile');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNotificationChange = (key) => {
    setNotifications({ ...notifications, [key]: !notifications[key] });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const token = localStorage.getItem('forma_token');
      const response = await fetch(`${API_URL}/api/forma/broker/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          company_name: formData.company_name,
          rera_license: formData.rera_license,
          broker_card_number: formData.broker_card_number
        })
      });
      
      if (response.ok) {
        toast.success('Profile updated successfully');
        loadProfile();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('forma_token');
    localStorage.removeItem('forma_broker');
    localStorage.removeItem('forma_from_propertysense');
    navigate('/forma');
  };

  const returnToPropertySense = () => {
    localStorage.removeItem('forma_token');
    localStorage.removeItem('forma_broker');
    localStorage.removeItem('forma_from_propertysense');
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-slate-800 border-r border-slate-700 z-40">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">Form A Dubai</span>
          </div>

          <nav className="space-y-2">
            <Link to="/forma/dashboard" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg">
              <FileStack className="w-5 h-5" />
              <span>Applications</span>
            </Link>
            <Link to="/forma/payments" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg">
              <CreditCard className="w-5 h-5" />
              <span>Payments</span>
            </Link>
            <Link to="/forma/settings" className="flex items-center gap-3 px-4 py-3 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </Link>
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-slate-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{broker?.name}</p>
              <p className="text-slate-500 text-xs truncate">{broker?.email}</p>
            </div>
          </div>
          {fromPropertySense && (
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full mb-2 border-brand-500/50 text-brand-400 hover:bg-brand-500/10"
              onClick={returnToPropertySense}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to PropertySense
            </Button>
          )}
          <Button variant="outline" size="sm" className="w-full border-slate-600 text-slate-400" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-slate-400">Manage your account settings and preferences</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-700">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-4 px-2 text-sm font-medium transition-colors ${
              activeTab === 'profile' 
                ? 'text-emerald-400 border-b-2 border-emerald-400' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Profile
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`pb-4 px-2 text-sm font-medium transition-colors ${
              activeTab === 'notifications' 
                ? 'text-emerald-400 border-b-2 border-emerald-400' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Notifications
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`pb-4 px-2 text-sm font-medium transition-colors ${
              activeTab === 'security' 
                ? 'text-emerald-400 border-b-2 border-emerald-400' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Security
          </button>
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Profile Information</h2>
            
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="name" className="text-slate-300">Full Name</Label>
                  <div className="relative mt-1">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email" className="text-slate-300">Email Address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                      disabled
                    />
                  </div>
                  <p className="text-slate-500 text-xs mt-1">Email cannot be changed</p>
                </div>

                <div>
                  <Label htmlFor="phone" className="text-slate-300">Phone Number</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                      placeholder="+971 50 123 4567"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="company_name" className="text-slate-300">Company Name</Label>
                  <div className="relative mt-1">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <Input
                      id="company_name"
                      name="company_name"
                      type="text"
                      value={formData.company_name}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="rera_license" className="text-slate-300">RERA License Number</Label>
                  <Input
                    id="rera_license"
                    name="rera_license"
                    type="text"
                    value={formData.rera_license}
                    onChange={handleChange}
                    className="bg-slate-900/50 border-slate-600 text-white mt-1"
                    placeholder="BRN-XXXXX"
                  />
                </div>

                <div>
                  <Label htmlFor="broker_card_number" className="text-slate-300">Broker Card Number</Label>
                  <Input
                    id="broker_card_number"
                    name="broker_card_number"
                    type="text"
                    value={formData.broker_card_number}
                    onChange={handleChange}
                    className="bg-slate-900/50 border-slate-600 text-white mt-1"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white" disabled={saving}>
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Notification Preferences</h2>
            
            <div className="space-y-6">
              {[
                { key: 'email_notifications', label: 'Email Notifications', desc: 'Receive notifications via email' },
                { key: 'sms_notifications', label: 'SMS Notifications', desc: 'Receive notifications via SMS' },
                { key: 'application_updates', label: 'Application Updates', desc: 'Get notified about application status changes' },
                { key: 'expiry_reminders', label: 'Expiry Reminders', desc: 'Receive reminders before Form A contracts expire' },
                { key: 'marketing', label: 'Marketing Communications', desc: 'Receive news and updates about Form A Dubai' }
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-4 border-b border-slate-700 last:border-0">
                  <div>
                    <p className="text-white font-medium">{item.label}</p>
                    <p className="text-slate-400 text-sm">{item.desc}</p>
                  </div>
                  <button
                    onClick={() => handleNotificationChange(item.key)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      notifications[item.key] ? 'bg-emerald-500' : 'bg-slate-600'
                    }`}
                  >
                    <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      notifications[item.key] ? 'translate-x-6' : ''
                    }`} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-6">
              <Button className="bg-emerald-500 hover:bg-emerald-600 text-white">
                <Save className="w-4 h-4 mr-2" />
                Save Preferences
              </Button>
            </div>
          </div>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Change Password</h2>
            
            <form className="space-y-6 max-w-md">
              <div>
                <Label htmlFor="current_password" className="text-slate-300">Current Password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <Input
                    id="current_password"
                    name="current_password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.current_password}
                    onChange={handleChange}
                    className="pl-10 pr-10 bg-slate-900/50 border-slate-600 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="new_password" className="text-slate-300">New Password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <Input
                    id="new_password"
                    name="new_password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.new_password}
                    onChange={handleChange}
                    className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                    minLength={6}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="confirm_password" className="text-slate-300">Confirm New Password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <Input
                    id="confirm_password"
                    name="confirm_password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.confirm_password}
                    onChange={handleChange}
                    className="pl-10 bg-slate-900/50 border-slate-600 text-white"
                    minLength={6}
                  />
                </div>
              </div>

              <Button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white">
                <Lock className="w-4 h-4 mr-2" />
                Update Password
              </Button>
            </form>

            {/* Connected Accounts */}
            <div className="mt-8 pt-8 border-t border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4">Connected Accounts</h3>
              <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-500/20 rounded-lg flex items-center justify-center">
                    <Building className="w-5 h-5 text-brand-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">PropertySense</p>
                    <p className="text-slate-500 text-sm">
                      {broker?.auth_provider === 'sso' ? 'Connected via SSO' : 'Not connected'}
                    </p>
                  </div>
                </div>
                {broker?.auth_provider === 'sso' && (
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-medium">
                    Connected
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
