'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { LogOut, User } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export function DashboardHeader() {
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      try {
        if (typeof window !== 'undefined') {
          const authUser = localStorage.getItem('aksiva_auth_user') || localStorage.getItem('aksiva_demo_user');
          if (authUser) {
            try {
              const parsed = JSON.parse(authUser);
              if (parsed?.email) {
                setUser({ email: parsed.email });
                return;
              }
            } catch {
              // fallback
            }
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        setUser(session?.user || null);
      } catch (err) {
        console.error('Error fetching session:', err);
      }
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    setLoading(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('aksiva_auth_user');
        localStorage.removeItem('aksiva_demo_user');
      }
      try {
        await supabase.auth.signOut();
      } catch {}
      router.push('/auth/login');
    } catch (err) {
      console.error('Logout error:', err);
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  return (
    <header className="bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90 px-6 sm:px-8 py-3.5 flex justify-between items-center sticky top-0 z-30 shadow-md transition-colors">
      <div>
        <h1 className="text-lg font-extrabold text-white tracking-tight">
          Executive Cockpit
        </h1>
        <p className="text-xs text-slate-400">
          Analisis Reputasi Multi-Channel & Intelijen Sentimen
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* Toggle Dark / Light Mode */}
        <ThemeToggle />

        {/* User profile preview */}
        {user?.email ? (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-left transition-colors">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
              {userInitial}
            </div>
            <div className="hidden sm:block text-left pr-1">
              <p className="text-xs font-semibold text-slate-200 leading-tight truncate max-w-[180px]">
                {user.email}
              </p>
              <p className="text-[10px] text-slate-400">Akun Terverifikasi</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-slate-400 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
            <User className="w-4 h-4 text-slate-400" />
            <span>Pengguna</span>
          </div>
        )}

        {/* Logout button */}
        <button
          onClick={handleLogout}
          disabled={loading}
          aria-label="Logout"
          title="Keluar dari akun"
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-rose-950/50 text-slate-300 hover:text-rose-400 px-3.5 py-1.5 rounded-xl border border-slate-800 hover:border-rose-900/60 transition text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{loading ? 'Keluar...' : 'Keluar'}</span>
        </button>
      </div>
    </header>
  );
}
