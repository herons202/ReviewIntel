'use client';

import { useState, useEffect } from 'react';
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
  neutral: '#9ca3af',
};

export default function DashboardPage() {
  const [user, setUser] = useState<{ id?: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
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

        setUser(session.user);

        // Query reviews directly with RLS (user can only see own reviews)
        const { data: reviews, error } = await supabase
          .from('reviews')
          .select('sentiment, date, branch')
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
            analyzedCount: 0,
            unanalyzedCount: 0,
            positivePercentage: 0,
            negativePercentage: 0,
            neutralPercentage: 0,
          });
          setLoadingAnalytics(false);
          return;
        }

        const analyzedReviews = reviews.filter((r) => r.sentiment);
        const analyzedTotal = analyzedReviews.length;
        const unanalyzedCount = reviews.length - analyzedTotal;

        // Calculate stats from analyzed reviews
        const positive = analyzedReviews.filter((r) => r.sentiment === 'positive').length;
        const negative = analyzedReviews.filter((r) => r.sentiment === 'negative').length;
        const neutral = analyzedReviews.filter((r) => r.sentiment === 'neutral').length;

        setStats({
          positive,
          negative,
          neutral,
          total: reviews.length,
          analyzedCount: analyzedTotal,
          unanalyzedCount,
          positivePercentage: analyzedTotal > 0 ? Math.round((positive / analyzedTotal) * 100) : 0,
          negativePercentage: analyzedTotal > 0 ? Math.round((negative / analyzedTotal) * 100) : 0,
          neutralPercentage: analyzedTotal > 0 ? Math.round((neutral / analyzedTotal) * 100) : 0,
        });

        // Calculate trend from analyzed reviews
        const trendMap = new Map();
        analyzedReviews.forEach((review: any) => {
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

        // Calculate branches from analyzed reviews
        const branchMap = new Map();
        analyzedReviews.forEach((review: any) => {
          const branch = review.branch || 'Unknown';
          if (!branchMap.has(branch)) {
            branchMap.set(branch, { branch, positive: 0, negative: 0, neutral: 0, total: 0 });
          }
          const b = branchMap.get(branch);
          b.total++;
          if (review.sentiment === 'positive') b.positive++;
          else if (review.sentiment === 'negative') b.negative++;
          else if (review.sentiment === 'neutral') b.neutral++;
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

  const handleAnalyze = async () => {
    if (!user?.id) return;
    setAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id }),
      });
      const data = await response.json();
      if (data.analyzed > 0) {
        alert(`✅ Analyzed ${data.analyzed} reviews!`);
        window.location.reload();
      } else {
        alert('No reviews to analyze');
      }
    } catch (error) {
      alert('Error analyzing reviews');
      console.error(error);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loadingAnalytics) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const kpiCards = [
    { label: 'Total Reviews', value: stats?.total.toLocaleString() || '0', change: '+12%', color: 'bg-blue-50' },
    { label: 'Positive Reviews', value: `${stats?.positivePercentage || 0}%`, change: '+5%', color: 'bg-green-50' },
    { label: 'Negative Reviews', value: `${stats?.negativePercentage || 0}%`, change: '-3%', color: 'bg-red-50' },
    { label: 'Neutral Reviews', value: `${stats?.neutralPercentage || 0}%`, change: '+2%', color: 'bg-gray-50' },
  ];

  const sentimentData = [
    { name: 'Positive', value: stats?.positive || 0, color: COLORS.positive },
    { name: 'Negative', value: stats?.negative || 0, color: COLORS.negative },
    { name: 'Neutral', value: stats?.neutral || 0, color: COLORS.neutral },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Key Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {kpiCards.map((metric, idx) => (
            <div key={idx} className={`${metric.color} p-6 rounded-lg border border-gray-200`}>
              <p className="text-sm text-gray-600 mb-1">{metric.label}</p>
              <div className="flex justify-between items-end">
                <h3 className="text-3xl font-bold text-gray-900">{metric.value}</h3>
                <span className="text-sm font-semibold text-green-600">{metric.change}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-8">
        <h3 className="text-lg font-bold text-blue-900 mb-2">🤖 AI Sentiment Analysis</h3>
        <p className="text-blue-700 mb-4">
          {stats?.unanalyzedCount > 0
            ? `Terdapat ${stats.unanalyzedCount} review yang belum dianalisis sentimennya (dari total ${stats.total} reviews).`
            : stats?.total > 0
            ? `Semua ${stats.total} review telah selesai dianalisis.`
            : 'Belum ada review yang diupload. Silakan upload dataset review terlebih dahulu.'}
        </p>
        <button
          onClick={handleAnalyze}
          disabled={analyzing || (stats && stats.unanalyzedCount === 0)}
          className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition font-semibold disabled:opacity-50 cursor-pointer"
        >
          {analyzing
            ? 'Analyzing...'
            : stats?.unanalyzedCount > 0
            ? `Mulai Analisis AI (${stats.unanalyzedCount} review baru)`
            : 'Semua Review Sudah Dianalisis'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Sentiment Distribution</h3>
          {stats && stats.total > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={sentimentData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {sentimentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-300 flex items-center justify-center text-gray-500">No data</div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Sentiment Trend Over Time</h3>
          {trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="positive" stroke={COLORS.positive} name="Positive" />
                <Line type="monotone" dataKey="negative" stroke={COLORS.negative} name="Negative" />
                <Line type="monotone" dataKey="neutral" stroke={COLORS.neutral} name="Neutral" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-300 flex items-center justify-center text-gray-500">No data</div>
          )}
        </div>
      </div>

      {branches.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Branch Comparison</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={branches}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="branch" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="positive" stackId="a" fill={COLORS.positive} name="Positive" />
              <Bar dataKey="negative" stackId="a" fill={COLORS.negative} name="Negative" />
              <Bar dataKey="neutral" stackId="a" fill={COLORS.neutral} name="Neutral" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}