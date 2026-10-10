import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceRole);

export async function POST(request: NextRequest) {
  try {
    const { user_id, branch, period, industry_hint } = await request.json();

    if (!user_id) {
      return NextResponse.json({ error: 'user_id is required' }, { status: 400 });
    }

    // 1. Ambil review milik user
    let query = supabase
      .from('reviews')
      .select('id, text, rating, date, branch, sentiment')
      .eq('user_id', user_id)
      .order('date', { ascending: false })
      .limit(1000);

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

    // Cabang yang tersedia untuk dropdown filter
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
        message: 'Belum ada review untuk dianalisis insight.',
      });
    }

    // 2. Kirim ulasan ke AI Backend FastAPI (/analyze-insights)
    try {
      const backendRes = await fetch('http://localhost:8000/analyze-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: reviews.slice(0, 500), // Analisis komprehensif hingga 500 ulasan
          industry_hint: industry_hint || null,
        }),
      });

      if (!backendRes.ok) {
        throw new Error(`FastAPI returned status ${backendRes.status}`);
      }

      const aiData = await backendRes.json();

      return NextResponse.json({
        success: true,
        totalReviews: reviews.length,
        availableBranches,
        data: aiData,
      });
    } catch (aiErr: any) {
      console.error('FastAPI error in /api/insights:', aiErr);
      return NextResponse.json({
        success: false,
        error: `Gagal memproses insight AI: ${aiErr.message}`,
        totalReviews: reviews.length,
        availableBranches,
      }, { status: 502 });
    }
  } catch (err: any) {
    console.error('Error in /api/insights route:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
