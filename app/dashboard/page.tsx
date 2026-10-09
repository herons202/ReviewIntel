'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

const COLORS = {
  positive: '#10b981',
  negative: '#ef4444',
  neutral: '#f59e0b',
};

export default function DashboardPage() {
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const supabase = createClient();

  useEffect(() => {
    const loadData = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          setLoadingAnalytics(false);
          return;
        }

        // Query reviews directly with RLS
        const { data: reviews, error } = await supabase
          .from('reviews')
          .select('sentiment, date, branch, rating')
          .eq('user_id', session.user.id);

        if (error) {
          console.error('Fetch error:', error);
          setLoadingAnalytics(false);
          return;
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
          });
          setLoadingAnalytics(false);
          return;
        }

        const total = reviews.length;
        const positive = reviews.filter((r) => r.sentiment === 'positive').length;
        const negative = reviews.filter((r) => r.sentiment === 'negative').length;
        const neutral = reviews.filter((r) => r.sentiment === 'neutral').length;

        // Hitung rata-rata rating
        const validRatings = reviews
          .map((r) => Number(r.rating))
          .filter((n) => !isNaN(n) && n >= 1 && n <= 5);
        const avgRating =
          validRatings.length > 0
            ? (validRatings.reduce((a, b) => a + b, 0) / validRatings.length).toFixed(1)
            : '5.0';

        setStats({
          positive,
          negative,
          neutral,
          total,
          avgRating,
          positivePercentage: total > 0 ? Math.round((positive / total) * 100) : 0,
          negativePercentage: total > 0 ? Math.round((negative / total) * 100) : 0,
          neutralPercentage: total > 0 ? Math.round((neutral / total) * 100) : 0,
        });

        // Hitung tren waktu
        const trendMap = new Map();
        reviews.forEach((review: any) => {
          const date = new Date(review.date).toLocaleDateString('id-ID');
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-blue-600 border-t-transparent mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm font-medium">Memuat ringkasan dashboard...</p>
        </div>
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Total Ulasan',
      value: stats?.total.toLocaleString() || '0',
      badge: 'Data Aktif',
      color: 'bg-blue-50/70 border-blue-200 text-blue-900',
      badgeColor: 'bg-blue-100 text-blue-800',
    },
    {
      label: 'Rata-Rata Rating',
      value: `${stats?.avgRating || '5.0'} / 5.0`,
      badge: 'Skor Kepuasan',
      color: 'bg-amber-50/70 border-amber-200 text-amber-950',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Sentimen Positif',
      value: `${stats?.positivePercentage || 0}%`,
      badge: `${stats?.positive || 0} Ulasan`,
      color: 'bg-emerald-50/70 border-emerald-200 text-emerald-950',
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      label: 'Sentimen Negatif',
      value: `${stats?.negativePercentage || 0}%`,
      badge: `${stats?.negative || 0} Komplain`,
      color: 'bg-rose-50/70 border-rose-200 text-rose-950',
      badgeColor: 'bg-rose-100 text-rose-800',
    },
    {
      label: 'Sentimen Netral',
      value: `${stats?.neutralPercentage || 0}%`,
      badge: `${stats?.neutral || 0} Ulasan`,
      color: 'bg-slate-50 border-slate-200 text-slate-800',
      badgeColor: 'bg-slate-200 text-slate-700',
    },
  ];

  const sentimentData = [
    { name: 'Positif', value: stats?.positive || 0, color: COLORS.positive },
    { name: 'Netral', value: stats?.neutral || 0, color: COLORS.neutral },
    { name: 'Negatif', value: stats?.negative || 0, color: COLORS.negative },
  ].filter((item) => item.value > 0);

  // Periksa apakah cabang valid untuk ditampilkan
  const hasValidBranches = branches.length > 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-linear-to-r from-blue-900 to-indigo-900 text-white p-6 rounded-2xl shadow-sm">
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-blue-200">
            Aksiva AI Cockpit
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">
            Executive Review Dashboard
          </h1>
          <p className="text-xs text-blue-100 mt-1">
            Ringkasan kesehatan sentimen, tren waktu, dan distribusi ulasan pelanggan secara real-time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/analysis"
            className="px-4 py-2 bg-white text-blue-900 hover:bg-blue-50 rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5"
          >
            <span>🔍</span>
            <span>Buka Analysis Aspek</span>
          </Link>
          <Link
            href="/dashboard/insights"
            className="px-4 py-2 bg-indigo-500/30 hover:bg-indigo-500/50 text-white border border-indigo-300/40 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <span>💡</span>
            <span>Buka Insight Narasi</span>
          </Link>
          <Link
            href="/dashboard/upload"
            className="px-3.5 py-2 bg-blue-800/80 hover:bg-blue-800 text-blue-100 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
          >
            <span>📁</span>
            <span>Upload Data Baru</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {kpiCards.map((metric, idx) => (
            <div
              key={idx}
              className={`${metric.color} p-4 rounded-xl border shadow-2xs flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <p className="text-xs font-medium opacity-80">{metric.label}</p>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${metric.badgeColor}`}
                >
                  {metric.badge}
                </span>
              </div>
              <h3 className="text-2xl font-extrabold tracking-tight">{metric.value}</h3>
            </div>
          ))}
        </div>
      </div>

      {/* Empty State Banner if no reviews */}
      {stats?.total === 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
          <div className="text-4xl mb-3">📂</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">
            Belum Ada Dataset Ulasan yang Diunggah
          </h3>
          <p className="text-xs text-gray-500 mb-4 max-w-md mx-auto">
            Unggah file ulasan (CSV) Anda dari Google Maps, bengkel, BPJS, atau media sosial. Aksiva AI akan otomatis menganalisis dan menampilkan visualisasi di sini.
          </p>
          <Link
            href="/dashboard/upload"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <span>📁</span>
            <span>Upload Dataset Sekarang</span>
          </Link>
        </div>
      )}

      {/* Charts Grid */}
      {stats?.total > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sentiment Distribution Pie */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <span>🥧</span>
                  <span>Distribusi Sentimen Keseluruhan</span>
                </h3>
                <p className="text-xs text-gray-400">Proporsi kepuasan vs komplain</p>
              </div>
              <span className="text-xs font-semibold text-gray-500">
                {stats.total} Total
              </span>
            </div>

            {sentimentData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={sentimentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }: any) =>
                      `${name}: ${(((percent as number) || 0) * 100).toFixed(0)}%`
                    }
                  >
                    {sentimentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-65 flex items-center justify-center text-xs text-gray-400">
                Belum ada data sentimen
              </div>
            )}
          </div>

          {/* Sentiment Trend Over Time */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <span>📈</span>
                  <span>Tren Sentimen dari Waktu ke Waktu</span>
                </h3>
                <p className="text-xs text-gray-400">Dinamika sentimen per tanggal ulasan</p>
              </div>
            </div>

            {trend.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="positive"
                    stroke={COLORS.positive}
                    name="Positif"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="neutral"
                    stroke={COLORS.neutral}
                    name="Netral"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="negative"
                    stroke={COLORS.negative}
                    name="Negatif"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-65 flex items-center justify-center text-xs text-gray-400">
                Tidak ada data riwayat tanggal
              </div>
            )}
          </div>
        </div>
      )}

      {/* Branch Comparison (HANYA MUNCUL JIKA ADA >1 CABANG) */}
      {hasValidBranches && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <span>🏢</span>
                <span>Komparasi Sentimen Antar Cabang / Outlet</span>
              </h3>
              <p className="text-xs text-gray-400">
                Perbandingan performa {branches.length} cabang lokasi operasional
              </p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={branches}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="branch" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="positive" stackId="a" fill={COLORS.positive} name="Positif" />
              <Bar dataKey="neutral" stackId="a" fill={COLORS.neutral} name="Netral" />
              <Bar dataKey="negative" stackId="a" fill={COLORS.negative} name="Negatif" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}