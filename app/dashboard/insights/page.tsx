'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface SentimentDistribution {
  positive_percentage?: number;
  neutral_percentage?: number;
  negative_percentage?: number;
  positive?: number;
  neutral?: number;
  negative?: number;
}

interface ChannelData {
  platform: string;
  platform_id?: string;
  sample_count: number;
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
  };
  narratives: {
    positive: string[];
    neutral: string[];
    negative: string[];
  };
}

interface OverallSummary {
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

interface InsightResponseData {
  detected_industry: string;
  overall_summary: OverallSummary;
  channels: ChannelData[];
}

// Data Demo Antam Multi-Channel Persis Sesuai Foto Referensi Eksekutif
const ANTAM_DEMO_DATA: InsightResponseData = {
  detected_industry: "Antam / Retail Produk Logam Mulia",
  overall_summary: {
    total_sample: 297,
    date_range: "9 Desember 2024 – 19 Januari 2025",
    sentiment: {
      positive_percentage: 38.05,
      neutral_percentage: 57.24,
      negative_percentage: 4.71,
    },
    macro_narratives: [
      "Jika dilakukan pengambilan sample percakapan/narasi di berbagai media sosial dan website (portal berita), terdapat indikasi bahwa sentimen negatif terkait LM Antam pada kisaran <5%, sentimen netral sekitar 57,24%, dan sentimen positif sekitar 38,05%.",
      "Perhitungan tersebut didasarkan pengambilan sampel pada rentang 9 Desember 2024 – 19 Januari 2025, pada media sosial Facebook, Instagram, Tiktok, Twitter, Youtube, dan berbagai website (portal berita).",
    ],
    conclusions: [
      "Secara umum, sentimen positif terhadap LM Antam terkait dengan edukasi melakukan cek keaslian emas, informasi seputar investasi, dan membicarakan LM Antam sebagai instrument investasi.",
      "Di sisi lain, sentimen negatif terhadap LM Antam disebabkan kasus KKN oknum PT Antam, yang mana pada dasarnya tidak terkait langsung dengan produk LM Antam.",
      "Pemberitaan yang cenderung netral biasanya berupa berita terkait perkembangan harga emas dan edukasi tentang emas.",
    ],
    implications: [
      "Cenderung lebih banyaknya sentimen positif dibandingkan sentimen negatif, merepresentasikan kepercayaan publik yang baik terhadap kredibilitas LM Antam.",
      "Percakapan di media sosial tentang harga emas Antam sangat mudah didapatkan (bahkan di berbagai media non official LM Antam), memberikan kesan bahwa LM Antam lebih unggul dibanding kompetitor dan sebagai produk emas batangan yang banyak digunakan masyarakat.",
    ],
  },
  channels: [
    {
      platform: "Media Sosial - Facebook",
      platform_id: "facebook",
      sample_count: 50,
      sentiment: { positive: 54.0, neutral: 40.0, negative: 6.0 },
      narratives: {
        positive: [
          "Cara membedakan emas Antam asli dan palsu untuk menghindari kerugian.",
          "Edukasi masyarakat lebih waspada terhadap kasus penipuan emas.",
          "Menabung emas lebih stabil dibandingkan menyimpan uang tunai.",
          "Mengajak lebih banyak orang untuk mulai berinvestasi emas Antam.",
          "Kasus Budi Said, contoh konsekuensi hukum manipulasi jual beli emas.",
        ],
        neutral: [
          "Update harga emas harian dan prediksi harga Antam.",
          "Pemantauan kenaikan harga emas dari sumber resmi.",
          "Perbandingan antara investasi emas dan tanah.",
          "Evaluasi akhir tahun 2024 dan proyeksi investasi emas di 2025.",
          "Ide penggunaan emas sebagai hadiah, seperti wedding gift.",
        ],
        negative: [
          "Maraknya peredaran emas palsu yang menyerupai emas Antam.",
          "Rekayasa dokumen transaksi oleh Budi Said dan oknum Antam.",
          "Mantan pegawai Antam tersangka kasus penyalahgunaan stempel.",
          "Kekhawatiran atas kemurnian emas Antam akibat skandal hukum.",
        ],
      },
    },
    {
      platform: "Media Sosial - Youtube",
      platform_id: "youtube",
      sample_count: 31,
      sentiment: { positive: 29.03, neutral: 67.74, negative: 3.23 },
      narratives: {
        positive: [
          "Edukasi investasi emas LM Antam memiliki potensi menguntungkan.",
          "Edukasi mendapatkan LM Antam pada saat sold out.",
          "Pembentukan Bullion Bank, membantu peningkatan penjualan emas LM Antam.",
          "Edukasi perbedaan cetakan lama dan baru pada emas LM Antam.",
          "Tips investasi pada emas LM Antam agar menguntungkan.",
        ],
        neutral: [
          "Informasi harian harga emas LM Antam.",
          "Harga emas LM Antam cenderung naik menjelang Natal dan Tahun Baru.",
        ],
        negative: [
          "Kasus Budi Said dapat merusak reputasi LM Antam.",
        ],
      },
    },
    {
      platform: "Sentimen Publik pada Media Website (Portal Berita)",
      platform_id: "website",
      sample_count: 51,
      sentiment: { positive: 25.49, neutral: 70.59, negative: 3.92 },
      narratives: {
        positive: [
          "Pengenalan dan keunggulan Emas LM Antam.",
          "Investasi LM Antam selama 10 tahun memberikan keuntungan bagi Investor.",
          "Edukasi bagi masyarakat untuk memastikan keaslian emas LM Antam.",
          "Vonis Budi Said menegaskan Antam tak terlibat dalam kasus tersebut.",
          "Proyeksi emas LM Antam di tahun 2025 akan meningkat.",
        ],
        neutral: [
          "Harga emas LM Antam tetap stabil meskipun ada penurunan sementara.",
          "Informasi kenaikan harga emas LM Antam.",
          "Antam mempelopori transaksi COD untuk pembelian emas.",
          "Informasi harga harian emas LM Antam, UBS dan Galery 24 di Pegadaian.",
        ],
        negative: [
          "Kasus Budi Said dapat merusak reputasi emas LM Antam.",
        ],
      },
    },
    {
      platform: "Media Sosial - Instagram",
      platform_id: "instagram",
      sample_count: 51,
      sentiment: { positive: 50.98, neutral: 43.14, negative: 5.88 },
      narratives: {
        positive: [
          "Emas Antam adalah pilihan investasi yang menguntungkan, aman, dan likuid.",
          "Emas Antam sebagai hadiah yang tepat untuk berbagai momen penting.",
          "Edukasi mengenai pentingnya investasi emas, terutama dengan emas Antam.",
          "Screen guard yang terkelupas tidak mempengaruhi nilai emas Antam.",
          "BRANKAS LM Antam menjadi cara investasi emas yang lebih praktis.",
        ],
        neutral: [
          "Kenaikan harga emas LM Antam dan prediksi harga emas di masa depan.",
          "Edukasi cara menyimpan dan menghindari penipuan emas LM Antam.",
          "Informasi peluncuran edisi spesial emas Antam, seperti untuk Imlek dan natal.",
          "Edukasi perbedaan antara emas Antam klasik (Retro) dan Certicard.",
          "Menginformasikan varian emas Antam yang habis akibat tingginya permintaan.",
        ],
        negative: [
          "Manipulasi dalam transaksi pembelian emas LM Antam.",
          "Korupsi dan pencucian uang terkait pembelian emas LM Antam.",
          "Penipuan yang dilakukan pegawai PT Antam dan broker terhadap konsumen.",
        ],
      },
    },
    {
      platform: "Media Sosial - Twitter / X",
      platform_id: "twitter",
      sample_count: 63,
      sentiment: { positive: 28.57, neutral: 68.25, negative: 3.17 },
      narratives: {
        positive: [
          "Sebuah masukan kepada Antam, berharap Antam lebih baik lagi.",
          "Emas Antam selalu menjadi pilihan pertama dalam investasi emas.",
          "Ajakan untuk melakukan investasi di emas Antam.",
          "Emas Batangan Antam cocok untuk dijadikan sebagai gift/souvenir.",
          "Himbauan untuk berhati-hati karena di pasar beredar emas Antam palsu.",
        ],
        neutral: [
          "Info harga emas Antam secara umum.",
          "Kenaikan dan penurunan harga emas Antam di pasar.",
        ],
        negative: [
          "Emas Antam dipersepsikan memiliki harga yang mahal.",
          "Adanya tindak korupsi di tubuh PT Antam, memunculkan persepsi negatif.",
        ],
      },
    },
    {
      platform: "Media Sosial - Tiktok",
      platform_id: "tiktok",
      sample_count: 51,
      sentiment: { positive: 39.22, neutral: 54.90, negative: 5.88 },
      narratives: {
        positive: [
          "Mendorong masyarakat untuk mulai investasi emas.",
          "Menawarkan emas sebagai pilihan investasi menguntungkan.",
          "Cara membedakan emas asli dan menghindari penipuan.",
          "Keunggulan emas Antam dibandingkan merek lain.",
          "Edukasi tentang keamanan dalam membeli emas Antam.",
        ],
        neutral: [
          "Informasi harga dan kenaikan/penurunan emas Antam.",
          "Grafik dan perbandingan harga emas dari tahun ke tahun.",
          "Perbedaan berat logam mulia Antam dan UBS.",
          "Memberikan informasi laporan stok dan aktivitas pembelian emas.",
          "Menampilkan ulasan produk emas dan preferensi merek.",
        ],
        negative: [
          "Perpindahan preferensi investasi dari Antam ke Galeri 24 / UBS.",
          "Beberapa staf Antam mengaku bersalah atas penipuan dan telah dipenjara.",
          "Budi Said terbukti menyuap mantan GM PT Antam.",
        ],
      },
    },
  ],
};

const CHART_COLORS = {
  positive: '#5b9279', // Teal/Green lembut sesuai foto
  neutral: '#eab308',  // Kuning keemasan hangat
  negative: '#f43f5e', // Coral/Merah lembut
};

export default function InsightsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('all');
  const [branch, setBranch] = useState('all');
  const [availableBranches, setAvailableBranches] = useState<string[]>([]);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [insightsData, setInsightsData] = useState<InsightResponseData | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const supabase = createClient();

