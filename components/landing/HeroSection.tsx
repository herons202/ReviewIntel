'use client';

import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  Activity,
} from 'lucide-react';

export function HeroSection() {
  return (
    <section className="relative bg-slate-950 text-slate-100 pt-20 pb-24 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80">
      <div className="max-w-4xl mx-auto text-center relative z-10">
        {/* Top Feature Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-slate-900 border border-slate-800 text-blue-400 rounded-full text-xs font-semibold mb-6 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Platform Intelijen Reputasi Multi-Channel</span>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
          <span className="text-slate-300 font-bold">v1.0 Ready</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.15] mb-6">
          Ubah Ribuan Ulasan Menjadi{' '}
          <span className="text-blue-500 inline-block">Keputusan Bisnis Strategis</span>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed">
          Aksiva AI menganalisis ulasan pelanggan lintas cabang dan platform secara instan.
          Deteksi isu darurat sejak dini, evaluasi kepuasan per aspek, dan hadirkan rekomendasi operasional berbasis Google Gemini.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-16">
          <Link
            href="/auth/signup"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-7 py-3.5 rounded-xl hover:bg-blue-500 transition font-bold text-sm shadow-lg shadow-blue-600/25 cursor-pointer"
          >
            <span>Mulai Gratis Sekarang</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-slate-700 bg-slate-900 text-slate-200 px-6 py-3.5 rounded-xl hover:bg-slate-800 hover:text-white transition font-semibold text-sm cursor-pointer"
          >
            <Activity className="w-4 h-4 text-slate-400" />
            <span>Jelajahi Demo Cockpit</span>
          </Link>
        </div>

        {/* Trust Badges */}
        <div className="pt-10 border-t border-slate-800/80">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-6">
            Dioptimalkan untuk Industri Retail, Perhotelan, Finansial & Pelayanan Publik
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            <div className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 text-center">
              <div className="text-2xl font-black text-white tracking-tight">10.000+</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Ulasan Teranalisis</div>
            </div>
            <div className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 text-center">
              <div className="text-2xl font-black text-blue-400 tracking-tight">&lt; 3 Detik</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Pemrosesan AI Gemini</div>
            </div>
            <div className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 text-center">
              <div className="text-2xl font-black text-emerald-400 tracking-tight">100%</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Bahasa & Slang Indonesia</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
