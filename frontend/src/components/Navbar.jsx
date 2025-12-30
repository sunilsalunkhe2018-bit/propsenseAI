import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, User, Menu, X, Sparkles, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDropdownOpen, setAiDropdownOpen] = useState(false);
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-400 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg">
              <Search className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-slate-700 to-indigo-700 bg-clip-text text-transparent">PropertySense AI</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/properties?type=sale"
              className={`text-sm font-medium transition-colors hover:text-indigo-600 ${
                isActive('/properties') && location.search.includes('sale')
                  ? 'text-indigo-600 font-semibold'
                  : 'text-gray-700'
              }`}
            >
              Buy
            </Link>
            <Link
              to="/properties?type=rent"
              className={`text-sm font-medium transition-colors hover:text-indigo-600 ${
                isActive('/properties') && location.search.includes('rent')
                  ? 'text-indigo-600'
                  : 'text-gray-700'
              }`}
            >
              Rent
            </Link>
            <Link
              to="/properties?propertyType=Commercial"
              className="text-sm font-medium text-gray-700 transition-colors hover:text-indigo-600"
            >
              Commercial
            </Link>
            
            {/* AI Features Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setAiDropdownOpen(true)}
              onMouseLeave={() => setAiDropdownOpen(false)}
            >
              <button className="text-sm font-medium text-gray-700 transition-colors hover:text-indigo-600 flex items-center gap-1">
                <Sparkles className="w-4 h-4" />
                AI Features
                <ChevronDown className="w-3 h-3" />
              </button>
              {aiDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2">
                  <Link
                    to="/ai-recommendations"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
                    onClick={() => setAiDropdownOpen(false)}
                  >
                    <Sparkles className="w-4 h-4 inline mr-2" />
                    AI Recommendations
                  </Link>
                  <Link
                    to="/ai-insights"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
                    onClick={() => setAiDropdownOpen(false)}
                  >
                    <Sparkles className="w-4 h-4 inline mr-2" />
                    Market Insights
                  </Link>
                  <Link
                    to="/ai-comparison"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
                    onClick={() => setAiDropdownOpen(false)}
                  >
                    <Sparkles className="w-4 h-4 inline mr-2" />
                    Compare Properties
                  </Link>
                  <Link
                    to="/valuation"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
                    onClick={() => setAiDropdownOpen(false)}
                  >
                    <Sparkles className="w-4 h-4 inline mr-2" />
                    AI Valuation
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-4">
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
                List Property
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
          <div className="px-4 py-3 space-y-3">
            <Link
              to="/properties?type=sale"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
              onClick={() => setMobileMenuOpen(false)}
            >
              Buy
            </Link>
            <Link
              to="/properties?type=rent"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
              onClick={() => setMobileMenuOpen(false)}
            >
              Rent
            </Link>
            <Link
              to="/properties?propertyType=Commercial"
              className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
              onClick={() => setMobileMenuOpen(false)}
            >
              Commercial
            </Link>
            <div className="space-y-2">
              <div className="flex items-center gap-2 py-2 text-sm font-medium text-gray-700">
                <Sparkles className="w-4 h-4" />
                AI Features
              </div>
              <div className="pl-6 space-y-2">
                <Link
                  to="/ai-recommendations"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  AI Recommendations
                </Link>
                <Link
                  to="/ai-insights"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Market Insights
                </Link>
                <Link
                  to="/ai-comparison"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Compare Properties
                </Link>
                <Link
                  to="/valuation"
                  className="block py-2 text-sm text-gray-600 hover:text-indigo-600"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  AI Valuation
                </Link>
              </div>
            </div>
            <div className="pt-3 border-t border-gray-200 space-y-3">
              <Link
                to="/favorites"
                className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
                onClick={() => setMobileMenuOpen(false)}
              >
                My Favorites
              </Link>
              <Link
                to="/account"
                className="block py-2 text-sm font-medium text-gray-700 hover:text-indigo-600"
                onClick={() => setMobileMenuOpen(false)}
              >
                Account
              </Link>
              <Link to="/list-property" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full bg-indigo-500 hover:bg-indigo-500 text-white">
                  List Property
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
