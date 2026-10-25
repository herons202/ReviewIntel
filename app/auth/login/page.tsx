'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { Mail, Lock, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const supabase = createClient();

  // Cek apakah env supabase valid (bukan dummy)
  const isSupabaseConfigured =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('your-project-id');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validasi input
    if (!email || !password) {
      setError('Email dan kata sandi harus diisi');
      setLoading(false);
      return;
    }

    try {
      // Jika kredensial Supabase masih dummy atau gagal konek, izinkan login lokal demo
      if (!isSupabaseConfigured) {
        localStorage.setItem(
          'aksiva_demo_user',
          JSON.stringify({ email, id: 'demo-user-id' })
        );
        router.push('/dashboard');
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Jika gagal karena offline/failed to fetch, tawarkan opsi demo
        if (signInError.message.includes('Failed to fetch') || signInError.status === 0) {
          setError(
            'Koneksi ke Supabase Cloud terputus. Anda bisa menggunakan tombol "Mode Demo" di bawah.'
          );
        } else {
          setError(signInError.message || 'Email atau password salah');
        }
        return;
      }

      if (data?.session) {
        localStorage.removeItem('aksiva_demo_user');
        router.push('/dashboard');
      }
    } catch (err: any) {
      console.error('Login catch error:', err);
      setError(
        'Terjadi kendala jaringan saat menghubungi server autentikasi. Gunakan "Masuk Cepat Mode Demo" untuk login instan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    localStorage.setItem(
      'aksiva_demo_user',
      JSON.stringify({ email: 'demo@aksiva.ai', id: 'demo-user-id' })
    );
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-4 group">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <span className="text-white font-extrabold text-lg">A</span>
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">Aksiva AI</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-1">
            Masuk ke Cockpit
          </h1>
          <p className="text-xs text-slate-400">
            Akses dashboard analitik reputasi & wawasan sentimen
          </p>
        </div>

        {/* Demo Mode Notice if Supabase not configured */}
        {!isSupabaseConfigured && (
          <div className="mb-5 p-4 rounded-xl bg-blue-950/50 border border-blue-800/60 text-blue-200 text-xs shadow-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-blue-300">
              <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Mode Demo Lokal Siap Digunakan</span>
            </div>
            <p className="text-blue-300/90 leading-relaxed text-[11px]">
              Kredensial database Supabase di <code className="bg-blue-900/60 px-1 py-0.5 rounded font-mono">.env.local</code> belum diisi URL project nyata. Anda dapat langsung mengklik tombol <strong>Masuk Mode Demo</strong> di bawah untuk menjelajahi dashboard tanpa perlu akun Supabase.
            </p>
          </div>
        )}

        {/* Form Card */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 sm:p-7 shadow-xl">
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Error Message */}
            {error && (
              <div className="p-3.5 bg-rose-950/50 border border-rose-900/60 text-rose-300 rounded-xl text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Perusahaan
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@perusahaan.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2.5 rounded-xl hover:bg-blue-500 transition font-semibold text-xs disabled:opacity-50 disabled:cursor-not-allowed shadow-xs flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <span>{loading ? 'Sedang Masuk...' : 'Masuk ke Dashboard'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Quick Demo Login Option */}
          <div className="mt-5 pt-5 border-t border-slate-800">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 py-2.5 rounded-xl transition font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Masuk Cepat Mode Demo (demo@aksiva.ai)</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-400 text-xs mt-6">
          Belum punya akun Supabase?{' '}
          <Link href="/auth/signup" className="text-blue-400 hover:underline font-semibold">
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
