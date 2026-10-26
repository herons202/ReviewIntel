'use client';

import Link from 'next/link';
import { ArrowRight, LogIn, LayoutDashboard } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 shadow-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            <span className="text-white font-black text-lg">A</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black text-white tracking-tight">Aksiva AI</span>
              <span className="text-[10px] font-bold uppercase bg-blue-500/15 text-blue-400 border border-blue-500/30 px-1.5 py-0.2 rounded-md">
                v1.0
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden sm:block">Customer Intelligence Cockpit</p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-7">
          <Link href="#problem" className="text-xs font-semibold text-slate-400 hover:text-white transition">
            Tantangan
          </Link>
          <Link href="#solution" className="text-xs font-semibold text-slate-400 hover:text-white transition">
            Cara Kerja
          </Link>
          <Link href="#features" className="text-xs font-semibold text-slate-400 hover:text-white transition">
            Fitur Intelijen
          </Link>
          <Link href="/dashboard" className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition flex items-center gap-1">
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
        </nav>

        {/* Auth Links & Theme Switcher */}
        <div className="flex items-center gap-2.5">
          <ThemeToggle />

          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white px-3.5 py-2 rounded-xl hover:bg-slate-900 transition font-semibold text-xs"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Masuk</span>
          </Link>
          <Link
            href="/auth/signup"
            className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-500 transition font-bold text-xs shadow-xs"
          >
            <span>Mulai Gratis</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
