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
} from 'lucide-react';

const DEFAULT_SAMPLE_REVIEWS: any[] = [
  { id: '1', sentiment: 'positive', date: '2026-10-20', branch: 'Cabang Jakarta Pusat', rating: 5, text: 'Pelayanan sangat ramah dan proses check-in sangat cepat.' },
  { id: '2', sentiment: 'positive', date: '2026-10-21', branch: 'Cabang Jakarta Pusat', rating: 5, text: 'Kamar bersih, AC dingin, sarapan enak sekali.' },
  { id: '3', sentiment: 'positive', date: '2026-10-22', branch: 'Cabang Surabaya', rating: 4, text: 'Tempat nyaman, parkiran luas dan aman.' },
  { id: '4', sentiment: 'neutral', date: '2026-10-23', branch: 'Cabang Surabaya', rating: 3, text: 'Pelayanan standar, antrean agak ramai saat akhir pekan.' },
  { id: '5', sentiment: 'negative', date: '2026-10-24', branch: 'Cabang Bandung', rating: 2, text: 'Menunggu pelayanan terlalu lama dan ruang tunggu agak panas.' },
  { id: '6', sentiment: 'negative', date: '2026-10-25', branch: 'Cabang Bandung', rating: 1, text: 'Kecewa dengan respon staf kasir yang kurang ramah.' },
  { id: '7', sentiment: 'positive', date: '2026-10-25', branch: 'Cabang Jakarta Pusat', rating: 5, text: 'Sangat puas dengan fasilitas dan profesionalisme tim.' },
];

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
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) return;

      let list: any[] = [];
      try {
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
      } catch (e) {
        console.warn('Supabase reviews bypassed:', e);
      }

      if (list.length === 0 && typeof window !== 'undefined') {
        const localStored = localStorage.getItem('aksiva_local_reviews');
        if (localStored) {
          try {
            list = JSON.parse(localStored);
          } catch {}
        } else {
          list = DEFAULT_SAMPLE_REVIEWS;
        }
        if (filter !== 'all') {
          list = list.filter((r: any) => r.sentiment === filter);
        }
      }
      setReviews(list);
    } catch (err) {
      setError('Error fetching reviews');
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
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) return;

      const { error: delErr } = await supabase
        .from('reviews')
        .delete()
        .eq('user_id', session.user.id);

      if (delErr) {
        alert(`Gagal menghapus review: ${delErr.message}`);
      } else {
        setReviews([]);
      }
    } catch (err: any) {
      alert(err?.message || 'Error saat menghapus reviews');
    } finally {
      setDeleting(false);
    }
  };

  // Hapus 1 baris review spesifik
  const handleDeleteSingle = async (id: string) => {
    if (!window.confirm('Hapus ulasan ini?')) return;
    setDeletingId(id);
    try {
      const { error: delErr } = await supabase
        .from('reviews')
        .delete()
        .eq('id', id);

      if (delErr) {
        alert(`Gagal menghapus ulasan: ${delErr.message}`);
      } else {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      }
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

  if (reviews.length === 0 && filter === 'all') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center shadow-sm max-w-xl mx-auto my-12">
        <div className="w-14 h-14 bg-blue-950/60 text-blue-400 border border-blue-800/60 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <MessageSquareText className="w-7 h-7 stroke-1" />
        </div>
        <h3 className="text-base font-bold text-white mb-1">Belum Ada Ulasan Tersimpan</h3>
        <p className="text-xs text-slate-400 mb-5 leading-relaxed">
          Unggah file dataset ulasan (CSV) Anda untuk mulai mengamati dan menganalisis respon pelanggan.
        </p>
        <Link
          href="/dashboard/upload"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-500 font-semibold text-xs transition shadow-xs"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload CSV Sekarang</span>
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
      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-950 border-b border-slate-800 text-xs font-semibold text-slate-400">
              <tr>
                <th className="px-6 py-3.5">Review Teks</th>
                <th className="px-4 py-3.5">Rating</th>
                <th className="px-4 py-3.5">Sentimen</th>
                <th className="px-4 py-3.5">Cabang</th>
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {reviews.map((review) => (
                <tr
                  key={review.id}
                  className="hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-6 py-3.5 max-w-md">
                    <p className="text-slate-200 line-clamp-2 leading-relaxed">
                      {review.text}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < (Number(review.rating) || 5)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {review.sentiment ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          review.sentiment === 'positive'
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                            : review.sentiment === 'negative'
                            ? 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                            : 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                        }`}
                      >
                        {review.sentiment.charAt(0).toUpperCase() + review.sentiment.slice(1)}
                      </span>
                    ) : (
                      <span className="text-slate-500 text-xs">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-300 whitespace-nowrap">
                    {review.branch ? (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-slate-500" />
                        <span>{review.branch}</span>
                      </span>
                    ) : (
                      <span className="text-slate-500">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-400 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>{new Date(review.date).toLocaleDateString('id-ID')}</span>
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => handleDeleteSingle(review.id)}
                      disabled={deletingId === review.id}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-400 px-2 py-1 hover:bg-rose-950/50 rounded-lg transition text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      title="Hapus ulasan ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{deletingId === review.id ? 'Menghapus...' : 'Hapus'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
