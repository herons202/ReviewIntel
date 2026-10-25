import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-base">A</span>
              </div>
              <span className="font-bold text-white text-base tracking-tight">Aksiva AI</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Platform analitik intelijen reputasi bisnis & opini publik multi-channel berbasis Google Gemini.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3.5">Produk</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="#features" className="hover:text-white transition">Fitur Utama</Link></li>
              <li><Link href="#solution" className="hover:text-white transition">Alur Kerja</Link></li>
              <li><Link href="/dashboard" className="hover:text-white transition">Live Cockpit</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3.5">Perusahaan</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="#" className="hover:text-white transition">Tentang Kami</Link></li>
              <li><Link href="#" className="hover:text-white transition">Dokumentasi API</Link></li>
              <li><a href="mailto:contact@aksiva.ai" className="hover:text-white transition">Kontak Kerjasama</a></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3.5">Keamanan & Privasi</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="#" className="hover:text-white transition">Kebijakan Privasi</Link></li>
              <li><Link href="#" className="hover:text-white transition">Ketentuan Layanan</Link></li>
              <li><Link href="#" className="hover:text-white transition">Row-Level Security (RLS)</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-slate-900 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <p>© 2026 Aksiva AI. Seluruh hak cipta dilindungi undang-undang.</p>
          <p className="text-[11px]">Powered by Google Gemini 3.1 & Next.js 16</p>
        </div>
      </div>
    </footer>
  );
}
