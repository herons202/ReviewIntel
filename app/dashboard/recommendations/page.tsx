'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Zap,
  Target,
  Users,
  Printer,
  Sparkles,
  Filter,
  Check,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import { createClient } from '@/lib/supabase';

interface RecommendationItem {
  id: string;
  title: string;
  category: 'quick_win' | 'strategic' | 'operational';
  department: 'Operasional' | 'Customer Experience' | 'Produk & QC' | 'Legal & PR';
  priority: 'Kritis' | 'Tinggi' | 'Sedang';
  description: string;
  rootCause: string;
  impactKpi: string;
  status: 'pending' | 'in_progress' | 'completed';
}

const DEFAULT_RECOMMENDATIONS: RecommendationItem[] = [
  {
    id: 'rec-1',
    title: 'Pelatihan Sertifikasi Edukasi Anti-Penipuan & Kampanye CertiEye QR',
    category: 'quick_win',
    department: 'Legal & PR',
    priority: 'Kritis',
    description: 'Luncurkan serial konten edukasi video pendek di TikTok & Instagram mengenai cara verifikasi keaslian CertiCard via aplikasi CertiEye untuk meredam kekhawatiran maraknya penipuan broker liar.',
    rootCause: 'Banyak ulasan negatif warganet yang cemas terhadap produk tiruan dan penipuan di marketplace tidak resmi.',
    impactKpi: 'Menurunkan keluhan keaslian hingga 65% dalam 30 hari.',
    status: 'in_progress',
  },
  {
    id: 'rec-2',
    title: 'Digitalisasi Sistem Antrean Butik Fisik & Notifikasi Real-time Buyback',
    category: 'quick_win',
    department: 'Operasional',
    priority: 'Tinggi',
    description: 'Implementasikan tiket antrean digital berbasis WhatsApp/Web agar pelanggan tidak perlu menunggu fisik di lokasi saat proses buyback dan penukaran kuota emas.',
    rootCause: 'Keluhan antrean panjang saat jam istirahat dan ketidakpastian estimasi waktu pelayanan di loket.',
    impactKpi: 'Meningkatkan CSAT kepuasan antrean dari 3.1 ke 4.6 bintang.',
    status: 'pending',
  },
  {
    id: 'rec-3',
    title: 'Optimalisasi Pasokan Restock Gramatur Kecil (0.5 gr & 1 gr) di Butik Online',
    category: 'strategic',
    department: 'Produk & QC',
    priority: 'Kritis',
    description: 'Tingkatkan alokasi kapasitas cetak harian untuk gramatur ritel mikro (0.5 - 1 gram) yang memiliki frekuensi sold-out harian tertinggi oleh segmen pembeli muda.',
    rootCause: 'Tingginya ulasan netral-kecewa di kanal YouTube & X karena produk selalu habis dalam hitungan menit saat restock.',
    impactKpi: 'Meningkatkan konversi penjualan e-commerce sebesar 28%.',
    status: 'pending',
  },
  {
    id: 'rec-4',
    title: 'SOP Penjelasan Kebijakan Pelindung Mika / Segel Plastik CertiCard',
    category: 'operational',
    department: 'Customer Experience',
    priority: 'Sedang',
    description: 'Sediakan kartu panduan saku dan FAQ banner di butik yang menjelaskan bahwa goresan minor pada lapisan plastik luar sama sekali tidak mengurangi kemurnian maupun harga buyback resmi.',
    rootCause: 'Kesalahpahaman pembeli pemula yang mengira kemasan tergores akan terkena potongan harga saat dijual kembali.',
    impactKpi: 'Menghilangkan 90% tiket komplain terkait plastik pelindung.',
    status: 'completed',
  },
  {
    id: 'rec-5',
    title: 'Penerbitan Surat Edaran Klarifikasi Transparansi Kasus Hukum Peradilan',
    category: 'strategic',
    department: 'Legal & PR',
    priority: 'Tinggi',
    description: 'Keluarkan rilis resmi berkala yang menegaskan bahwa vonis perkara hukum oknum mantan karyawan merupakan wujud komitmen zero-tolerance terhadap manipulasi dokumen demi melindungi hak publik.',
    rootCause: 'Residu sentimen negatif di media portal berita yang masih mengaitkan kasus lama dengan tata kelola emas ritel.',
    impactKpi: 'Menjaga sentimen negatif publik tetap di bawah batas aman <5%.',
    status: 'in_progress',
  },
];

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [hasReviews, setHasReviews] = useState<boolean | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const supabase = createClient();

  useEffect(() => {
    const checkData = async () => {
      setLoading(true);
      try {
        let count = 0;
        if (typeof window !== 'undefined') {
          const local = localStorage.getItem('aksiva_local_reviews');
          if (local) {
            try {
              const parsed = JSON.parse(local);
              if (Array.isArray(parsed) && parsed.length > 0) {
                count = parsed.length;
              }
            } catch {}
          }
        }

        if (count === 0) {
          try {
            const { count: dbCount } = await supabase
              .from('reviews')
              .select('*', { count: 'exact', head: true });
            if (dbCount && dbCount > 0) {
              count = dbCount;
            }
          } catch {}
        }

        if (count > 0) {
          setHasReviews(true);
          const saved = localStorage.getItem('aksiva_recommendations_v1');
          if (saved) {
            setRecommendations(JSON.parse(saved));
          } else {
            setRecommendations(DEFAULT_RECOMMENDATIONS);
          }
        } else {
          setHasReviews(false);
          setRecommendations([]);
        }
      } catch (e) {
        setHasReviews(false);
      } finally {
        setLoading(false);
      }
    };

    checkData();
  }, []);

  const updateStatus = (id: string, newStatus: 'pending' | 'in_progress' | 'completed') => {
    const updated = recommendations.map((item) =>
      item.id === id ? { ...item, status: newStatus } : item
    );
    setRecommendations(updated);
    try {
      localStorage.setItem('aksiva_recommendations_v1', JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed saving to localStorage', e);
    }
  };

  const resetToDefault = () => {
    setRecommendations(DEFAULT_RECOMMENDATIONS);
    try {
      localStorage.removeItem('aksiva_recommendations_v1');
    } catch (e) {}
  };

  const filtered = recommendations.filter((item) => {
    const matchDept = departmentFilter === 'all' || item.department === departmentFilter;
    const matchCat = categoryFilter === 'all' || item.category === categoryFilter;
    return matchDept && matchCat;
  });

  const total = recommendations.length;
  const completed = recommendations.filter((r) => r.status === 'completed').length;
  const inProgress = recommendations.filter((r) => r.status === 'in_progress').length;
  const pending = recommendations.filter((r) => r.status === 'pending').length;
  const progressPercent = Math.round((completed / total) * 100) || 0;

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'Kritis':
        return 'bg-rose-950/60 text-rose-400 border-rose-800/60';
      case 'Tinggi':
        return 'bg-amber-950/60 text-amber-400 border-amber-800/60';
      default:
        return 'bg-blue-950/60 text-blue-400 border-blue-800/60';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-slate-400 text-sm font-medium">Memuat rekomendasi tindakan...</p>
      </div>
    );
  }

  if (!hasReviews) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 sm:p-14 text-center shadow-sm max-w-xl mx-auto my-12 transition-colors">
        <div className="w-16 h-16 bg-blue-950/60 text-blue-400 border border-blue-800/60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-inner">
          <Target className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-extrabold text-white mb-2">Belum Ada Rekomendasi Tindakan</h3>
        <p className="text-xs text-slate-400 mb-6 leading-relaxed max-w-md mx-auto">
          Matriks inisiatif taktis dan mitigasi risiko akan digenerate secara otomatis setelah Anda mengunggah file dataset ulasan (CSV).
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
    <div className="space-y-8 max-w-7xl mx-auto pb-16 print:p-0 print:space-y-4">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 print:border-none print:pb-2">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-blue-400 bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-800/60 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-blue-400" />
              <span>AI Action Planner</span>
            </span>
            <span className="text-slate-700">•</span>
            <span className="text-xs text-slate-400 font-semibold">C-Level Priority Matrix</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Rekomendasi Tindakan Strategis & Mitigasi Risiko
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Matriks inisiatif terarah berbasis anomali ulasan pelanggan, siap didelegasikan ke tim operasional, PR, dan produk.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            onClick={resetToDefault}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
            title="Kembalikan status awal rencana kerja"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Action Plan</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Progress Bar Overall */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              <span>Tingkat Eksekusi</span>
              <Target className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-white tracking-tight">
              {progressPercent}%
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {completed} dari {total} inisiatif diselesaikan
            </p>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mt-4">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* In Progress */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            <span>Sedang Dijalankan</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 tracking-tight">
            {inProgress}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Membutuhkan pemantauan berkala</p>
        </div>

        {/* Pending Action */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            <span>Belum Dimulai</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400 tracking-tight">
            {pending}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Perlu alokasi penanggung jawab</p>
        </div>

        {/* Quick Wins */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            <span>Quick Wins Tersedia</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 tracking-tight">
            {recommendations.filter((r) => r.category === 'quick_win').length}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Dampak tinggi, waktu &lt; 30 hari</p>
        </div>
      </div>

      {/* Filter Matrix Bar */}
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span>Filter Kategori:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Semua Kategori' },
              { id: 'quick_win', label: 'Quick Wins' },
              { id: 'strategic', label: 'Strategis' },
              { id: 'operational', label: 'Operasional' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Department Filter */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-400">Departemen:</label>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="text-xs bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 font-semibold text-slate-200 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Tim</option>
            <option value="Operasional">Operasional</option>
            <option value="Customer Experience">Customer Experience</option>
            <option value="Produk & QC">Produk & QC</option>
            <option value="Legal & PR">Legal & PR</option>
          </select>
        </div>
      </div>

      {/* Recommendations Cards Grid */}
      <div className="space-y-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className={`bg-slate-900 rounded-2xl border p-5 sm:p-6 shadow-sm transition-all ${
              item.status === 'completed'
                ? 'border-emerald-800/60 bg-emerald-950/20'
                : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2.5 flex-1">
                {/* Meta Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${getPriorityBadge(
                      item.priority
                    )}`}
                  >
                    Prioritas {item.priority}
                  </span>

                  <span className="text-[10px] font-bold text-slate-300 bg-slate-950 px-2.5 py-0.5 rounded-full border border-slate-800 flex items-center gap-1">
                    <Users className="w-3 h-3 text-slate-400" />
                    <span>{item.department}</span>
                  </span>

                  <span className="text-[10px] font-bold text-indigo-300 bg-indigo-950/60 px-2.5 py-0.5 rounded-full border border-indigo-800/60">
                    {item.category === 'quick_win'
                      ? 'Quick Win'
                      : item.category === 'strategic'
                      ? 'Inisiatif Strategis'
                      : 'Perbaikan Operasional'}
                  </span>
                </div>

                {/* Title */}
                <h3
                  className={`text-base font-bold tracking-tight ${
                    item.status === 'completed' ? 'text-slate-500 line-through' : 'text-white'
                  }`}
                >
                  {item.title}
                </h3>

                {/* Description */}
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {item.description}
                </p>

                {/* Root Cause & KPI Impact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-3 text-xs">
                    <span className="font-bold text-rose-300 block mb-0.5 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                      <span>Akar Masalah (Voice of Customer):</span>
                    </span>
                    <span className="text-rose-200">{item.rootCause}</span>
                  </div>

                  <div className="bg-emerald-950/30 border border-emerald-900/50 rounded-xl p-3 text-xs">
                    <span className="font-bold text-emerald-300 block mb-0.5 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Target Perbaikan KPI:</span>
                    </span>
                    <span className="text-emerald-200 font-medium">{item.impactKpi}</span>
                  </div>
                </div>
              </div>

              {/* Status Action Controls */}
              <div className="flex flex-col items-start lg:items-end justify-between shrink-0 gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-800">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Status Pelaksanaan
                </span>

                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => updateStatus(item.id, 'pending')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      item.status === 'pending'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800 shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Belum
                  </button>
                  <button
                    onClick={() => updateStatus(item.id, 'in_progress')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      item.status === 'in_progress'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800 shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Berjalan
                  </button>
                  <button
                    onClick={() => updateStatus(item.id, 'completed')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                      item.status === 'completed'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>Selesai</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
