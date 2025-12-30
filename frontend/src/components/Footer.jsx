import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg"></div>
              <span className="text-xl font-bold text-white">PropertySense AI</span>
            </div>
            <p className="text-sm text-gray-400 mb-4">
              UAE's leading AI-powered property platform. Find your dream home with intelligent insights.
            </p>
            <div className="flex space-x-3">
              <a href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-indigo-500 transition-colors">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-indigo-500 transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-indigo-500 transition-colors">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-indigo-500 transition-colors">
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/properties?type=sale" className="hover:text-indigo-400 transition-colors">
                  Buy Property
                </Link>
              </li>
              <li>
                <Link to="/properties?type=rent" className="hover:text-indigo-400 transition-colors">
                  Rent Property
                </Link>
              </li>
              <li>
                <Link to="/properties?propertyType=Commercial" className="hover:text-indigo-400 transition-colors">
                  Commercial
                </Link>
              </li>
              <li>
                <Link to="/valuation" className="hover:text-indigo-400 transition-colors">
                  Home Valuation
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Locations */}
          <div>
            <h3 className="text-white font-semibold mb-4">Popular Locations</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/properties?city=Dubai&area=Downtown Dubai" className="hover:text-indigo-400 transition-colors">
                  Downtown Dubai
                </Link>
              </li>
              <li>
                <Link to="/properties?city=Dubai&area=Dubai Marina" className="hover:text-indigo-400 transition-colors">
                  Dubai Marina
                </Link>
              </li>
              <li>
                <Link to="/properties?city=Dubai&area=Palm Jumeirah" className="hover:text-indigo-400 transition-colors">
                  Palm Jumeirah
                </Link>
              </li>
              <li>
                <Link to="/properties?city=Abu Dhabi" className="hover:text-indigo-400 transition-colors">
                  Abu Dhabi
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start">
                <Phone className="w-4 h-4 mr-2 mt-0.5 text-indigo-500" />
                <div>
                  <div>+971 4 123 4567</div>
                  <div className="text-gray-500">Mon-Fri 9am-6pm</div>
                </div>
              </li>
              <li className="flex items-start">
                <Mail className="w-4 h-4 mr-2 mt-0.5 text-indigo-500" />
                <a href="mailto:info@propertysense.ae" className="hover:text-indigo-400 transition-colors">
                  info@propertysense.ae
                </a>
              </li>
              <li className="flex items-start">
                <MapPin className="w-4 h-4 mr-2 mt-0.5 text-indigo-500" />
                <div>Dubai, UAE</div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center text-sm">
          <div className="text-gray-500 mb-4 md:mb-0">
            © 2025 PropertySense AI. All rights reserved.
          </div>
          <div className="flex space-x-6">
            <a href="#" className="text-gray-500 hover:text-indigo-400 transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="text-gray-500 hover:text-indigo-400 transition-colors">
              Terms of Service
            </a>
            <a href="#" className="text-gray-500 hover:text-indigo-400 transition-colors">
              Cookie Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
