'use client';

import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const syncTheme = () => {
      const saved = localStorage.getItem('aksiva_theme') as 'dark' | 'light' | null;
      if (saved === 'light') {
        setTheme('light');
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      } else {
        setTheme('dark');
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      }
    };
    syncTheme();
    window.addEventListener('aksiva-theme-change', syncTheme);
    return () => window.removeEventListener('aksiva-theme-change', syncTheme);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('aksiva_theme', nextTheme);

    if (nextTheme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
    window.dispatchEvent(new Event('aksiva-theme-change'));
  };

  if (!mounted) {
    return (
      <div className={`w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 ${className}`} />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      type="button"
      title={theme === 'dark' ? 'Beralih ke Tampilan Cerah (Light Mode)' : 'Beralih ke Tampilan Gelap (Dark Mode)'}
      aria-label={theme === 'dark' ? 'Aktifkan Mode Cerah' : 'Aktifkan Mode Gelap'}
      className={`relative inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-all duration-200 cursor-pointer shadow-xs ${className}`}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
      ) : (
        <Moon className="w-4 h-4 text-blue-600 hover:-rotate-12 transition-transform" />
      )}
    </button>
  );
}
