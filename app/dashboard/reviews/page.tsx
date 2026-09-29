'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { Review } from '@/types';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, positive, negative, neutral
  const supabase = createClient();

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) return;

        let query = supabase
          .from('reviews')
          .select('*')
          .eq('user_id', session.user.id)
          .order('date', { ascending: false });

        // Apply sentiment filter
        if (filter !== 'all') {
          query = query.eq('sentiment', filter);
        }

        const { data, error: fetchError } = await query;

        if (fetchError) {
          setError(fetchError.message);
        } else {
          setReviews(data || []);
        }
      } catch (err) {
        setError('Error fetching reviews');
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [filter]);

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 mt-4">Loading reviews...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
        {error}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 text-lg mb-4">Belum ada reviews</p>
        <a
          href="/dashboard/upload"
          className="text-blue-600 hover:underline font-semibold"
        >
          Upload CSV untuk mulai
        </a>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Reviews</h1>
        <p className="text-gray-600">
          Total: {reviews.length} reviews
        </p>
      </div>

      {/* Filter */}
      <div className="mb-6 flex gap-2">
        {['all', 'positive', 'negative', 'neutral'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {f === 'all'
              ? 'All'
              : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                Review
              </th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                Rating
              </th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                Sentiment
              </th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                Branch
              </th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                Date
              </th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => (
              <tr
                key={review.id}
                className="border-b border-gray-200 hover:bg-gray-50"
              >
                <td className="px-6 py-4 max-w-md">
                  <p className="text-sm text-gray-900 line-clamp-2">
                    {review.text}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <span key={i} className="text-yellow-400">
                        ⭐
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4">
                  {review.sentiment ? (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        review.sentiment === 'positive'
                          ? 'bg-green-100 text-green-800'
                          : review.sentiment === 'negative'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {review.sentiment.charAt(0).toUpperCase() +
                        review.sentiment.slice(1)}
                    </span>
                  ) : (
                    <span className="text-gray-400 text-xs">-</span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {review.branch || '-'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {new Date(review.date).toLocaleDateString('id-ID')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}