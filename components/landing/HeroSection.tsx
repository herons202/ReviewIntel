'use client';

import Link from 'next/link';

export function HeroSection() {
  return (
    <section className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto text-center py-20">
        {/* Badge */}
        <div className="inline-block mb-6 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
          Customer Feedback Intelligence
        </div>

        {/* Headline */}
        <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
          Turn Customer Reviews Into
          <span className="text-blue-600"> Business Insights</span>
        </h1>

        {/* Subheadline */}
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
          Aksiva AI analyzes customer feedback, identifies key issues, and turns thousands of reviews into actionable business insights in minutes.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Link
            href="/auth/signup"
            className="inline-block bg-blue-600 text-white px-8 py-4 rounded-lg hover:bg-blue-700 transition font-semibold text-lg"
          >
            Get Started Free
          </Link>
          <button
            onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-block border-2 border-gray-300 text-gray-900 px-8 py-4 rounded-lg hover:border-gray-400 transition font-semibold text-lg"
          >
            See How It Works
          </button>
        </div>

        {/* Trust Indicators */}
        <div className="text-gray-600 text-sm">
          <p className="mb-4">Trusted by F&B, Retail, and Service Businesses</p>
          <div className="flex justify-center gap-8 flex-wrap">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">500+</div>
              <div className="text-xs text-gray-500">Reviews Analyzed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">85%+</div>
              <div className="text-xs text-gray-500">AI Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">10 mins</div>
              <div className="text-xs text-gray-500">Average Analysis Time</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}