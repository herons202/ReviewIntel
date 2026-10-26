'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { Review } from '@/types';
import {
  UploadCloud,
  Trash2,
  Star,
  MessageSquareText,
  Filter,
  Loader2,
  Calendar,
  Building2,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, positive, negative, neutral
  const [deleting, setDeleting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const supabase = createClient();

  const fetchReviews = async () => {
    try {
      setLoading(true);
      let list: any[] = [];

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          let query = supabase
            .from('reviews')
            .select('*')
            .eq('user_id', session.user.id)
            .order('date', { ascending: false });

          if (filter !== 'all') {
            query = query.eq('sentiment', filter);
          }

          const { data, error: fetchError } = await query;
          if (!fetchError && data && data.length > 0) {
            list = data;
          }
        }
      } catch (e) {
        console.warn('Supabase reviews bypassed:', e);
      }

      // Jika belum ada di Supabase, cek ulasan lokal yang diunggah
      if (list.length === 0 && typeof window !== 'undefined') {
        const localStored = localStorage.getItem('aksiva_local_reviews');
        if (localStored) {
          try {
            const parsed = JSON.parse(localStored);
            if (Array.isArray(parsed) && parsed.length > 0) {
              list = parsed;
              if (filter !== 'all') {
                list = list.filter((r: any) => r.sentiment === filter);
              }
            }
          } catch {}
        }
      }

      setReviews(list);
    } catch (err) {
      setError('Error saat memuat ulasan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [filter]);

  // Hapus semua review milik user
  const handleDeleteAll = async () => {
    if (reviews.length === 0) return;
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus semua (${reviews.length}) review yang ada saat ini? Data yang dihapus tidak dapat dipulihkan.`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      // Hapus dari Supabase jika ada sesi
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          await supabase
            .from('reviews')
            .delete()
            .eq('user_id', session.user.id);
        }
      } catch {}

      // Hapus juga dari storage lokal
      if (typeof window !== 'undefined') {
        localStorage.removeItem('aksiva_local_reviews');
      }

      setReviews([]);
    } catch (err: any) {
      alert(err?.message || 'Error saat menghapus reviews');
    } finally {
      setDeleting(false);
    }
  };

  // Hapus 1 baris review spesifik
  const handleDeleteSingle = async (id: string, index?: number) => {
    if (!window.confirm('Hapus ulasan ini?')) return;
    setDeletingId(id);
    try {
      if (id && !id.startsWith('local_')) {
        try {
          await supabase.from('reviews').delete().eq('id', id);
        } catch {}
      }

      setReviews((prev) => {
        const updated = prev.filter((r, i) => (r.id ? r.id !== id : i !== index));
        if (typeof window !== 'undefined') {
          localStorage.setItem('aksiva_local_reviews', JSON.stringify(updated));
        }
        return updated;
      });
    } catch (err: any) {
      alert(err?.message || 'Error saat menghapus ulasan');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-3" />
        <p className="text-slate-400 text-sm font-medium">Memuat daftar ulasan...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-rose-950/40 border border-rose-900/60 text-rose-300 rounded-xl flex items-center gap-2.5 text-sm">
        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  // JIKA DATASET BELUM DIUNGGAH
  if (reviews.length === 0 && filter === 'all') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center shadow-sm max-w-xl mx-auto my-12 transition-colors">
        <div className="w-16 h-16 bg-blue-950/60 text-blue-400 border border-blue-800/60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-inner">
          <FileSpreadsheet className="w-8 h-8 stroke-1" />
        </div>
        <h3 className="text-lg font-extrabold text-white mb-2">Belum Ada Ulasan Tersimpan</h3>
        <p className="text-xs text-slate-400 mb-6 leading-relaxed max-w-md mx-auto">
          Database ulasan Anda saat ini masih kosong. Silakan unggah file dataset CSV di menu Upload untuk mulai menjelajahi dan memfilter ulasan pelanggan.
        </p>
        <Link
          href="/dashboard/upload"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl hover:bg-blue-500 font-bold text-xs transition shadow-md shadow-blue-600/25 cursor-pointer"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Unggah Dataset CSV Sekarang</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Review Explorer</h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-950/70 text-blue-400 border border-blue-800/60">
              {reviews.length} Ulasan
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Jelajahi dan saring ulasan pelanggan berdasarkan sentimen, tanggal, dan cabang fisik
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/upload"
            className="px-3.5 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-500 transition font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload Baru</span>
          </Link>
          <button
            onClick={handleDeleteAll}
            disabled={deleting || reviews.length === 0}
            className="px-3.5 py-2 bg-rose-950/40 text-rose-400 border border-rose-900/60 rounded-xl hover:bg-rose-900/50 transition font-semibold text-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{deleting ? 'Menghapus...' : 'Hapus Semua'}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
          <Filter className="w-3.5 h-3.5" /> Filter:
        </span>
        {[
          { id: 'all', label: 'Semua' },
          { id: 'positive', label: 'Positif' },
          { id: 'negative', label: 'Negatif' },
          { id: 'neutral', label: 'Netral' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              filter === f.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xs overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-950 border-b border-slate-800 text-xs font-semibold text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Teks Ulasan</th>
                <th className="px-4 py-3.5 text-center">Rating</th>
                <th className="px-4 py-3.5 text-center">Sentimen</th>
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-4 py-3.5">Cabang</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Tidak ada ulasan dengan filter sentimen "{filter}".
                  </td>
                </tr>
              ) : (
                reviews.map((review, idx) => (
                  <tr key={review.id || idx} className="hover:bg-slate-800/40 transition">
                    <td className="px-5 py-4 max-w-md">
                      <p className="text-slate-200 font-medium leading-relaxed">
                        {review.text}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 font-bold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>{review.rating || 5}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      {review.sentiment === 'positive' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          <span>Positif</span>
                        </span>
                      )}
                      {review.sentiment === 'negative' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-950/60 text-rose-400 border border-rose-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                          <span>Negatif</span>
                        </span>
                      )}
                      {review.sentiment === 'neutral' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/60 text-amber-400 border border-amber-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                          <span>Netral</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-400 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{review.date ? String(review.date).split('T')[0] : '-'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-400 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                        <span>{review.branch || 'Semua Cabang'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleDeleteSingle(review.id, idx)}
                        disabled={deletingId === review.id}
                        title="Hapus ulasan ini"
                        className="text-slate-400 hover:text-rose-400 p-1 rounded-lg hover:bg-slate-800 transition disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
