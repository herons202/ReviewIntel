'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function DashboardSidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Overview', href: '/dashboard', icon: '📊' },
    { name: 'Upload', href: '/dashboard/upload', icon: '📤' },
    { name: 'Reviews', href: '/dashboard/reviews', icon: '📝' },
    { name: 'Analysis', href: '/dashboard/analysis', icon: '🔍' },
    { name: 'Insights', href: '/dashboard/insights', icon: '💡' },
    { name: 'Recommendations', href: '/dashboard/recommendations', icon: '✅' },
    { name: 'Settings', href: '/dashboard/settings', icon: '⚙️' },
  ];



  return (
    <aside className="w-64 bg-gray-900 text-white p-6 flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <span className="font-bold">A</span>
        </div>
        <span className="text-xl font-bold">Aksiva AI</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-800 pt-4 text-sm text-gray-400">
        <p>© 2026 Aksiva AI</p>
      </div>
    </aside>
  );
}