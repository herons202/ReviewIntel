import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceRole);

export async function POST(request: NextRequest) {
  try {
    const { user_id, type } = await request.json();

    if (!user_id) {
      return NextResponse.json({ error: 'user_id required' }, { status: 400 });
    }

    if (type === 'stats') {
      const { data: reviews } = await supabase
        .from('reviews')
        .select('sentiment')
        .eq('user_id', user_id);

      if (!reviews) return NextResponse.json({ error: 'No data' }, { status: 404 });

      const stats = {
        positive: reviews.filter((r) => r.sentiment === 'positive').length,
        negative: reviews.filter((r) => r.sentiment === 'negative').length,
        neutral: reviews.filter((r) => r.sentiment === 'neutral').length,
        total: reviews.length,
      };

      stats.positive = stats.positive || 0;
      stats.negative = stats.negative || 0;
      stats.neutral = stats.neutral || 0;
      const positivePercentage = stats.total > 0 ? Math.round((stats.positive / stats.total) * 100) : 0;
      const negativePercentage = stats.total > 0 ? Math.round((stats.negative / stats.total) * 100) : 0;
      const neutralPercentage = stats.total > 0 ? Math.round((stats.neutral / stats.total) * 100) : 0;

      return NextResponse.json({
        ...stats,
        positivePercentage,
        negativePercentage,
        neutralPercentage,
      });
    }

    if (type === 'trend') {
      const { data: reviews } = await supabase
        .from('reviews')
        .select('date, sentiment')
        .eq('user_id', user_id)
        .order('date', { ascending: true });

      if (!reviews) return NextResponse.json({ trend: [] });

      const trendMap = new Map();
      reviews.forEach((review) => {
        const date = new Date(review.date).toLocaleDateString('id-ID');
        if (!trendMap.has(date)) {
          trendMap.set(date, { date, positive: 0, negative: 0, neutral: 0 });
        }
        const trend = trendMap.get(date);
        if (review.sentiment === 'positive') trend.positive++;
        else if (review.sentiment === 'negative') trend.negative++;
        else if (review.sentiment === 'neutral') trend.neutral++;
      });

      return NextResponse.json({ trend: Array.from(trendMap.values()) });
    }

    if (type === 'branches') {
      const { data: reviews } = await supabase
        .from('reviews')
        .select('branch, sentiment')
        .eq('user_id', user_id);

      if (!reviews) return NextResponse.json({ branches: [] });

      const branchMap = new Map();
      reviews.forEach((review) => {
        const branch = review.branch || 'Unknown';
        if (!branchMap.has(branch)) {
          branchMap.set(branch, { branch, positive: 0, negative: 0, neutral: 0, total: 0 });
        }
        const stats = branchMap.get(branch);
        stats.total++;
        if (review.sentiment === 'positive') stats.positive++;
        else if (review.sentiment === 'negative') stats.negative++;
        else if (review.sentiment === 'neutral') stats.neutral++;
      });

      return NextResponse.json({ branches: Array.from(branchMap.values()) });
    }

    if (!type || type === 'analyze') {
      // 1. Ambil review yang belum memiliki sentiment
      const { data: reviews, error: fetchErr } = await supabase
        .from('reviews')
        .select('id, text')
        .eq('user_id', user_id)
        .is('sentiment', null);

      if (fetchErr) {
        return NextResponse.json({ error: fetchErr.message }, { status: 500 });
      }

      if (!reviews || reviews.length === 0) {
        return NextResponse.json({ success: true, total: 0, analyzed: 0, message: 'No unanalyzed reviews found' });
      }

      // 2. Kirim ke backend FastAPI
      const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:8000';
      try {
        const backendRes = await fetch(`${backendUrl}/analyze-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reviews.map((r) => ({ id: r.id, text: r.text }))),
        });

        if (!backendRes.ok) {
          const errText = await backendRes.text();
          return NextResponse.json(
            { error: `Backend error (${backendRes.status}): ${errText}` },
            { status: 502 }
          );
        }

        const batchResult = await backendRes.json();

        // 3. Update hasil analisis ke database Supabase
        if (batchResult.results && Array.isArray(batchResult.results)) {
          for (const item of batchResult.results) {
            if (item.sentiment && !item.error) {
              await supabase
                .from('reviews')
                .update({ sentiment: item.sentiment })
                .eq('id', item.id);
            }
          }
        }

        return NextResponse.json({
          success: true,
          total: batchResult.total || reviews.length,
          analyzed: batchResult.analyzed || 0,
        });
      } catch (err: any) {
        console.error('Failed to connect to backend:', err);
        return NextResponse.json(
          { error: `Tidak dapat terhubung ke backend FastAPI di ${backendUrl}. Pastikan backend Python sudah berjalan di port 8000.` },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}