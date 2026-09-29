// Review types
export interface Review {
  id: string;
  user_id: string;
  text: string;
  rating: number;
  date: string;
  branch?: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
  created_at: string;
}

export interface CreateReviewInput {
  text: string;
  rating: number;
  date: string;
  branch?: string;
}