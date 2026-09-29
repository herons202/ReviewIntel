'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';

export function DashboardHeader() {
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setUser(session?.user || null);
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    router.push('/');
  };

  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-gray-900">Customer Feedback Overview</h1>

      <div className="flex items-center gap-4">
        {user && (
          <div className="text-right">
            <p className="text-sm text-gray-600">Welcome,</p>
            <p className="text-sm font-semibold text-gray-900">{user.email}</p>
          </div>
        )}

        <button
          onClick={handleLogout}
          disabled={loading}
          className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </header>
  );
}