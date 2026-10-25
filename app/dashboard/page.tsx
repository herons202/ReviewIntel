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
} from 'lucide-react';

const DEFAULT_SAMPLE_REVIEWS = [
  { sentiment: 'positive', date: '2026-10-20', branch: 'Cabang Jakarta Pusat', rating: 5, text: 'Pelayanan sangat ramah dan proses check-in sangat cepat.' },
  { sentiment: 'positive', date: '2026-10-21', branch: 'Cabang Jakarta Pusat', rating: 5, text: 'Kamar bersih, AC dingin, sarapan enak sekali.' },
  { sentiment: 'positive', date: '2026-10-22', branch: 'Cabang Surabaya', rating: 4, text: 'Tempat nyaman, parkiran luas dan aman.' },
  { sentiment: 'neutral', date: '2026-10-23', branch: 'Cabang Surabaya', rating: 3, text: 'Pelayanan standar, antrean agak ramai saat akhir pekan.' },
  { sentiment: 'negative', date: '2026-10-24', branch: 'Cabang Bandung', rating: 2, text: 'Menunggu pelayanan terlalu lama dan ruang tunggu agak panas.' },
  { sentiment: 'negative', date: '2026-10-25', branch: 'Cabang Bandung', rating: 1, text: 'Kecewa dengan respon staf kasir yang kurang ramah.' },
  { sentiment: 'positive', date: '2026-10-25', branch: 'Cabang Jakarta Pusat', rating: 5, text: 'Sangat puas dengan fasilitas dan profesionalisme tim.' },
];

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

        // Fallback to local storage or demo samples
        if (reviews.length === 0 && typeof window !== 'undefined') {
          const localStored = localStorage.getItem('aksiva_local_reviews');
          if (localStored) {
            try {
              reviews = JSON.parse(localStored);
            } catch {}
          } else {
            reviews = DEFAULT_SAMPLE_REVIEWS;
          }
        }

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
      } catch (error) {
        console.error('Error loading analytics:', error);
      } finally {
        setLoadingAnalytics(false);
      }
    };

    loadData();
  }, []);

  if (loadingAnalytics) {
    return (
      <div className="flex items-center justify-center min-h-[65vh]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-slate-400 text-xs font-semibold tracking-wide uppercase">
            Sinkronisasi Intelijen Cockpit...
          </p>
        </div>
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Volume Ulasan',
      value: stats?.total.toLocaleString() || '0',
      badge: 'Live Data',
      icon: MessageSquare,
      progress: 100,
      color: 'from-blue-600/10 to-transparent',
      borderColor: 'border-blue-500/20',
      iconColor: 'text-blue-500 bg-blue-500/10',
    },
    {
      label: 'Rata-Rata Rating',
      value: `${stats?.avgRating || '5.0'} / 5.0`,
      badge: 'Skor Pelanggan',
      icon: Star,
      progress: (Number(stats?.avgRating || 5) / 5) * 100,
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
      <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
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
                <span>Google Gemini 3.1</span>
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
            {/* Reputation Score Card */}
            <div className="flex items-center gap-3.5 px-4 py-3 bg-slate-800/90 border border-slate-700/80 rounded-2xl shadow-inner backdrop-blur-md">
              <div className="text-center">
                <div className="text-2xl font-black text-white tracking-tight">
                  {stats?.reputationScore || 85}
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

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/analysis"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-sm shadow-blue-500/25 cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Analisis Aspek</span>
              </Link>
              <Link
                href="/dashboard/insights"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Insight Narasi</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Grid: KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className={`relative overflow-hidden bg-slate-900 rounded-2xl border border-slate-800 p-5 shadow-sm hover:border-slate-700 transition-all duration-200 group`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl ${kpi.iconColor} flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4 stroke-[2]" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {kpi.badge}
                </span>
              </div>

              <div>
                <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                  {kpi.label}
                </p>
                <h3 className="text-2xl font-black tracking-tight text-white mt-0.5">
                  {kpi.value}
                </h3>
              </div>

              {/* Progress mini-bar */}
              <div className="mt-4 w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, kpi.progress))}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sentiment Distribution Doughnut (5 Columns) */}
        <div className="lg:col-span-5 bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
                  <PieChartIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Distribusi Sentimen</h3>
                  <p className="text-xs text-slate-400">Rasio kepuasan pelanggan</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 bg-slate-800 text-slate-300 rounded-lg border border-slate-700">
                {stats?.total} Data
              </span>
            </div>

            {sentimentData.length > 0 ? (
              <div className="relative">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={sentimentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {sentimentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>

                {/* Center metric */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-white">
                    {stats?.positivePercentage}%
                  </span>
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                    Positif
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                Belum ada data ulasan
              </div>
            )}
          </div>

          {/* Metric breakdown badges */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-800 text-center">
            <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-800/40">
              <div className="text-xs font-bold text-emerald-400">{stats?.positive}</div>
              <div className="text-[10px] text-emerald-300 font-medium">Positif</div>
            </div>
            <div className="p-2 rounded-xl bg-amber-950/40 border border-amber-800/40">
              <div className="text-xs font-bold text-amber-400">{stats?.neutral}</div>
              <div className="text-[10px] text-amber-300 font-medium">Netral</div>
            </div>
            <div className="p-2 rounded-xl bg-rose-950/40 border border-rose-800/40">
              <div className="text-xs font-bold text-rose-400">{stats?.negative}</div>
              <div className="text-[10px] text-rose-300 font-medium">Negatif</div>
            </div>
          </div>
        </div>

        {/* Dynamic Trend Area Chart (7 Columns) */}
        <div className="lg:col-span-7 bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Dinamika Sentimen Kronologis</h3>
                  <p className="text-xs text-slate-400">Tren kepuasan harian & mingguan</p>
                </div>
              </div>
            </div>

            {trend.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPositive" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.positive} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={COLORS.positive} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorNegative" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.negative} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={COLORS.negative} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderRadius: '12px',
                      border: '1px solid #334155',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="positive"
                    name="Positif"
                    stroke={COLORS.positive}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorPositive)"
                  />
                  <Area
                    type="monotone"
                    dataKey="negative"
                    name="Negatif"
                    stroke={COLORS.negative}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorNegative)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                Data tren riwayat belum tersedia
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-400" />
              <span>Realtime Feedback Sampling</span>
            </span>
            <Link
              href="/dashboard/reviews"
              className="text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center gap-1"
            >
              <span>Telusuri Semua Ulasan</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Row 3: Outlet Performance & Latest Voice of Customer Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Multi-Branch Comparison (7 Columns) */}
        {hasValidBranches && (
          <div className="lg:col-span-7 bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Performa Lintas Cabang</h3>
                  <p className="text-xs text-slate-400">
                    Komparasi kepuasan {branches.length} cabang lokasi operasional
                  </p>
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={branches}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="branch" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                <Legend />
                <Bar dataKey="positive" stackId="a" fill={COLORS.positive} name="Positif" />
                <Bar dataKey="neutral" stackId="a" fill={COLORS.neutral} name="Netral" />
                <Bar dataKey="negative" stackId="a" fill={COLORS.negative} name="Negatif" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Live Voice of Customer Stream (5 Columns if branches exist, or 12) */}
        <div className={`${hasValidBranches ? 'lg:col-span-5' : 'lg:col-span-12'} bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
                  <Quote className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Voice of Customer Terkini</h3>
                  <p className="text-xs text-slate-400">Cuplikan umpan balik langsung pelanggan</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {recentReviews.map((rev, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800/80 hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold text-slate-400">
                      {rev.branch || 'Cabang Utama'}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-md ${
                        rev.sentiment === 'positive'
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                          : rev.sentiment === 'negative'
                          ? 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                          : 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                      }`}
                    >
                      {rev.sentiment === 'positive' ? 'Pujian' : rev.sentiment === 'negative' ? 'Komplain' : 'Netral'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                    "{rev.text}"
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 mt-4">
            <Link
              href="/dashboard/reviews"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition border border-slate-700/60"
            >
              <span>Buka Seluruh Review Explorer</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
