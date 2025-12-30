import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, User, Menu, X, Sparkles, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { t, isRTL } = useLanguage();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex justify-between items-center h-16 ${isRTL ? 'flex-row-reverse' : ''}`}>
          {/* Logo */}
          <Link to="/" className={`flex items-center ${isRTL ? 'space-x-reverse space-x-2' : 'space-x-2'}`}>
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-400 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg">
              <Search className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-slate-700 to-indigo-700 bg-clip-text text-transparent">PropertySense AI</span>
          </Link>

          {/* Desktop Navigation */}
          <div className={`hidden md:flex items-center ${isRTL ? 'space-x-reverse space-x-8' : 'space-x-8'}`}>
            <Link
              to="/properties?type=sale"
              className={`text-sm font-medium transition-colors hover:text-indigo-600 ${
                isActive('/properties') && location.search.includes('sale')
                  ? 'text-indigo-600 font-semibold'
                  : 'text-gray-700'
              }`}
            >
              {t('nav.buy')}
            </Link>
            <Link
              to="/properties?type=rent"
              className={`text-sm font-medium transition-colors hover:text-indigo-600 ${
                isActive('/properties') && location.search.includes('rent')
                  ? 'text-indigo-600'
                  : 'text-gray-700'
              }`}
            >
              {t('nav.rent')}
            </Link>
            <Link
              to="/properties?propertyType=Commercial"
              className="text-sm font-medium text-gray-700 transition-colors hover:text-indigo-600"
            >
              {t('nav.commercial')}
            </Link>
            
            {/* AI Features Dropdown */}
            <div className="relative group">
              <button className={`text-sm font-medium text-gray-700 transition-colors hover:text-indigo-600 flex items-center gap-1`}>
                <Sparkles className="w-4 h-4" />
                {t('nav.aiFeatures')}
                <ChevronDown className="w-3 h-3" />
              </button>
              <div className={`absolute top-full ${isRTL ? 'right-0' : 'left-0'} mt-1 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50`}>
                <Link
                  to="/ai-recommendations"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.aiRecommendations')}
                </Link>
                <Link
                  to="/ai-insights"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.marketInsights')}
                </Link>
                <Link
                  to="/ai-comparison"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.compareProperties')}
                </Link>
                <Link
                  to="/valuation"
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 ${isRTL ? 'text-right' : ''}`}
                >
                  <Sparkles className={`w-4 h-4 inline ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t('nav.aiValuation')}
                </Link>
              </div>
            </div>
          </div>

          {/* Desktop Actions */}
          <div className={`hidden md:flex items-center ${isRTL ? 'space-x-reverse space-x-4' : 'space-x-4'}`}>
            <LanguageSwitcher variant="ghost" />
            <Link to="/favorites">
              <Button variant="ghost" size="sm" className="text-gray-700 hover:text-indigo-600">
                <Heart className="w-5 h-5" />
              </Button>
            </Link>
            <Link to="/account">
              <Button variant="ghost" size="sm" className="text-gray-700 hover:text-indigo-600">
                <User className="w-5 h-5" />
              </Button>
            </Link>
            <Link to="/list-property">
              <Button className="bg-gradient-to-r from-indigo-400 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 text-white shadow-lg">
                {t('nav.listProperty')}
              </Button>
            </Link>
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
            <div className="pb-3 border-b border-gray-200">
              <LanguageSwitcher />
            </div>
            <Link
              to="/properties?type=sale"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.buy')}
            </Link>
            <Link
              to="/properties?type=rent"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.rent')}
            </Link>
            <Link
              to="/properties?propertyType=Commercial"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.commercial')}
            </Link>
            <div className="space-y-2">
              <div className={`flex items-center gap-2 py-2 text-sm font-medium text-gray-700 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Sparkles className="w-4 h-4" />
                {t('nav.aiFeatures')}
              </div>
              <div className={`${isRTL ? 'pr-6' : 'pl-6'} space-y-2`}>
                <Link
                  to="/ai-recommendations"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t('nav.aiRecommendations')}
                </Link>
                <Link
                  to="/ai-insights"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t('nav.marketInsights')}
                </Link>
                <Link
                  to="/ai-comparison"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t('nav.compareProperties')}
                </Link>
                <Link
                  to="/valuation"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t('nav.aiValuation')}
                </Link>
              </div>
            </div>
            <div className="pt-3 border-t border-gray-200 space-y-3">
              <Link
                to="/favorites"
                className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t('nav.myFavorites')}
              </Link>
              <Link
                to="/account"
                className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t('nav.account')}
              </Link>
              <Link to="/list-property" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full bg-indigo-500 hover:bg-indigo-500 text-white">
                  {t('nav.listProperty')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
