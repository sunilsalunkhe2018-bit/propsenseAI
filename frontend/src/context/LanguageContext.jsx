import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../locales/en.json';
import ar from '../locales/ar.json';

const translations = { en, ar };

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Get saved language from localStorage or default to 'en'
    return localStorage.getItem('language') || 'en';
  });

  const [dir, setDir] = useState(() => {
    return localStorage.getItem('language') === 'ar' ? 'rtl' : 'ltr';
  });

  useEffect(() => {
    // Update localStorage when language changes
    localStorage.setItem('language', language);
    
    // Update direction
    const newDir = language === 'ar' ? 'rtl' : 'ltr';
    setDir(newDir);
    
    // Update document attributes
    document.documentElement.setAttribute('lang', language);
    document.documentElement.setAttribute('dir', newDir);
    document.body.style.direction = newDir;
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'ar' : 'en');
  };

  const t = (key) => {
    // Split the key by dots to access nested translations
    const keys = key.split('.');
    let value = translations[language];
    
    for (const k of keys) {
      value = value?.[k];
    }
    
    return value || key;
  };

  const isRTL = language === 'ar';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t, dir, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageContext;
