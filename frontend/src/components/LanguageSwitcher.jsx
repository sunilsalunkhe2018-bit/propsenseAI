import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Globe } from 'lucide-react';
import { Button } from './ui/button';

const LanguageSwitcher = ({ variant = 'default' }) => {
  const { language, toggleLanguage, isRTL } = useLanguage();

  return (
    <Button
      variant={variant === 'ghost' ? 'ghost' : 'outline'}
      size="sm"
      onClick={toggleLanguage}
      className="flex items-center gap-2 text-sm font-medium"
      title={isRTL ? 'Switch to English' : 'التبديل إلى العربية'}
    >
      <Globe className="w-4 h-4" />
      <span className="hidden sm:inline">
        {language === 'en' ? 'العربية' : 'English'}
      </span>
      <span className="sm:hidden">
        {language === 'en' ? 'AR' : 'EN'}
      </span>
    </Button>
  );
};

export default LanguageSwitcher;
