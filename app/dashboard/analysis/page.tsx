'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';

interface Aspect {
  name: string;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  total_mentions: number;
  positive_percentage: number;
  negative_percentage: number;
  sentiment: 'positive' | 'negative' | 'mixed';
}

interface ComplaintOrAppreciation {
  aspect: string;
  percentage: number;
  summary: string;
  sample_quotes: string[];
}

interface EmergingIssue {
  aspect: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  recommendation: string;
}

export default function AnalysisPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState<any>(null);

  // Filter states
  const [period, setPeriod] = useState('all');
  const [branch, setBranch] = useState('all');

  // Drilldown modal state
  const [drilldownModal, setDrilldownModal] = useState<{
    title: string;
    aspectName?: string;
    quotes: string[];
  } | null>(null);

  const supabase = createClient();

  const fetchAnalysisData = async () => {
    setLoading(true);
    setError('');
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setError('Sesi berakhir. Silakan login kembali.');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: session.user.id,
          period,
          branch,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }

      const result = await res.json();
      if (result.error) {
        setError(result.error);
      } else {
        setData(result);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Gagal mengambil data analitik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysisData();
  }, [period, branch]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600 font-medium">Menganalisis data ulasan pelanggan & taksonomi industri...</p>
        <p className="text-gray-400 text-xs mt-1">Menjalankan kalkulasi sentimen, aspek, dan radar tren AI</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-700 max-w-2xl mx-auto my-8">
        <h3 className="font-bold mb-2">Terjadi Kesalahan</h3>
        <p className="text-sm mb-4">{error}</p>
        <button
          onClick={fetchAnalysisData}
          className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  if (!data || data.totalReviews === 0) {
    return (
      <div className="text-center py-16 bg-white border border-gray-200 rounded-xl shadow-sm max-w-xl mx-auto my-8">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Belum Ada Ulasan untuk Dianalisis</h2>
        <p className="text-gray-600 mb-6 text-sm">
          Unggah dataset ulasan pelanggan CSV Anda untuk melihat pembedahan analitik mendalam.
        </p>
        <a
          href="/dashboard/upload"
          className="inline-block bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 font-semibold text-sm transition"
        >
          📤 Upload Dataset Reviews
        </a>
      </div>
    );
  }

  const {
    totalReviews,
    availableBranches,
    sentimentSummary,
    monthlyTrend,
    ratingDistribution,
    aiIntelligence,
    sampleReviews,
  } = data;

  const detectedIndustry = aiIntelligence?.detected_industry || 'Umum';
  const executiveSummary = aiIntelligence?.executive_summary;
  const aspects: Aspect[] = aiIntelligence?.aspects || [];
  const topComplaints: ComplaintOrAppreciation[] = aiIntelligence?.top_complaints || [];
  const topAppreciations: ComplaintOrAppreciation[] = aiIntelligence?.top_appreciations || [];
  const emergingIssues: EmergingIssue[] = aiIntelligence?.emerging_issues || [];
  const ratingVsSentiment = aiIntelligence?.rating_vs_sentiment;

  // Handle drilldown click on aspect
  const handleOpenAspectDrilldown = (aspectName: string) => {
    // Cari ulasan yang menyebutkan aspek ini
    const keywords = aspectName.toLowerCase().replace('/', ' ').replace('-', ' ').split(' ');
    const matchedQuotes = (sampleReviews || [])
      .filter((r: any) => {
        const txt = (r.text || '').toLowerCase();
        return keywords.some((k: string) => k.length > 2 && txt.includes(k));
      })
      .map((r: any) => `[${r.rating}★] "${r.text}"`);

    setDrilldownModal({
      title: `Ulasan Nyata Terkait: ${aspectName}`,
      aspectName,
      quotes: matchedQuotes.length > 0 ? matchedQuotes : ['Belum ada ulasan spesifik yang cocok untuk cuplikan ini.'],
    });
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold text-gray-900">Analysis & Intelligence</h1>
            <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full border border-blue-200">
              🏷️ Industri: {detectedIndustry}
            </span>
          </div>
          <p className="text-gray-600 text-sm">
            Pembedahan mendalam fakta & data ulasan pelanggan (Total: <strong>{totalReviews}</strong> reviews dianalisis)
          </p>
        </div>

        {/* Filters & Export */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Cabang */}
          {availableBranches && availableBranches.length > 0 && (
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="all">Semua Cabang</option>
              {availableBranches.map((b: string) => (
                <option key={b} value={b}>
                  📍 {b}
                </option>
              ))}
            </select>
          )}

          {/* Filter Periode */}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="all">Semua Waktu</option>
            <option value="30days">30 Hari Terakhir</option>
            <option value="90days">90 Hari Terakhir</option>
            <option value="this_year">Tahun Berjalan</option>
          </select>

          {/* Export Button */}
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer"
            title="Cetak atau simpan sebagai PDF"
          >
            <span>🖨️</span> Export Laporan
          </button>
        </div>
      </div>

      {/* Executive Summary Card */}
      {executiveSummary && (
        <div className="p-5 bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border border-blue-200 rounded-xl shadow-xs">
          <div className="flex items-start gap-3">
            <span className="text-2xl">💡</span>
            <div>
              <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide mb-1">
                Executive Intelligence Summary
              </h3>
              <p className="text-gray-800 text-sm leading-relaxed">{executiveSummary}</p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION A: Sentiment Analysis & Trend */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-gray-900">A. Sentiment Analysis & Trend</h2>
            <p className="text-gray-500 text-xs">Proporsi sentimen keseluruhan dan tren pergerakan dari waktu ke waktu</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-semibold rounded-md border border-green-200">
              🟢 Positif: {sentimentSummary.positivePercentage}%
            </span>
            <span className="px-3 py-1 bg-gray-50 text-gray-700 text-xs font-semibold rounded-md border border-gray-200">
              🟡 Netral: {sentimentSummary.neutralPercentage}%
            </span>
            <span className="px-3 py-1 bg-red-50 text-red-700 text-xs font-semibold rounded-md border border-red-200">
              🔴 Negatif: {sentimentSummary.negativePercentage}%
            </span>
          </div>
        </div>

        {/* Monthly Trend Chart & Table */}
        {monthlyTrend && monthlyTrend.length > 0 ? (
          <div className="space-y-6">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} unit="%" />
                  <Tooltip
                    formatter={(value: any, name: any) => [`${value}%`, name]}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="positivePct" name="Positive (%)" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="negativePct" name="Negative (%)" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="neutralPct" name="Neutral (%)" stroke="#9ca3af" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Monthly Trend Table */}
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-700">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Bulan</th>
                    <th className="px-4 py-2.5 text-center font-semibold text-green-700">🟢 Positive</th>
                    <th className="px-4 py-2.5 text-center font-semibold text-gray-700">🟡 Neutral</th>
                    <th className="px-4 py-2.5 text-center font-semibold text-red-700">🔴 Negative</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Total Ulasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {monthlyTrend.map((m: any, idx: number) => (
                    <tr key={idx} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-2.5 font-medium text-gray-900">{m.month}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-green-600">{m.positivePct}%</td>
                      <td className="px-4 py-2.5 text-center text-gray-600">{m.neutralPct}%</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-red-600">{m.negativePct}%</td>
                      <td className="px-4 py-2.5 text-right text-gray-700">{m.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-6">Data tren tanggal belum cukup untuk dirender.</p>
        )}
      </div>

      {/* SECTION B & C: Aspect / Topic Analysis & Aspect Sentiment */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">B & C. Aspect & Topic Intelligence</h2>
          <p className="text-gray-500 text-xs">
            Pembedahan ulasan ke dalam taksonomi industri <strong>{detectedIndustry}</strong>. Klik salah satu aspek untuk melihat ulasan nyata.
          </p>
        </div>

        {aspects && aspects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aspects.map((asp, idx) => (
              <div
                key={idx}
                onClick={() => handleOpenAspectDrilldown(asp.name)}
                className="p-4 rounded-xl border border-gray-200 hover:border-blue-400 hover:shadow-md transition bg-gray-50/50 cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition flex items-center gap-1.5">
                    <span>📌</span> {asp.name}
                  </h4>
                  <span className="text-xs text-gray-500 font-mono">
                    {asp.total_mentions} ulasan
                  </span>
                </div>

                {/* Progress Bar Sentimen */}
                <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden flex mb-2">
                  <div
                    style={{ width: `${asp.positive_percentage}%` }}
                    className="bg-green-500 h-full transition-all"
                    title={`Positif: ${asp.positive_percentage}%`}
                  ></div>
                  <div
                    style={{ width: `${100 - asp.positive_percentage - asp.negative_percentage}%` }}
                    className="bg-gray-300 h-full transition-all"
                    title="Netral"
                  ></div>
                  <div
                    style={{ width: `${asp.negative_percentage}%` }}
                    className="bg-red-500 h-full transition-all"
                    title={`Negatif: ${asp.negative_percentage}%`}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-green-600">👍 {asp.positive_percentage}% Suka</span>
                  <span className="text-red-500">👎 {asp.negative_percentage}% Komplain</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 py-6 text-center">Belum ada aspek yang terdeteksi.</p>
        )}
      </div>

      {/* SECTION E: Emerging Issues Radar (Peringatan Dini) */}
      {emergingIssues && emergingIssues.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl animate-pulse">🚨</span>
            <div>
              <h3 className="text-lg font-bold text-amber-900">E. Emerging Issues (Radar Peringatan Dini)</h3>
              <p className="text-amber-700 text-xs">
                Isu atau komplain yang terdeteksi melonjak tinggi dan memerlukan perhatian manajemen segera
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emergingIssues.map((issue, idx) => (
              <div key={idx} className="bg-white p-4 rounded-lg border border-amber-200 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 flex items-center gap-1.5">
                    <span>⚠️</span> {issue.aspect}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                      issue.severity === 'high' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Tingkat: {issue.severity}
                  </span>
                </div>
                <p className="text-sm text-gray-700 mb-2">{issue.description}</p>
                <div className="p-2.5 bg-blue-50 border-l-4 border-blue-600 rounded text-xs text-blue-900">
                  <strong>💡 Rekomendasi Tindakan:</strong> {issue.recommendation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION F: Top Complaints & Top Appreciations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Complaints */}
        <div className="bg-white rounded-xl border border-red-200 p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-red-100">
            <span className="text-xl">🔴</span>
            <div>
              <h3 className="font-bold text-gray-900">F1. Top Complaints (Komplain Terbesar)</h3>
              <p className="text-xs text-gray-500">Penyebab utama ketidakpuasan pelanggan</p>
            </div>
          </div>

          <div className="space-y-4">
            {topComplaints.map((comp, idx) => (
              <div
                key={idx}
                onClick={() =>
                  setDrilldownModal({
                    title: `Komplain: ${comp.aspect}`,
                    quotes: comp.sample_quotes,
                  })
                }
                className="p-3.5 bg-red-50/50 rounded-lg border border-red-100 hover:border-red-300 transition cursor-pointer"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-red-900 text-sm">{comp.aspect}</span>
                  <span className="font-bold text-red-600 text-xs px-2 py-0.5 bg-red-100 rounded-full">
                    {comp.percentage}%
                  </span>
                </div>
                <p className="text-xs text-gray-700 mb-2">{comp.summary}</p>
                {comp.sample_quotes && comp.sample_quotes.length > 0 && (
                  <div className="text-xs italic text-gray-500 bg-white p-2 rounded border border-red-100">
                    "{comp.sample_quotes[0]}"
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Top Appreciations */}
        <div className="bg-white rounded-xl border border-green-200 p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-green-100">
            <span className="text-xl">🟢</span>
            <div>
              <h3 className="font-bold text-gray-900">F2. Top Appreciations (Pujian Terbesar)</h3>
              <p className="text-xs text-gray-500">Kekuatan utama yang paling disukai pelanggan</p>
            </div>
          </div>

          <div className="space-y-4">
            {topAppreciations.map((apprec, idx) => (
              <div
                key={idx}
                onClick={() =>
                  setDrilldownModal({
                    title: `Pujian: ${apprec.aspect}`,
                    quotes: apprec.sample_quotes,
                  })
                }
                className="p-3.5 bg-green-50/50 rounded-lg border border-green-100 hover:border-green-300 transition cursor-pointer"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-green-900 text-sm">{apprec.aspect}</span>
                  <span className="font-bold text-green-600 text-xs px-2 py-0.5 bg-green-100 rounded-full">
                    {apprec.percentage}%
                  </span>
                </div>
                <p className="text-xs text-gray-700 mb-2">{apprec.summary}</p>
                {apprec.sample_quotes && apprec.sample_quotes.length > 0 && (
                  <div className="text-xs italic text-gray-500 bg-white p-2 rounded border border-green-100">
                    "{apprec.sample_quotes[0]}"
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION D: Rating Analysis & Sentiment Correlation */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
        <h2 className="text-xl font-bold text-gray-900 mb-1">D. Rating Analysis & Correlation</h2>
        <p className="text-gray-500 text-xs mb-6">Distribusi bintang ulasan dan evaluasi keselarasan dengan sentimen</p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Rating Bars */}
          <div className="space-y-3">
            {ratingDistribution.map((item: any) => (
              <div key={item.stars} className="flex items-center gap-3">
                <span className="w-16 text-sm font-semibold text-gray-700 flex items-center gap-1">
                  {item.stars} ⭐
                </span>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${item.percentage}%` }}
                    className="h-full bg-amber-400 rounded-full transition-all"
                  ></div>
                </div>
                <span className="w-20 text-xs text-gray-500 text-right">
                  {item.count} ({item.percentage}%)
                </span>
              </div>
            ))}
          </div>

          {/* Rating vs Sentiment Mismatch Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <h4 className="font-bold text-sm text-gray-900 mb-2 flex items-center gap-1.5">
              <span>⚖️</span> Korelasi Rating vs Sentimen Nyata
            </h4>
            <p className="text-xs text-gray-600 mb-3 leading-relaxed">
              {ratingVsSentiment?.summary ||
                'Sebagian pelanggan yang memberikan rating bintang tinggi (4-5) tetap menyelipkan komplain spesifik di dalam ulasannya.'}
            </p>
            {ratingVsSentiment?.mismatch_samples && ratingVsSentiment.mismatch_samples.length > 0 && (
              <div className="space-y-1.5">
                {ratingVsSentiment.mismatch_samples.map((s: string, idx: number) => (
                  <div key={idx} className="p-2 bg-white rounded border border-gray-200 text-xs text-gray-700 italic">
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Drilldown Modal */}
      {drilldownModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <h3 className="font-bold text-gray-900 text-base">{drilldownModal.title}</h3>
              <button
                onClick={() => setDrilldownModal(null)}
                className="text-gray-400 hover:text-gray-700 text-xl font-bold p-1 leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              {drilldownModal.quotes.map((q, idx) => (
                <div key={idx} className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800">
                  {q}
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end">
              <button
                onClick={() => setDrilldownModal(null)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg text-sm font-semibold hover:bg-gray-900 transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
