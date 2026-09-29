'use client';

import Link from 'next/link';

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">A</span>
          </div>
          <span className="text-xl font-bold text-gray-900">Aksiva AI</span>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-8">
          <Link href="#problem" className="text-gray-600 hover:text-gray-900 transition">
            Problem
          </Link>
          <Link href="#solution" className="text-gray-600 hover:text-gray-900 transition">
            Solution
          </Link>
          <Link href="#features" className="text-gray-600 hover:text-gray-900 transition">
            Features
          </Link>
        </nav>

        {/* Auth Links */}
        <div className="flex items-center gap-4">
          <Link
            href="/auth/login"
            className="text-gray-600 hover:text-gray-900 transition font-medium"
          >
            Login
          </Link>
          <Link
            href="/auth/signup"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition font-medium"
          >
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}