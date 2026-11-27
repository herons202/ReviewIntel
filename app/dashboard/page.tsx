'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import {
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import {
  MessageSquare,
  Star,
  TrendingUp,
  TrendingDown,
  MinusCircle,
  BarChart3,
  Sparkles,
  UploadCloud,
  FolderOpen,
  PieChart as PieChartIcon,
  Building2,
  Calendar,
  Activity,
  ArrowUpRight,
  ShieldAlert,
  Zap,
  CheckCircle2,
  Quote,
  Flame,
  FileSpreadsheet,
} from 'lucide-react';

const COLORS = {
  positive: '#10b981', // emerald-500
  negative: '#f43f5e', // rose-500
  neutral: '#f59e0b',  // amber-500
};

export default function DashboardPage() {
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [recentReviews, setRecentReviews] = useState<any[]>([]);
  const supabase = createClient();

  useEffect(() => {
    const loadData = async () => {
      try {
        let reviews: any[] = [];
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const { data: dbReviews, error } = await supabase
              .from('reviews')
              .select('sentiment, date, branch, rating, text')
              .eq('user_id', session.user.id)
              .order('date', { ascending: false });
            if (!error && dbReviews && dbReviews.length > 0) {
              reviews = dbReviews;
            }
          }
        } catch (e) {
          console.warn('Supabase fetch bypassed, checking local store:', e);
        }

        // Cek dataset ulasan lokal yang diunggah pengguna
        if (reviews.length === 0 && typeof window !== 'undefined') {
          const localStored = localStorage.getItem('aksiva_local_reviews');
          if (localStored) {
            try {
              const parsed = JSON.parse(localStored);
              if (Array.isArray(parsed) && parsed.length > 0) {
                reviews = parsed;
              }
            } catch {}
          }
        }

        // Jika BELUM ADA file dataset yang diunggah, jangan tampilkan data dummy
        if (!reviews || reviews.length === 0) {
          setStats({
            positive: 0,
            negative: 0,
            neutral: 0,
            total: 0,
            avgRating: '0.0',
            positivePercentage: 0,
            negativePercentage: 0,
            neutralPercentage: 0,
            reputationScore: 0,
          });
          setRecentReviews([]);
          setTrend([]);
          setBranches([]);
          setLoadingAnalytics(false);
          return;
        }

        setRecentReviews(reviews.slice(0, 5));

        const total = reviews.length;
        const positive = reviews.filter((r) => r.sentiment === 'positive').length;
        const negative = reviews.filter((r) => r.sentiment === 'negative').length;
        const neutral = reviews.filter((r) => r.sentiment === 'neutral').length;

        const validRatings = reviews
          .map((r) => Number(r.rating))
          .filter((n) => !isNaN(n) && n >= 1 && n <= 5);
        const avgRating =
          validRatings.length > 0
            ? (validRatings.reduce((a, b) => a + b, 0) / validRatings.length).toFixed(1)
            : '5.0';

        // Hitung skor reputasi 0-100 berbasis rasio sentimen & rating
        const positivePercentage = total > 0 ? Math.round((positive / total) * 100) : 0;
        const negativePercentage = total > 0 ? Math.round((negative / total) * 100) : 0;
        const neutralPercentage = total > 0 ? Math.round((neutral / total) * 100) : 0;
        const reputationScore = Math.min(
          100,
          Math.max(0, Math.round(positivePercentage * 0.7 + (Number(avgRating) / 5) * 30 - negativePercentage * 0.2))
        );

        setStats({
          positive,
          negative,
          neutral,
          total,
          avgRating,
          positivePercentage,
          negativePercentage,
          neutralPercentage,
          reputationScore,
        });

        // Hitung tren waktu
        const trendMap = new Map();
        reviews.forEach((review: any) => {
          const date = new Date(review.date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' });
          if (!trendMap.has(date)) {
            trendMap.set(date, { date, positive: 0, negative: 0, neutral: 0 });
          }
          const t = trendMap.get(date);
          if (review.sentiment === 'positive') t.positive++;
          else if (review.sentiment === 'negative') t.negative++;
          else if (review.sentiment === 'neutral') t.neutral++;
        });
        setTrend(Array.from(trendMap.values()));

        // Hitung per cabang
        const branchMap = new Map();
        reviews.forEach((review: any) => {
          const branch = review.branch && review.branch.trim() ? review.branch.trim() : null;
          if (branch) {
            if (!branchMap.has(branch)) {
              branchMap.set(branch, { branch, positive: 0, negative: 0, neutral: 0, total: 0 });
            }
            const b = branchMap.get(branch);
            b.total++;
            if (review.sentiment === 'positive') b.positive++;
            else if (review.sentiment === 'negative') b.negative++;
            else if (review.sentiment === 'neutral') b.neutral++;
          }
        });
        setBranches(Array.from(branchMap.values()));
      } catch (err) {
        console.error('Error loading dashboard analytics:', err);
      } finally {
        setLoadingAnalytics(false);
      }
    };

    loadData();
  }, []);

  if (loadingAnalytics) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-semibold text-slate-400">Memuat Cockpit & Metrik Sentimen...</p>
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Volume Ulasan',
      value: stats?.total ? stats.total.toLocaleString() : '0',
      badge: 'Live Data',
      icon: MessageSquare,
      progress: 100,
      color: 'from-blue-600/10 to-transparent',
      borderColor: 'border-blue-500/20',
      iconColor: 'text-blue-500 bg-blue-500/10',
    },
    {
      label: 'Rata-Rata Rating',
      value: `${stats?.avgRating || '0.0'} / 5.0`,
      badge: 'Skor Pelanggan',
      icon: Star,
      progress: (Number(stats?.avgRating || 0) / 5) * 100,
      color: 'from-amber-500/10 to-transparent',
      borderColor: 'border-amber-500/20',
      iconColor: 'text-amber-400 bg-amber-400/10',
    },
    {
      label: 'Sentimen Positif',
      value: `${stats?.positivePercentage || 0}%`,
      badge: `${stats?.positive || 0} Ulasan`,
      icon: TrendingUp,
      progress: stats?.positivePercentage || 0,
      color: 'from-emerald-500/10 to-transparent',
      borderColor: 'border-emerald-500/20',
      iconColor: 'text-emerald-400 bg-emerald-400/10',
    },
    {
      label: 'Sentimen Negatif',
      value: `${stats?.negativePercentage || 0}%`,
      badge: `${stats?.negative || 0} Komplain`,
      icon: TrendingDown,
      progress: stats?.negativePercentage || 0,
      color: 'from-rose-500/10 to-transparent',
      borderColor: 'border-rose-500/20',
      iconColor: 'text-rose-400 bg-rose-400/10',
    },
  ];

  const sentimentData = [
    { name: 'Positif', value: stats?.positive || 0, color: COLORS.positive },
    { name: 'Netral', value: stats?.neutral || 0, color: COLORS.neutral },
    { name: 'Negatif', value: stats?.negative || 0, color: COLORS.negative },
  ].filter((item) => item.value > 0);

  const hasValidBranches = branches.length > 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Immersive HUD Cockpit Banner */}
      <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl transition-colors">
        {/* Ambient subtle glow backdrops */}
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                <span>Telemetry Online</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-semibold">
                <Zap className="w-3 h-3 text-amber-400" />
                <span>Google Gemini AI</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Executive Reputation Cockpit
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Pemantauan sentimen publik, deteksi anomali kepuasan cabang, dan sintesis opini pelanggan secara real-time.
            </p>
          </div>

          {/* Health Index Gauge & Quick Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
            {stats && stats.total > 0 && (
              <div className="flex items-center gap-3.5 px-4 py-3 bg-slate-800/90 border border-slate-700/80 rounded-2xl shadow-inner backdrop-blur-md">
                <div className="text-center">
                  <div className="text-2xl font-black text-white tracking-tight">
                    {stats?.reputationScore || 0}
                    <span className="text-xs text-blue-400 font-medium">/100</span>
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Reputation Index
                  </div>
                </div>
                <div className="h-8 w-px bg-slate-700"></div>
                <div className="text-right">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-extrabold text-xs">
                    {stats?.reputationScore >= 80 ? 'Grade A+' : stats?.reputationScore >= 60 ? 'Grade B' : 'Perlu Atensi'}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-0.5">Kondisi Stabil</p>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-sm shadow-blue-500/25 cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload CSV</span>
              </Link>
              <Link
                href="/dashboard/reviews"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Review Explorer</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* JIKA DATASET BELUM DI-UPLOAD: TAMPILKAN EMPTY STATE */}
      {(!stats || stats.total === 0) ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-14 text-center shadow-xl space-y-6 transition-colors">
          <div className="w-18 h-18 mx-auto rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-inner">
            <FileSpreadsheet className="w-9 h-9" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Belum Ada Dataset Ulasan yang Diunggah
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Dashboard analitik, grafik sentimen, dan skor reputasi akan otomatis ditampilkan setelah Anda mengunggah file dataset ulasan (CSV) bisnis Anda.
            </p>
          </div>

          <div>
            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-lg shadow-blue-600/25 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Unggah File CSV Sekarang</span>
            </Link>
          </div>

          {/* Panduan 3 Langkah Singkat */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto pt-6 text-left border-t border-slate-800/80">
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wider block mb-1">Langkah 1</span>
              <p className="text-xs font-bold text-white">Unggah File CSV</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Pilih file ulasan dari Google Maps, CRM, atau spreadsheet Excel.</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] font-extrabold text-indigo-400 uppercase tracking-wider block mb-1">Langkah 2</span>
              <p className="text-xs font-bold text-white">Auto-Tag Sentimen</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Sistem memetakan sentimen positif, netral, dan negatif secara instan.</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider block mb-1">Langkah 3</span>
              <p className="text-xs font-bold text-white">Hasil Analisis Muncul</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Grafik metrik, skor reputasi, dan wawasan langsung aktif di sini.</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 1. Core KPIs Header Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((kpi, index) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={index}
                  className={`relative overflow-hidden bg-slate-900 border ${kpi.borderColor} rounded-2xl p-5 shadow-sm transition hover:scale-[1.01]`}
                >
                  <div className={`absolute inset-0 bg-linear-to-b ${kpi.color} pointer-events-none`}></div>

                  <div className="relative z-10 flex items-start justify-between mb-3">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {kpi.label}
                    </span>
                    <div className={`p-2 rounded-xl ${kpi.iconColor}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="relative z-10 mb-3">
                    <div className="text-2xl font-black text-white tracking-tight">
                      {kpi.value}
                    </div>
                  </div>

                  {/* Micro Progress Bar */}
                  <div className="relative z-10 space-y-1.5">
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(5, kpi.progress))}%` }}
                      ></div>
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium flex items-center justify-between">
                      <span>Metrik Terkini</span>
                      <span className="font-semibold text-slate-300">{kpi.badge}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 2. Visual Visual Analytics: Pie & Trend Area Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pie Chart Rasio Sentimen */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-blue-400" />
                    <h2 className="text-sm font-extrabold text-white tracking-tight">
                      Proporsi Sentimen Pelanggan
                    </h2>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    {stats?.total} Ulasan
                  </span>
                </div>

                <div className="h-56 relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sentimentData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {sentimentData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="var(--chart-cell-stroke)" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--chart-tooltip-bg)',
                          borderColor: 'var(--chart-tooltip-border)',
                          borderRadius: '0.75rem',
                          fontSize: '11px',
                          color: 'var(--chart-tooltip-text)',
                        }}
                        itemStyle={{ color: 'var(--chart-tooltip-text)' }}
                        labelStyle={{ color: 'var(--chart-tooltip-text)', fontWeight: 700 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Central Statistic */}
                  <div className="absolute text-center pointer-events-none">
                    <span className="text-2xl font-black text-white block">
                      {stats?.positivePercentage || 0}%
                    </span>
                    <span className="text-[10px] font-bold uppercase text-emerald-400">
                      Kepuasan
                    </span>
                  </div>
                </div>
              </div>

              {/* Legend List */}
              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-800/80 text-center">
                <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400 block mb-0.5">Positif</span>
                  <span className="text-xs font-black text-emerald-400">{stats?.positive || 0}</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400 block mb-0.5">Netral</span>
                  <span className="text-xs font-black text-amber-400">{stats?.neutral || 0}</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400 block mb-0.5">Negatif</span>
                  <span className="text-xs font-black text-rose-400">{stats?.negative || 0}</span>
                </div>
              </div>
            </div>

            {/* Area Chart: Tren Waktu */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <div>
                      <h2 className="text-sm font-extrabold text-white tracking-tight">
                        Tren Sentimen Historis
                      </h2>
                      <p className="text-[11px] text-slate-400">Pergerakan ulasan harian</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Positif
                    </span>
                    <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span> Negatif
                    </span>
                  </div>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="posGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="negGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                      <XAxis dataKey="date" stroke="var(--chart-axis)" fontSize={10} tickLine={false} />
                      <YAxis stroke="var(--chart-axis)" fontSize={10} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--chart-tooltip-bg)',
                          borderColor: 'var(--chart-tooltip-border)',
                          borderRadius: '0.75rem',
                          fontSize: '11px',
                          color: 'var(--chart-tooltip-text)',
                        }}
                        itemStyle={{ color: 'var(--chart-tooltip-text)' }}
                        labelStyle={{ color: 'var(--chart-tooltip-text)', fontWeight: 700 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="positive"
                        name="Positif"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#posGradient)"
                      />
                      <Area
                        type="monotone"
                        dataKey="negative"
                        name="Negatif"
                        stroke="#f43f5e"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#negGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Total observasi sampel ulasan</span>
                <span className="font-semibold text-white">{trend.length} Titik Waktu</span>
              </div>
            </div>
          </div>

          {/* 3. Breakdown Cabang & Ulasan Terkini */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cabang Breakdown */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-white tracking-tight">
                    Komparasi Antar Cabang
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">
                  {branches.length} Cabang Terdeteksi
                </span>
              </div>

              {branches.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-950/40 rounded-xl border border-slate-800">
                  Tidak ada kolom cabang khusus dalam dataset ini.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {branches.map((b, idx) => {
                    const posRate = b.total > 0 ? Math.round((b.positive / b.total) * 100) : 0;
                    return (
                      <div
                        key={idx}
                        className="p-3.5 bg-slate-950/60 border border-slate-800/80 rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white truncate max-w-[200px]">
                            {b.branch}
                          </span>
                          <span className="font-bold text-emerald-400 text-[11px]">
                            {posRate}% Puas ({b.total} Ulasan)
                          </span>
                        </div>
                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                          <div style={{ width: `${(b.positive / b.total) * 100}%` }} className="bg-emerald-500"></div>
                          <div style={{ width: `${(b.neutral / b.total) * 100}%` }} className="bg-amber-500"></div>
                          <div style={{ width: `${(b.negative / b.total) * 100}%` }} className="bg-rose-500"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sampel Ulasan Terbaru */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Quote className="w-4 h-4 text-blue-400" />
                    <h2 className="text-sm font-extrabold text-white tracking-tight">
                      Ulasan Masuk Terbaru
                    </h2>
                  </div>
                  <Link
                    href="/dashboard/reviews"
                    className="text-xs font-bold text-blue-400 hover:text-blue-300 transition flex items-center gap-1"
                  >
                    <span>Lihat Semua</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="space-y-3">
                  {recentReviews.map((r, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950/50 border border-slate-800/70 rounded-xl text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-amber-400 font-bold">★ {r.rating || 5}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.sentiment === 'positive'
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                              : r.sentiment === 'negative'
                              ? 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                              : 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                          }`}
                        >
                          {r.sentiment === 'positive' ? 'Positif' : r.sentiment === 'negative' ? 'Negatif' : 'Netral'}
                        </span>
                      </div>
                      <p className="text-slate-300 line-clamp-2 leading-relaxed">
                        "{r.text}"
                      </p>
                      {r.branch && (
                        <div className="text-[10px] text-slate-500 font-medium pt-1">
                          Cabang: {r.branch}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
