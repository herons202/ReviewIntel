'use client';

import Link from 'next/link';
import { ArrowRight, Mail, ShieldCheck, Sparkles } from 'lucide-react';

export function CTASection() {
  return (
    <section className="py-20 bg-slate-950 text-white relative overflow-hidden border-t border-slate-800">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-900/40 text-blue-300 rounded-full text-xs font-semibold mb-6 border border-blue-700/50">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Siap Mengoptimalkan Reputasi Brand Anda?</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mb-6 tracking-tight leading-tight">
          Mulai Pahami Opini Pelanggan Anda Hari Ini
        </h2>
        <p className="text-base sm:text-lg text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed">
          Tingkatkan loyalitas konsumen dan selamatkan kepuasan pelanggan sebelum komplain menjadi viral di media sosial.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
          <Link
            href="/auth/signup"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-7 py-3.5 rounded-xl hover:bg-blue-500 transition font-bold text-sm shadow-lg shadow-blue-600/25 cursor-pointer"
          >
            <span>Daftar Coba Gratis</span>
            <ArrowRight className="w-4 h-4 text-white" />
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 border border-slate-700 bg-slate-900/80 text-slate-200 px-7 py-3.5 rounded-xl hover:bg-slate-800 hover:text-white transition font-semibold text-sm cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Mode Demo Cockpit</span>
          </Link>
        </div>

        <p className="text-slate-400 mt-8 text-xs font-medium">
          Tanpa kartu kredit. Akses instan ke visualisasi sentimen multi-kanal.
        </p>
      </div>
    </section>
  );
}