  const fetchInsights = async () => {
    if (isDemoMode) {
      setInsightsData(ANTAM_DEMO_DATA);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setError('Sesi berakhir, silakan login kembali.');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: session.user.id,
          branch,
          period,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Gagal memuat insight');
      }

      setTotalReviews(result.totalReviews || 0);
      setAvailableBranches(result.availableBranches || []);

      if (result.data) {
        setInsightsData(result.data);
      } else {
        setInsightsData(null);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Terjadi kesalahan saat memuat insight.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, [period, branch, isDemoMode]);

  // Siapkan data untuk Pie Chart Makro
  const activeData = isDemoMode ? ANTAM_DEMO_DATA : insightsData;
  const pieData = activeData?.overall_summary
    ? [
        {
          name: 'Sentimen Positif',
          value: activeData.overall_summary.sentiment.positive_percentage,
          color: CHART_COLORS.positive,
        },
        {
          name: 'Netral',
          value: activeData.overall_summary.sentiment.neutral_percentage,
          color: CHART_COLORS.neutral,
        },
        {
          name: 'Sentimen Negatif',
          value: activeData.overall_summary.sentiment.negative_percentage,
          color: CHART_COLORS.negative,
        },
      ]
    : [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16 print:p-0 print:space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5 print:border-none print:pb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              Executive Intelligence
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500 font-semibold">
              {activeData?.detected_industry || 'Multi-Industry'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight mt-1">
            Analisa Narasi Sentimen Publik & Wawasan Brand
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Sintesis opini publik lintas platform, narasi per media, kesimpulan makro, dan implikasi reputasi bisnis.
          </p>
        </div>

        {/* Action Controls & Demo Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          {/* Demo Toggle Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
            <button
              onClick={() => setIsDemoMode(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                !isDemoMode
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              📊 Data Ulasan Saya
            </button>
            <button
              onClick={() => setIsDemoMode(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                isDemoMode
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Lihat demo format studi kasus Antam n=297 seperti di foto presentasi"
            >
              <span>✨</span>
              <span>Demo Antam (n=297)</span>
            </button>
          </div>

          {/* Export / Print Button */}
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span>🖨️</span>
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar (Hanya jika mode Data Saya) */}
      {!isDemoMode && (
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">
                Filter Waktu
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="text-xs bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 font-semibold text-gray-700 focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Waktu</option>
                <option value="30days">30 Hari Terakhir</option>
                <option value="90days">90 Hari Terakhir</option>
                <option value="this_year">Tahun Berjalan</option>
              </select>
            </div>

            {availableBranches.length > 0 && (
              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">
                  Filter Cabang / Unit
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="text-xs bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 font-semibold text-gray-700 focus:ring-2 focus:ring-blue-500"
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

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Total Sampel:</span>
            <span className="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 font-extrabold text-xs rounded-full">
              {totalReviews} ulasan
            </span>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="bg-white border border-gray-200 rounded-2xl p-16 text-center shadow-xs">
          <div className="animate-spin rounded-full h-12 w-12 border-3 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <h3 className="text-base font-bold text-gray-900 mb-1">
            Sedang Menganalisis Narasi Opini Publik...
          </h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            AI Aksiva sedang mengekstraksi narasi percakapan per platform, mensintesis sentimen makro, serta merumuskan kesimpulan dan implikasi bisnis.
          </p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 text-xs shadow-xs">
          <div className="font-bold mb-1 flex items-center gap-1.5 text-sm">
            <span>⚠️</span> Gagal Memuat Analisis
          </div>
          <p>{error}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !activeData && (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-2xs">
          <div className="text-4xl mb-3">💡</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">
            Belum Ada Data untuk Dianalisis
          </h3>
          <p className="text-xs text-gray-500 mb-5 max-w-md mx-auto">
            Unggah file CSV ulasan terlebih dahulu atau aktifkan tombol Demo Antam di atas untuk melihat contoh visualisasi eksekutif.
          </p>
          <Link
            href="/dashboard/upload"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <span>📁</span>
            <span>Upload Ulasan Sekarang</span>
          </Link>
        </div>
      )}

      {/* Main Content Sections (Ketika Data Tersedia) */}
      {!loading && !error && activeData && (
        <div className="space-y-8">
          {/* ========================================================================= */}
          {/* BAGIAN 1: RINGKASAN EKSEKUTIF GLOBAL (PERSIS FOTO 2)                     */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-xs space-y-6">
            {/* Header Ringkasan Global */}
            <div>
              <p className="text-xs text-gray-400 italic">
                Single Response, n={activeData.overall_summary.total_sample}
              </p>
              <h2 className="text-lg md:text-xl font-bold text-gray-900 mt-0.5">
                Seluruh media sosial dan website (portal berita)
              </h2>
            </div>

            {/* Grid Chart & Poin Narasi Makro */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-gray-100 pb-8">
              {/* Kolom Kiri: Poin Narasi Makro */}
              <div className="lg:col-span-7 space-y-3">
                <ul className="space-y-3 text-xs md:text-sm text-gray-700 leading-relaxed list-disc pl-5">
                  {activeData.overall_summary.macro_narratives.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Kolom Kanan: Pie Chart Sentimen Total */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <div className="w-full h-56 relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}%`}
                        labelLine={true}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => `${value}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Legend Chart */}
                <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold mt-2">
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <span className="w-3 h-3 rounded-full bg-[#5b9279]"></span>
                    <span>Positif: {activeData.overall_summary.sentiment.positive_percentage}%</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <span className="w-3 h-3 rounded-full bg-[#eab308]"></span>
                    <span>Netral: {activeData.overall_summary.sentiment.neutral_percentage}%</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <span className="w-3 h-3 rounded-full bg-[#f43f5e]"></span>
                    <span>Negatif: {activeData.overall_summary.sentiment.negative_percentage}%</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Dua Kotak Eksekutif: Kesimpulan & Implikasi (Persis Foto 2 Bawah) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Kotak 1: Kesimpulan */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-5 shadow-2xs">
                <div className="text-center font-bold text-slate-800 text-sm border-b border-slate-200 pb-2 mb-3">
                  Kesimpulan
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                  {activeData.overall_summary.conclusions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Kotak 2: Implikasi */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-5 shadow-2xs">
                <div className="text-center font-bold text-slate-800 text-sm border-b border-slate-200 pb-2 mb-3">
                  Implikasi
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                  {activeData.overall_summary.implications.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* BAGIAN 2: MULTI-CHANNEL NARRATIVE MATRIX (PERSIS FOTO 1, 3, & 4)          */}
          {/* ========================================================================= */}
          <div className="space-y-8">
            <div className="border-b border-gray-200 pb-2">
              <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
                Rincian Narasi Percakapan per Platform Media
              </h2>
              <p className="text-xs text-gray-500">
                Peta perbincangan publik yang dipecah ke dalam narasi positif, netral, dan negatif di setiap kanal.
              </p>
            </div>

            {/* Loop Setiap Channel Dinamis */}
            {activeData.channels.map((chan, chanIdx) => (
              <div
                key={chanIdx}
                className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-xs space-y-6 page-break-inside-avoid"
              >
                {/* Header Channel */}
                <div>
                  <p className="text-xs text-gray-400 italic">
                    Single Response, n={chan.sample_count}
                  </p>
                  <h3 className="text-base md:text-lg font-bold text-gray-900 mt-0.5">
                    {chan.platform}
                  </h3>
                </div>

                {/* Grid: Bar Chart Sentimen di Kiri + Matriks Tabel di Kanan */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Kolom Kiri: Bar Chart Horizontal Sentimen */}
                  <div className="lg:col-span-4 bg-slate-50/60 p-5 rounded-xl border border-slate-200 space-y-4">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Distribusi Sentimen
                    </h4>

                    {/* Sentimen Positif Bar */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1 text-slate-700">
                        <span>Sentimen Positif</span>
                        <span className="text-[#3b715a] font-bold">
                          {chan.sentiment.positive.toFixed(2)}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-6 rounded-md overflow-hidden">
                        <div
                          className="h-full bg-[#5b9279] transition-all duration-500"
                          style={{ width: `${chan.sentiment.positive}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Netral Bar */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1 text-slate-700">
                        <span>Netral</span>
                        <span className="text-amber-700 font-bold">
                          {chan.sentiment.neutral.toFixed(2)}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-6 rounded-md overflow-hidden">
                        <div
                          className="h-full bg-[#eab308] transition-all duration-500"
                          style={{ width: `${chan.sentiment.neutral}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Sentimen Negatif Bar */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1 text-slate-700">
                        <span>Sentimen Negatif</span>
                        <span className="text-rose-700 font-bold">
                          {chan.sentiment.negative.toFixed(2)}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-6 rounded-md overflow-hidden">
                        <div
                          className="h-full bg-[#f43f5e] transition-all duration-500"
                          style={{ width: `${chan.sentiment.negative}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Kolom Kanan: Matriks Narasi 3 Kolom (Positif, Netral, Negatif) */}
                  <div className="lg:col-span-8 overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-200 text-xs rounded-xl overflow-hidden shadow-2xs">
                      <thead>
                        <tr>
                          {/* Header Positif (Teal lembut) */}
                          <th className="bg-[#5b9279] text-white p-3 text-center font-bold border border-gray-300 w-1/3">
                            Positif
                          </th>
                          {/* Header Netral (Kuning lembut) */}
                          <th className="bg-[#eab308] text-white p-3 text-center font-bold border border-gray-300 w-1/3">
                            Netral
                          </th>
                          {/* Header Negatif (Coral/Merah lembut) */}
                          <th className="bg-[#f43f5e] text-white p-3 text-center font-bold border border-gray-300 w-1/3">
                            Negatif
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 bg-white">
                        {/* Menampilkan baris matriks */}
                        {Array.from({
                          length: Math.max(
                            chan.narratives.positive.length,
                            chan.narratives.neutral.length,
                            chan.narratives.negative.length
                          ),
                        }).map((_, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-slate-50/50">
                            {/* Poin Positif */}
                            <td className="p-3 border border-gray-200 text-gray-800 align-top leading-relaxed">
                              {chan.narratives.positive[rowIdx] || ''}
                            </td>
                            {/* Poin Netral */}
                            <td className="p-3 border border-gray-200 text-gray-800 align-top leading-relaxed">
                              {chan.narratives.neutral[rowIdx] || ''}
                            </td>
                            {/* Poin Negatif */}
                            <td className="p-3 border border-gray-200 text-gray-800 align-top leading-relaxed">
                              {chan.narratives.negative[rowIdx] || ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
