'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  UploadCloud,
  MessageSquareText,
  BarChart3,
  Lightbulb,
  CheckCircle2,
  Settings,
  ShieldCheck,
  Cpu,
  Layers,
  ChevronRight,
} from 'lucide-react';

export function DashboardSidebar() {
  const pathname = usePathname();

  const mainNav = [
    { name: 'Overview Cockpit', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Review Explorer', href: '/dashboard/reviews', icon: MessageSquareText },
    { name: 'Aspect Intelligence (ABSA)', href: '/dashboard/analysis', icon: BarChart3 },
    { name: 'Executive Insights', href: '/dashboard/insights', icon: Lightbulb },
  ];

  const dataNav = [
    { name: 'Upload & Ingest CSV', href: '/dashboard/upload', icon: UploadCloud },
    { name: 'Rekomendasi Tindakan', href: '/dashboard/recommendations', icon: CheckCircle2 },
    { name: 'Pengaturan Sistem', href: '/dashboard/settings', icon: Settings },
  ];

  return (
    <aside className="w-68 bg-slate-950 text-slate-300 border-r border-slate-800/80 p-4 sm:p-5 flex flex-col justify-between shrink-0 select-none relative z-20">
      <div>
        {/* Brand Header */}
        <Link href="/dashboard" className="flex items-center gap-3 px-2 py-3 mb-6 group">
          <div className="relative">
            <div className="aksiva-brand-badge w-10 h-10 bg-linear-to-tr from-blue-600 via-indigo-600 to-sky-400 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
              <span className="text-white font-black text-xl tracking-tight">A</span>
            </div>
            <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-slate-950 rounded-full"></span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold text-white tracking-tight">Aksiva AI</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-400 border border-blue-500/30 px-1.5 py-0.2 rounded-md">
                v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Reputation Cockpit</p>
          </div>
        </Link>

        {/* Section: Core Intelligence */}
        <div className="mb-6">
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Analitik & Intelijen
            </span>
            <Layers className="w-3 h-3 text-slate-600" />
          </div>

          <nav className="space-y-1">
            {mainNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/90'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                      }`}
                    />
                    <span>{item.name}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Section: Data Pipeline */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Pipeline & Kelola
            </span>
          </div>

          <nav className="space-y-1">
            {dataNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/90'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                    }`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer System Telemetry Status Card */}
      <div className="pt-4 border-t border-slate-800/80 space-y-3">
        <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800/80 text-xs">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px] font-bold text-slate-200">AI Service Active</span>
            </div>
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Gemini 3.1 Flash • Lexicon Indonesian Failover Online
          </p>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
          <span>Aksiva AI Cockpit</span>
          <span className="font-mono">© 2026</span>
        </div>
      </div>
    </aside>
  );
}
