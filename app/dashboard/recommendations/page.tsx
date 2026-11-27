'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Printer,
  Sparkles,
  UploadCloud,
  Building2,
  Calendar,
  Target,
  AlertTriangle,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { createClient } from '@/lib/supabase';

interface RecommendationReportData {
  detected_industry: string;
  scope_title: string;
  total_sample: number;
  date_range: string;
  sentiment: {
    positive_percentage: number;
    neutral_percentage: number;
    negative_percentage: number;
  };
  macro_narratives: string[];
  conclusions: string[];
  implications: string[];
}

// Warna Pie Chart persis sesuai foto referensi eksekutif
const PIE_COLORS = {
  positive: '#729998', // Sage teal
  negative: '#e06c64', // Coral red
  neutral: '#eab938',  // Mustard gold
};

function formatIndonesianNumber(val: number): string {
  return Number(val || 0).toLocaleString('id-ID', {
    minimumFractionDigits: Number.isInteger(Number(val)) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function formatDateRange(reviews: any[]): string {
  const validDates = reviews
    .map((r) => new Date(r.date))
    .filter((d) => !isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime());

  if (validDates.length === 0) return 'Periode Data Terkini';

  const opts: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  };

  const first = validDates[0].toLocaleDateString('id-ID', opts);
  const last = validDates[validDates.length - 1].toLocaleDateString('id-ID', opts);
  return first === last ? first : `${first} – ${last}`;
}

function detectIndustryFromReviews(reviews: any[]): string {
  const sampleText = reviews
    .slice(0, 80)
    .map((r) => `${r.text || ''} ${r.branch || ''}`.toLowerCase())
    .join(' ');

  if (/(antam|emas|logam mulia|buyback|certicard|butik emas|gram)/.test(sampleText)) {
    return 'Logam Mulia & Retail Investasi';
  }
  if (/(hotel|kamar|check-in|checkin|sarapan|breakfast|resepsionis|kolam renang|menginap|ac kamar)/.test(sampleText)) {
    return 'Perhotelan & Hospitality';
  }
  if (/(bengkel|servis|service|mekanik|montir|oli|sparepart|motor|mobil|dealer|astra)/.test(sampleText)) {
    return 'Bengkel & Layanan Otomotif';
  }
  if (/(makanan|minuman|menu|kopi|restoran|cafe|kafe|rasa|porsi|pelayan|kasir)/.test(sampleText)) {
    return 'Kuliner, Restoran & Kafe';
  }
  if (/(bpjs|pasien|dokter|klinik|rumah sakit|puskesmas|obat|faskes|antrean medis)/.test(sampleText)) {
    return 'Layanan Kesehatan & Publik';
  }
  return 'Layanan & Operasional Bisnis';
}

function extractTopThemes(reviews: any[], sentimentType: 'positive' | 'negative' | 'neutral'): string[] {
  const subset = reviews.filter((r) => r.sentiment === sentimentType);
  const combined = subset.map((r) => String(r.text || '').toLowerCase()).join(' ');

  const themeCatalog: { label: string; regex: RegExp }[] = [
    { label: 'keramahan dan kesigapan staf', regex: /(ramah|sopan|staf|staff|karyawan|pelayan|cs|admin|resepsionis|mekanik|montir)/g },
    { label: 'kebersihan dan kenyamanan fasilitas', regex: /(bersih|nyaman|rapi|kotor|bau|ac|ruang tunggu|fasilitas|kamar|toilet|parkir)/g },
    { label: 'kecepatan layanan dan durasi antrean', regex: /(cepat|lama|lambat|lelet|antre|antri|tunggu|respon|check-in|proses)/g },
    { label: 'kualitas produk dan hasil layanan', regex: /(bagus|enak|berkualitas|asli|palsu|rusak|mantap|sempurna|rapi|servis|menu|rasa)/g },
    { label: 'kesesuaian harga dan transparansi biaya', regex: /(harga|mahal|murah|biaya|tarif|promo|diskon|worth|biaya)/g },
    { label: 'edukasi, informasi, dan aksesibilitas', regex: /(informasi|info|edukasi|lokasi|jadwal|jam buka|stok|booking|aplikasi|pembayaran)/g },
  ];

  const scored = themeCatalog
    .map((t) => ({
      label: t.label,
      hits: (combined.match(t.regex) || []).length,
    }))
    .filter((t) => t.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  return scored.slice(0, 3).map((s) => s.label);
}

function buildDynamicFallbackReport(
  reviews: any[],
  branch: string,
  allBranches: string[]
): RecommendationReportData {
  const total = reviews.length;
  const posCount = reviews.filter((r) => r.sentiment === 'positive').length;
  const negCount = reviews.filter((r) => r.sentiment === 'negative').length;
  const neuCount = reviews.filter((r) => r.sentiment === 'neutral').length;

  const posPct = total > 0 ? Number(((posCount / total) * 100).toFixed(2)) : 0;
  const negPct = total > 0 ? Number(((negCount / total) * 100).toFixed(2)) : 0;
  const neuPct = total > 0 ? Number(Math.max(0, 100 - posPct - negPct).toFixed(2)) : 0;

  const industry = detectIndustryFromReviews(reviews);
  const dateRange = formatDateRange(reviews);
  const branchText =
    branch !== 'all'
      ? `unit/cabang ${branch}`
      : allBranches.length > 1
      ? `${allBranches.length} cabang (${allBranches.slice(0, 4).join(', ')}${allBranches.length > 4 ? ', dan lainnya' : ''})`
      : 'seluruh kanal ulasan yang diunggah';

  const posThemes = extractTopThemes(reviews, 'positive');
  const negThemes = extractTopThemes(reviews, 'negative');
  const neuThemes = extractTopThemes(reviews, 'neutral');

  const negLabel = negPct < 5 ? 'pada kisaran <5%' : `sekitar ${formatIndonesianNumber(negPct)}%`;

  const macro_narratives = [
    `Berdasarkan pengambilan sampel ulasan pelanggan pada ${branchText}, terdapat indikasi bahwa sentimen negatif berada ${negLabel}, sentimen netral sekitar ${formatIndonesianNumber(neuPct)}%, dan sentimen positif sekitar ${formatIndonesianNumber(posPct)}%.`,
    `Perhitungan tersebut didasarkan pada total ${total} ulasan pelanggan dalam rentang ${dateRange}, yang mencakup umpan balik terkait apresiasi, keluhan, dan saran pada sektor ${industry}.`,
  ];

  const conclusions: string[] = [
    posCount > 0
      ? `Secara umum, sentimen positif (${formatIndonesianNumber(posPct)}%) didorong oleh kepuasan pelanggan terhadap ${
          posThemes.length > 0 ? posThemes.join(', ') : 'kualitas layanan dan pengalaman pelanggan secara keseluruhan'
        }.`
      : 'Belum ditemukan volume sentimen positif yang dominan pada filter dataset yang dipilih.',
    negCount > 0
      ? `Di sisi lain, sentimen negatif (${formatIndonesianNumber(negPct)}%) terutama dipicu oleh keluhan terkait ${
          negThemes.length > 0 ? negThemes.join(', ') : 'ketidaksesuaian ekspektasi pelayanan dan respon operasional'
        } yang perlu segera ditangani.`
      : 'Sentimen negatif tercatat sangat minim (0%), menandakan tidak ada keluhan kritis yang menonjol pada sampel ini.',
    neuCount > 0
      ? `Ulasan yang cenderung netral (${formatIndonesianNumber(neuPct)}%) umumnya berisi ${
          neuThemes.length > 0 ? `catatan informatif seputar ${neuThemes.join(', ')}` : 'pertanyaan umum, catatan operasional, serta masukan perbaikan bertahap'
        }.`
      : 'Sebagian besar pelanggan menyampaikan opini yang tegas (positif atau negatif) dengan porsi komentar netral yang rendah.',
  ];

  const implications: string[] = [];
  if (posPct >= negPct * 2) {
    implications.push(
      `Dominasi sentimen positif (${formatIndonesianNumber(posPct)}%) dibandingkan sentimen negatif (${formatIndonesianNumber(negPct)}%) merepresentasikan tingkat kepercayaan dan kepuasan publik yang baik terhadap kredibilitas layanan.`
    );
  } else if (negPct >= 25) {
    implications.push(
      `Proporsi sentimen negatif sebesar ${formatIndonesianNumber(negPct)}% merupakan sinyal peringatan dini yang dapat menggerus reputasi brand dan memicu perpindahan pelanggan (churn) ke kompetitor apabila tidak segera dimitigasi.`
    );
  } else {
    implications.push(
      `Komposisi sentimen positif (${formatIndonesianNumber(posPct)}%) dan negatif (${formatIndonesianNumber(negPct)}%) menunjukkan persepsi publik yang cukup berimbang namun masih memiliki ruang perbaikan strategis.`
    );
  }

  implications.push(
    negCount > 0
      ? `Prioritas rekomendasi bagi manajemen adalah mempertahankan standar pada ${
          posThemes[0] || 'aspek unggulan layanan'
        } sembari membenahi akar keluhan utama pada ${
          negThemes[0] || 'kecepatan dan konsistensi pelayanan'
        } agar daya saing brand semakin unggul dibanding kompetitor.`
      : `Mempertahankan konsistensi pada ${
          posThemes[0] || 'kualitas produk dan pelayanan'
        } serta memperluas publikasi testimoni positif akan memperkuat posisi brand sebagai pilihan utama di pasar.`
  );

  return {
    detected_industry: industry,
    scope_title:
      branch !== 'all'
        ? `Ulasan Pelanggan — ${branch}`
        : 'Seluruh ulasan pelanggan & kanal media',
    total_sample: total,
    date_range: dateRange,
    sentiment: {
      positive_percentage: posPct,
      neutral_percentage: neuPct,
      negative_percentage: negPct,
    },
    macro_narratives,
    conclusions,
    implications,
  };
}

// Custom Label Pie Chart dengan garis penghubung persis seperti foto contoh
const RADIAN = Math.PI / 180;
const renderCustomPieLabel = (props: any) => {
  const { cx, cy, midAngle, outerRadius, name, value } = props;
  if (!value || value <= 0) return null;

  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius + 2) * cos;
  const sy = cy + (outerRadius + 2) * sin;
  const mx = cx + (outerRadius + 20) * cos;
  const my = cy + (outerRadius + 20) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 18;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';
  const formattedPct = `${formatIndonesianNumber(value)}%`;

  // Untuk label pendek "Netral" tampilkan satu baris seperti di foto, lainnya 2 baris rapi
  const isSingleLine = name === 'Netral';

  return (
    <g>
      <path
        d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`}
        stroke="var(--chart-axis)"
        strokeWidth={1.1}
        fill="none"
        opacity={0.75}
      />
      {isSingleLine ? (
        <text
          x={ex + (cos >= 0 ? 6 : -6)}
          y={ey + 4}
          textAnchor={textAnchor}
          fill="var(--chart-tooltip-text)"
          fontSize={12}
          fontWeight={500}
        >
          {`${name}; ${formattedPct}`}
        </text>
      ) : (
        <>
          <text
            x={ex + (cos >= 0 ? 6 : -6)}
            y={ey - 2}
            textAnchor={textAnchor}
            fill="var(--chart-tooltip-text)"
            fontSize={12}
            fontWeight={500}
          >
            {`${name};`}
          </text>
          <text
            x={ex + (cos >= 0 ? 6 : -6)}
            y={ey + 13}
            textAnchor={textAnchor}
            fill="var(--chart-tooltip-text)"
            fontSize={12}
            fontWeight={600}
          >
            {formattedPct}
          </text>
        </>
      )}
    </g>
  );
};

export default function RecommendationsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [branch, setBranch] = useState('all');
  const [period, setPeriod] = useState('all');
  const [availableBranches, setAvailableBranches] = useState<string[]>([]);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reportData, setReportData] = useState<RecommendationReportData | null>(null);
  const supabase = createClient();

  const loadRecommendationReport = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      let allReviews: any[] = [];

      // 1. Cek ulasan lokal terlebih dahulu
      if (typeof window !== 'undefined') {
        const local = localStorage.getItem('aksiva_local_reviews');
        if (local) {
          try {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed) && parsed.length > 0) {
              allReviews = parsed;
            }
          } catch {}
        }
      }

      // 2. Cek Supabase jika sesi login aktif
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const { data: dbReviews } = await supabase
            .from('reviews')
            .select('id, text, rating, date, branch, sentiment')
            .eq('user_id', session.user.id)
            .order('date', { ascending: false });

          if (dbReviews && dbReviews.length > 0) {
            allReviews = dbReviews;
          }
        }
      } catch {}

      if (allReviews.length === 0) {
        setTotalReviews(0);
        setAvailableBranches([]);
        setReportData(null);
        setLoading(false);
        return;
      }

      const branches = Array.from(
        new Set(
          allReviews
            .map((r) => (r.branch ? String(r.branch).trim() : ''))
            .filter(Boolean)
        )
      );
      setAvailableBranches(branches);

      // Terapkan filter cabang & periode
      let filtered = [...allReviews];
      if (branch !== 'all') {
        filtered = filtered.filter((r) => String(r.branch || '').trim() === branch);
      }

      if (period !== 'all') {
        const now = new Date();
        let cutoff: Date | null = null;
        if (period === '30days') cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        else if (period === '90days') cutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        else if (period === 'this_year') cutoff = new Date(now.getFullYear(), 0, 1);

        if (cutoff) {
          filtered = filtered.filter((r) => {
            const d = new Date(r.date);
            return !isNaN(d.getTime()) && d >= cutoff!;
          });
        }
      }

      setTotalReviews(filtered.length);

      if (filtered.length === 0) {
        setReportData(null);
        setLoading(false);
        return;
      }

      // 3. Coba panggil AI Backend FastAPI (/analyze-insights) untuk kesimpulan & implikasi berbasis Gemini
      let aiLoaded = false;
      try {
        const res = await fetch('http://localhost:8000/analyze-insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reviews: filtered.slice(0, 150).map((r) => ({
              text: r.text,
              rating: r.rating || 5,
              branch: r.branch || 'Pusat',
              date: r.date || new Date().toISOString(),
              sentiment: r.sentiment || 'positive',
            })),
          }),
        });

        if (res.ok) {
          const result = await res.json();
          const summary = result?.overall_summary || result?.data?.overall_summary;
          if (summary) {
            setReportData({
              detected_industry: result?.detected_industry || result?.data?.detected_industry || detectIndustryFromReviews(filtered),
              scope_title:
                branch !== 'all'
                  ? `Ulasan Pelanggan — ${branch}`
                  : 'Seluruh ulasan pelanggan & kanal media',
              total_sample: summary.total_sample || filtered.length,
              date_range: summary.date_range && summary.date_range !== 'Periode Pengambilan Sampel'
                ? summary.date_range
                : formatDateRange(filtered),
              sentiment: {
                positive_percentage: Number(summary.sentiment?.positive_percentage ?? 0),
                neutral_percentage: Number(summary.sentiment?.neutral_percentage ?? 0),
                negative_percentage: Number(summary.sentiment?.negative_percentage ?? 0),
              },
              macro_narratives: Array.isArray(summary.macro_narratives) ? summary.macro_narratives : [],
              conclusions: Array.isArray(summary.conclusions) ? summary.conclusions : [],
              implications: Array.isArray(summary.implications) ? summary.implications : [],
            });
            aiLoaded = true;
          }
        }
      } catch {
        // Fallback otomatis jika FastAPI belum aktif
      }

      if (!aiLoaded) {
        setReportData(buildDynamicFallbackReport(filtered, branch, branches));
      }
    } catch (err: any) {
      console.error('Error loading recommendations report:', err);
      setError('Gagal memuat ringkasan rekomendasi & implikasi.');
    } finally {
      setLoading(false);
    }
  }, [branch, period, supabase]);

  useEffect(() => {
    loadRecommendationReport();
  }, [loadRecommendationReport]);

  const activeReport = reportData;

  // Urutan slice disesuaikan agar orientasi visual Pie Chart sama persis seperti foto referensi
  const pieData = activeReport
    ? [
        {
          name: 'Sentimen Positif',
          value: activeReport.sentiment.positive_percentage,
          color: PIE_COLORS.positive,
        },
        {
          name: 'Sentimen Negatif',
          value: activeReport.sentiment.negative_percentage,
          color: PIE_COLORS.negative,
        },
        {
          name: 'Netral',
          value: activeReport.sentiment.neutral_percentage,
          color: PIE_COLORS.neutral,
        },
      ].filter((item) => item.value > 0)
    : [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 print:p-0 print:space-y-4">
      {/* Header Kontrol Halaman */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-blue-400 bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-800/60 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-blue-400" />
              <span>Kesimpulan & Implikasi Eksekutif</span>
            </span>
            {activeReport && (
              <>
                <span className="text-slate-700">•</span>
                <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>{activeReport.detected_industry}</span>
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Rekomendasi, Kesimpulan & Implikasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Ringkasan proporsi sentimen, kesimpulan utama, serta implikasi strategis bisnis dalam format laporan eksekutif.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!activeReport}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      {totalReviews > 0 && (
        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Filter Waktu
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="text-xs bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 font-semibold text-slate-200 focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Waktu</option>
                <option value="30days">30 Hari Terakhir</option>
                <option value="90days">90 Hari Terakhir</option>
                <option value="this_year">Tahun Berjalan</option>
              </select>
            </div>

            {availableBranches.length > 0 && (
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Filter Cabang / Unit
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="text-xs bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 font-semibold text-slate-200 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Semua Cabang ({availableBranches.length})</option>
                  {availableBranches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Sampel Terfilter:</span>
            <span className="px-2.5 py-0.5 bg-blue-950/60 border border-blue-800/60 text-blue-400 font-extrabold rounded-full">
              n = {totalReviews}
            </span>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-16 text-center shadow-xs">
          <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-slate-300 text-sm font-semibold">
            Menyusun ringkasan sentimen, kesimpulan, dan implikasi...
          </p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-rose-950/40 border border-rose-900/60 rounded-2xl p-5 text-rose-300 text-xs flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State jika belum unggah CSV */}
      {!loading && !error && !activeReport && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 sm:p-14 text-center shadow-sm max-w-xl mx-auto my-8 transition-colors">
          <div className="w-16 h-16 bg-blue-950/60 text-blue-400 border border-blue-800/60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <Target className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-2">
            Belum Ada Dataset Ulasan untuk Rekomendasi
          </h3>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed max-w-md mx-auto">
            Ringkasan sentimen, pie chart proporsi, Kesimpulan, dan Implikasi strategis akan otomatis disusun setelah Anda mengunggah file dataset ulasan (CSV).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl hover:bg-blue-500 font-bold text-xs transition shadow-md shadow-blue-600/25 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Unggah Dataset CSV Sekarang</span>
            </Link>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* KARTU LAPORAN EKSEKUTIF — TATA LETAK PERSIS SEPERTI FOTO REFERENSI    */}
      {/* ===================================================================== */}
      {!loading && !error && activeReport && (
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 lg:p-12 shadow-sm transition-colors print:shadow-none print:border-none print:p-2">
          {/* BARIS ATAS: Narasi Makro (Kiri) + Solid Pie Chart (Kanan) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Kolom Kiri: Poin Narasi dengan Garis Vertikal di Sisi Kiri */}
            <div className="lg:col-span-5 border-l-2 border-slate-700 pl-5 sm:pl-6 py-2">
              <ul className="space-y-4 text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                {activeReport.macro_narratives.map((text, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-slate-300 font-bold leading-relaxed select-none">•</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom Kanan: Judul Sampel + Pie Chart Solid dengan Leader Line */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="text-center mb-1">
                <p className="text-xs sm:text-sm italic text-slate-400">
                  Single Response, n={activeReport.total_sample}
                </p>
                <h2 className="text-sm sm:text-base font-bold text-white leading-snug max-w-xs mx-auto mt-0.5">
                  {activeReport.scope_title}
                </h2>
              </div>

              <div className="w-full h-[300px] sm:h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="52%"
                      innerRadius={0}
                      outerRadius="60%"
                      startAngle={72}
                      endAngle={432}
                      paddingAngle={0}
                      dataKey="value"
                      stroke="none"
                      labelLine={false}
                      label={renderCustomPieLabel}
                      isAnimationActive={false}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={`slice-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--chart-tooltip-bg)',
                        borderColor: 'var(--chart-tooltip-border)',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: 'var(--chart-tooltip-text)',
                      }}
                      itemStyle={{ color: 'var(--chart-tooltip-text)' }}
                      labelStyle={{ color: 'var(--chart-tooltip-text)', fontWeight: 700 }}
                      formatter={(value: any) => [`${formatIndonesianNumber(Number(value))}%`, 'Proporsi']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* BARIS BAWAH: Dua Kolom — Kesimpulan (Kiri) & Implikasi (Kanan) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 mt-10 pt-8 border-t border-slate-800/80">
            {/* Kolom Kiri: Kesimpulan */}
            <div className="flex flex-col">
              <div className="flex justify-center mb-6">
                <div className="w-full max-w-[260px] text-center py-2.5 px-6 rounded-xl border border-slate-700 bg-slate-950/60 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-semibold text-white tracking-wide">
                    Kesimpulan
                  </h3>
                </div>
              </div>

              <ul className="space-y-3 text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                {activeReport.conclusions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-slate-300 font-bold leading-relaxed select-none">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom Kanan: Implikasi */}
            <div className="flex flex-col">
              <div className="flex justify-center mb-6">
                <div className="w-full max-w-[260px] text-center py-2.5 px-6 rounded-xl border border-slate-700 bg-slate-950/60 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-semibold text-white tracking-wide">
                    Implikasi
                  </h3>
                </div>
              </div>

              <ul className="space-y-3 text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                {activeReport.implications.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-slate-300 font-bold leading-relaxed select-none">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
