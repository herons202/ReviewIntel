export function SolutionSection() {
  const steps = [
    {
      number: '1',
      title: 'Upload Reviews',
      description: 'Import customer reviews from Google, your database, or CSV in seconds.',
      icon: '📤',
    },
    {
      number: '2',
      title: 'AI Analyzes',
      description: 'Aksiva AI automatically processes reviews using advanced sentiment and topic analysis.',
      icon: '🤖',
    },
    {
      number: '3',
      title: 'Extract Insights',
      description: 'Understand what customers love, what problems exist, and where issues are most critical.',
      icon: '💡',
    },
    {
      number: '4',
      title: 'Take Action',
      description: 'Get specific, prioritized recommendations you can implement immediately.',
      icon: '✅',
    },
  ];

  return (
    <section id="solution" className="py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">How Aksiva AI Works</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            A simple pipeline that transforms raw customer feedback into actionable insights.
          </p>
        </div>

        {/* Process Flow */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {steps.map((step, idx) => (
            <div key={idx} className="relative">
              {/* Card */}
              <div className="bg-white p-8 rounded-lg border border-gray-200 h-full">
                {/* Circle Number */}
                <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-lg mb-4">
                  {step.number}
                </div>

                {/* Icon */}
                <div className="text-4xl mb-4">{step.icon}</div>

                {/* Content */}
                <h3 className="text-lg font-semibold text-gray-900 mb-3">{step.title}</h3>
                <p className="text-gray-600 text-sm">{step.description}</p>
              </div>

              {/* Arrow (hidden on last item) */}
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-8 transform -translate-y-1/2 text-gray-300 text-3xl">
                  →
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 bg-white rounded-lg border border-gray-200">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">⚡ Fast</h4>
            <p className="text-gray-600">
              Analyze 1,000+ reviews in under 10 minutes. No manual work needed.
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg border border-gray-200">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">🎯 Accurate</h4>
            <p className="text-gray-600">
              AI-powered analysis with 85%+ accuracy. Understands Indonesian language and slang.
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg border border-gray-200">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">🚀 Actionable</h4>
            <p className="text-gray-600">
              Get specific recommendations prioritized by impact. Ready to implement immediately.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}