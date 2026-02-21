import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Heart, User, Menu, X, Sparkles, ChevronDown, LogOut, Shield, Building2, Target, Wrench, BarChart3, Bell, FileText, ExternalLink, DollarSign } from 'lucide-react';
import { Button } from './ui/button';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getLeadNotifications } from '../utils/api';

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Form A Dubai standalone app URL - update this when deployed
const FORMA_DUBAI_URL = process.env.REACT_APP_FORMA_DUBAI_URL || 'https://forma-dubai.example.com';

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState({ new_leads_count: 0, recent_leads: [] });
  const location = useLocation();
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const { user, isAuthenticated, logout, isAdmin, canListProperty } = useAuth();

  // Fetch lead notifications for agents/sellers
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await getLeadNotifications();
        setNotifications(response.data);
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };
    
    if (isAuthenticated && canListProperty()) {
      fetchNotifications();
      // Poll every 60 seconds
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, canListProperty]);

  const isActive = (path) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  // Handle Form A Dubai SSO navigation
  const handleFormANavigation = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      // Not logged in, redirect to Form A Dubai directly
      window.open(FORMA_DUBAI_URL, '_blank');
      return;
    }

    try {
      // Generate SSO token for authenticated users
      const response = await fetch(`${API_URL}/api/sso/generate-token?target_app=forma`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Navigate to Form A Dubai with SSO token
        window.open(`${FORMA_DUBAI_URL}/sso-callback?token=${encodeURIComponent(data.sso_token)}`, '_blank');
      } else {
        // Fallback to regular Form A Dubai page
        console.error('SSO token generation failed:', response.status);
        window.open(FORMA_DUBAI_URL, '_blank');
      }
    } catch (error) {
      console.error('SSO error:', error);
      window.open(FORMA_DUBAI_URL, '_blank');
    }
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex justify-between items-center h-16 ${isRTL ? 'flex-row-reverse' : ''}`}>
          {/* Logo */}
          <Link to="/" className={`flex items-center ${isRTL ? 'space-x-reverse space-x-2 ml-8' : 'space-x-2 mr-8'}`}>
            <img src="/logo.png" alt="PropSense AI" style={{height: '48px', width: 'auto'}} />
          </Link>

          {/* Desktop Navigation */}
          <div className={`hidden md:flex items-center ${isRTL ? 'space-x-reverse space-x-8' : 'space-x-8'}`}>
            <Link
              to="/properties?type=sale"
              className={`text-sm font-medium transition-colors hover:text-brand-500 ${
                isActive('/properties') && location.search.includes('sale')
                  ? 'text-brand-500 font-semibold'
                  : 'text-gray-700'
              }`}
            >
              {t('nav.buy')}
            </Link>
            <Link
              to="/properties?type=rent"
              className={`text-sm font-medium transition-colors hover:text-brand-500 ${
                isActive('/properties') && location.search.includes('rent')
                  ? 'text-brand-500'
                  : 'text-gray-700'
              }`}
            >
              {t('nav.rent')}
            </Link>
            <Link
              to="/properties?propertyType=Commercial"
              className="text-sm font-medium text-gray-700 transition-colors hover:text-brand-500"
            >
              {t('nav.commercial')}
            </Link>
            
            {/* Toolkit Dropdown */}
            <div className="relative group">
              <button className={`text-sm font-medium text-gray-700 transition-colors hover:text-brand-500 flex items-center gap-1`}>
                <Wrench className="w-4 h-4" />
                {t('nav.aiFeatures')}
                <ChevronDown className="w-3 h-3" />
              </button>
              <div className={`absolute top-full ${isRTL ? 'right-0' : 'left-0'} mt-1 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50`}>
                <Link
                  to="/ai-recommendations"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-500 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.aiRecommendations')}
                </Link>
                <Link
                  to="/ai-insights"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-500 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.marketInsights')}
                </Link>
                <Link
                  to="/ai-comparison"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-500 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.compareProperties')}
                </Link>
                <Link
                  to="/valuation"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-500 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.aiValuation')}
                </Link>
                {isAuthenticated && (user?.role === 'seller' || user?.role === 'agent' || user?.role === 'admin') && (
                  <>
                    <div className="border-t border-gray-100 my-1"></div>
                    <Link
                      to="/rent-collection"
                      className={`block px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-500 ${isRTL ? 'text-right' : ''}`}
                    >
                      <DollarSign className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                      Rent Collection
                    </Link>
                  </>
                )}
                <div className="border-t border-gray-100 my-1"></div>
                <a
                  href={FORMA_DUBAI_URL}
                  onClick={handleFormANavigation}
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-500 ${isRTL ? 'text-right' : ''}`}
                >
                  <FileText className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  Form A Dubai
                  <ExternalLink className={`w-3 h-3 inline ${isRTL ? 'mr-2' : 'ml-2'} opacity-50`} />
                </a>
                </a>
              </div>
            </div>
          </div>

          {/* Desktop Actions */}
          <div className={`hidden md:flex items-center ${isRTL ? 'space-x-reverse space-x-4' : 'space-x-4'}`}>
            <LanguageSwitcher variant="ghost" />
            
            {isAuthenticated ? (
              <>
                <Link to="/favorites">
                  <Button variant="ghost" size="sm" className="text-gray-700 hover:text-brand-500">
                    <Heart className="w-5 h-5" />
                  </Button>
                </Link>
                
                {/* Lead Notifications - Only for Agents/Sellers */}
                {canListProperty() && (
                  <div className="relative">
                    <button
                      onClick={() => setNotificationMenuOpen(!notificationMenuOpen)}
                      className="relative p-2 text-gray-700 hover:text-brand-500 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Bell className="w-5 h-5" />
                      {notifications.new_leads_count > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                          {notifications.new_leads_count > 9 ? '9+' : notifications.new_leads_count}
                        </span>
                      )}
                    </button>
                    
                    {notificationMenuOpen && (
                      <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                        <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                          <span className="font-semibold text-gray-900">Lead Notifications</span>
                          {notifications.new_leads_count > 0 && (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-600 font-medium">
                              {notifications.new_leads_count} new
                            </span>
                          )}
                        </div>
                        
                        {notifications.recent_leads?.length > 0 ? (
                          <div className="max-h-64 overflow-y-auto">
                            {notifications.recent_leads.map((lead) => (
                              <Link
                                key={lead.id}
                                to="/lead-management"
                                onClick={() => setNotificationMenuOpen(false)}
                                className="block px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <span className="text-brand-600 font-medium text-sm">
                                      {lead.buyer?.name?.[0] || 'L'}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                      {lead.buyer?.name || 'New Lead'}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                      {lead.property_title || 'Property inquiry'}
                                    </p>
                                  </div>
                                  {lead.status === 'new' && (
                                    <span className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0"></span>
                                  )}
                                </div>
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <div className="px-4 py-6 text-center text-gray-500 text-sm">
                            No leads yet
                          </div>
                        )}
                        
                        <div className="px-4 py-2 border-t border-gray-100">
                          <Link 
                            to="/lead-management"
                            onClick={() => setNotificationMenuOpen(false)}
                            className="block text-center text-sm text-brand-500 hover:text-brand-600 font-medium"
                          >
                            View All Leads →
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    {user?.picture ? (
                      <img src={user.picture} alt="" className="w-8 h-8 rounded-full" />
                    ) : (
                      <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center">
                        <span className="text-brand-500 font-medium text-sm">{user?.name?.[0]}</span>
                      </div>
                    )}
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  </button>
                  
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="font-medium text-gray-900">{user?.name}</p>
                        <p className="text-sm text-gray-500">{user?.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded bg-brand-100 text-brand-600 capitalize">
                          {user?.role}
                        </span>
                      </div>
                      
                      <Link
                        to="/account"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        <User className="w-4 h-4 inline mr-2" />
                        My Account
                      </Link>
                      
                      <Link
                        to="/favorites"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        <Heart className="w-4 h-4 inline mr-2" />
                        {t('nav.myFavorites')}
                      </Link>
                      
                      {canListProperty() && (
                        <Link
                          to="/agent-dashboard"
                          onClick={() => setUserMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-brand-600 hover:bg-brand-50 font-medium"
                        >
                          <BarChart3 className="w-4 h-4 inline mr-2" />
                          My Dashboard
                        </Link>
                      )}
                      
                      {canListProperty() && (
                        <Link
                          to="/property-management"
                          onClick={() => setUserMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <Building2 className="w-4 h-4 inline mr-2" />
                          Property Management
                        </Link>
                      )}
                      
                      {canListProperty() && (
                        <Link
                          to="/lead-management"
                          onClick={() => setUserMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <Target className="w-4 h-4 inline mr-2" />
                          AI Lead Scoring
                        </Link>
                      )}
                      
                      {isAdmin() && (
                        <Link
                          to="/admin"
                          onClick={() => setUserMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-brand-500 hover:bg-brand-50"
                        >
                          <Shield className="w-4 h-4 inline mr-2" />
                          Admin Dashboard
                        </Link>
                      )}
                      
                      <div className="border-t border-gray-100 mt-2 pt-2">
                        <button
                          onClick={handleLogout}
                          className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="w-4 h-4 inline mr-2" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                
                {canListProperty() && (
                  <Link to="/list-property">
                    <Button className="bg-gradient-to-r from-brand-500 to-teal-500 hover:from-brand-600 hover:to-teal-600 text-white shadow-lg">
                      {t('nav.listProperty')}
                    </Button>
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-gray-700 hover:text-brand-500">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="bg-gradient-to-r from-brand-300 to-brand-400 hover:from-brand-600 hover:to-brand-500 text-white shadow-lg">
                    Sign Up
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className={`px-4 py-3 space-y-3 ${isRTL ? 'text-right' : ''}`}>
            <div className="pb-3 border-b border-gray-200 flex items-center justify-between">
              <LanguageSwitcher />
              {isAuthenticated && (
                <div className="flex items-center gap-2">
                  {user?.picture ? (
                    <img src={user.picture} alt="" className="w-8 h-8 rounded-full" />
                  ) : (
                    <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center">
                      <span className="text-brand-500 font-medium text-sm">{user?.name?.[0]}</span>
                    </div>
                  )}
                  <span className="text-sm font-medium">{user?.name}</span>
                </div>
              )}
            </div>
            
            <Link
              to="/properties?type=sale"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-brand-500"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.buy')}
            </Link>
            <Link
              to="/properties?type=rent"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-brand-500"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.rent')}
            </Link>
            <Link
              to="/properties?propertyType=Commercial"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-brand-500"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.commercial')}
            </Link>
            
            <div className="space-y-2">
              <div className={`flex items-center gap-2 py-2 text-sm font-medium text-gray-700 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Wrench className="w-4 h-4" />
                {t('nav.aiFeatures')}
              </div>
              <div className={`${isRTL ? 'pr-6' : 'pl-6'} space-y-2`}>
                <Link to="/ai-recommendations" className={`block py-2 text-sm text-gray-600 hover:text-brand-500 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`} onClick={() => setMobileMenuOpen(false)}>
                  <Sparkles className="w-3 h-3 text-brand-400" />
                  {t('nav.aiRecommendations')}
                </Link>
                <Link to="/ai-insights" className={`block py-2 text-sm text-gray-600 hover:text-brand-500 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`} onClick={() => setMobileMenuOpen(false)}>
                  <Sparkles className="w-3 h-3 text-brand-400" />
                  {t('nav.marketInsights')}
                </Link>
                <Link to="/ai-comparison" className={`block py-2 text-sm text-gray-600 hover:text-brand-500 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`} onClick={() => setMobileMenuOpen(false)}>
                  <Sparkles className="w-3 h-3 text-brand-400" />
                  {t('nav.compareProperties')}
                </Link>
                <Link to="/valuation" className={`block py-2 text-sm text-gray-600 hover:text-brand-500 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`} onClick={() => setMobileMenuOpen(false)}>
                  <Sparkles className="w-3 h-3 text-brand-400" />
                  {t('nav.aiValuation')}
                </Link>
              </div>
            </div>
            
            <div className="pt-3 border-t border-gray-200 space-y-3">
              {isAuthenticated ? (
                <>
                  <Link to="/favorites" className="block py-2 text-sm font-medium text-gray-700 hover:text-brand-500" onClick={() => setMobileMenuOpen(false)}>
                    {t('nav.myFavorites')}
                  </Link>
                  <Link to="/account" className="block py-2 text-sm font-medium text-gray-700 hover:text-brand-500" onClick={() => setMobileMenuOpen(false)}>
                    {t('nav.account')}
                  </Link>
                  {isAdmin() && (
                    <Link to="/admin" className="block py-2 text-sm font-medium text-brand-500" onClick={() => setMobileMenuOpen(false)}>
                      <Shield className="w-4 h-4 inline mr-2" />
                      Admin Dashboard
                    </Link>
                  )}
                  {canListProperty() && (
                    <Link to="/list-property" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full bg-brand-400 hover:bg-brand-500 text-white">
                        {t('nav.listProperty')}
                      </Button>
                    </Link>
                  )}
                  <button
                    onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                    className="block w-full text-left py-2 text-sm font-medium text-red-600"
                  >
                    <LogOut className="w-4 h-4 inline mr-2" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full">Sign In</Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full bg-brand-400 hover:bg-brand-500 text-white">Sign Up</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Click outside to close user menu */}
      {userMenuOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setUserMenuOpen(false)}
        />
      )}
      
      {/* Click outside to close notification menu */}
      {notificationMenuOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setNotificationMenuOpen(false)}
        />
      )}
    </nav>
  );
};

export default Navbar;
