import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceRole);

export async function POST(request: NextRequest) {
  try {
    const { user_id, branch, period, industry_hint } = await request.json();

    if (!user_id) {
      return NextResponse.json({ error: 'user_id required' }, { status: 400 });
    }

    // 1. Ambil semua review milik user
    let query = supabase
      .from('reviews')
      .select('id, text, rating, date, branch, sentiment')
      .eq('user_id', user_id)
      .order('date', { ascending: true });

    if (branch && branch !== 'all') {
      query = query.eq('branch', branch);
    }

    if (period && period !== 'all') {
      const now = new Date();
      let filterDate: Date | null = null;
      if (period === '30days') {
        filterDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (period === '90days') {
        filterDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      } else if (period === 'this_year') {
        filterDate = new Date(now.getFullYear(), 0, 1);
      }

      if (filterDate) {
        query = query.gte('date', filterDate.toISOString());
      }
    }

    const { data: reviews, error: fetchError } = await query;

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    // Dapatkan juga daftar semua cabang yang dimiliki user untuk dropdown filter
    const { data: allUserReviews } = await supabase
      .from('reviews')
      .select('branch')
      .eq('user_id', user_id);

    const availableBranches = Array.from(
      new Set(
        (allUserReviews || [])
          .map((r) => r.branch)
          .filter((b): b is string => Boolean(b && b.trim()))
      )
    );

    if (!reviews || reviews.length === 0) {
      return NextResponse.json({
        success: true,
        totalReviews: 0,
        availableBranches,
        message: 'Belum ada review untuk dianalisis.',
      });
    }

    // 2. Kalkulasi Metrik Matematis (Sentiment Overall, Trend Bulanan, Rating)
    const total = reviews.length;
    const positiveCount = reviews.filter((r) => r.sentiment === 'positive').length;
    const negativeCount = reviews.filter((r) => r.sentiment === 'negative').length;
    const neutralCount = reviews.filter((r) => r.sentiment === 'neutral').length;

    const sentimentSummary = {
      total,
      positive: positiveCount,
      negative: negativeCount,
      neutral: neutralCount,
      positivePercentage: total > 0 ? Math.round((positiveCount / total) * 100) : 0,
      negativePercentage: total > 0 ? Math.round((negativeCount / total) * 100) : 0,
      neutralPercentage: total > 0 ? Math.round((neutralCount / total) * 100) : 0,
    };

    // Rating Breakdown (1 - 5 stars)
    const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => Math.round(Number(r.rating)) === stars).length;
      return {
        stars,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });

    // Monthly Trend Analysis
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthlyMap = new Map<
      string,
      { key: string; label: string; positive: number; negative: number; neutral: number; total: number }
    >();

    reviews.forEach((r) => {
      if (!r.date) return;
      const d = new Date(r.date);
      if (isNaN(d.getTime())) return;

      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;

      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, { key, label, positive: 0, negative: 0, neutral: 0, total: 0 });
      }

      const m = monthlyMap.get(key)!;
      m.total++;
      if (r.sentiment === 'positive') m.positive++;
      else if (r.sentiment === 'negative') m.negative++;
      else if (r.sentiment === 'neutral') m.neutral++;
    });

    const monthlyTrend = Array.from(monthlyMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((m) => ({
        month: m.label,
        key: m.key,
        total: m.total,
        positiveCount: m.positive,
        negativeCount: m.negative,
        neutralCount: m.neutral,
        positivePct: m.total > 0 ? Math.round((m.positive / m.total) * 100) : 0,
        negativePct: m.total > 0 ? Math.round((m.negative / m.total) * 100) : 0,
        neutralPct: m.total > 0 ? Math.round((m.neutral / m.total) * 100) : 0,
      }));

    // 3. Panggil Mesin AI FastAPI untuk Aspect-Based Sentiment Analysis (ABSA)
    const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:8000';
    let aiIntelligence = null;

    try {
      const aiRes = await fetch(`${backendUrl}/analyze-aspects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: reviews.map((r) => ({
            id: r.id,
            text: r.text,
            rating: r.rating,
            date: r.date,
            branch: r.branch,
          })),
          industry_hint: industry_hint || null,
        }),
      });

      if (aiRes.ok) {
        aiIntelligence = await aiRes.json();
      } else {
        console.error('FastAPI /analyze-aspects error status:', aiRes.status);
      }
    } catch (aiErr) {
      console.error('Failed to connect to AI backend for aspects:', aiErr);
    }

    return NextResponse.json({
      success: true,
      totalReviews: total,
      availableBranches,
      sentimentSummary,
      monthlyTrend,
      ratingDistribution,
      aiIntelligence,
      sampleReviews: reviews.slice(0, 100),
    });
  } catch (error: any) {
    console.error('Analysis API error:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal server error in analysis' },
      { status: 500 }
    );
  }
}
