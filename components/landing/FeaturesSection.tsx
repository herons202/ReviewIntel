export function FeaturesSection() {
  const features = [
    {
      title: 'Sentiment Analysis',
      description: 'Automatically classify reviews as positive, negative, or neutral with high accuracy.',
      icon: '😊',
    },
    {
      title: 'Topic Extraction',
      description: 'Identify what customers are talking about — service, price, quality, waiting time, etc.',
      icon: '🏷️',
    },
    {
      title: 'Aspect Sentiment',
      description: 'Understand sentiment for each topic. Customers may praise service but complain about price.',
      icon: '🔀',
    },
    {
      title: 'Trend Analysis',
      description: 'Track whether sentiment is improving or declining over time. Spot emerging problems early.',
      icon: '📈',
    },
    {
      title: 'Multi-Branch Analysis',
      description: 'Compare performance across branches. Identify which locations need the most attention.',
      icon: '🏪',
    },
    {
      title: 'AI Business Insights',
      description: 'Get automated summaries of what\'s happening with your customers and why it matters.',
      icon: '💼',
    },
    {
      title: 'Actionable Recommendations',
      description: 'Receive specific, prioritized recommendations your team can implement immediately.',
      icon: '✅',
    },
    {
      title: 'Indonesian Language Support',
      description: 'Works perfectly with Indonesian language, slang, and informal expressions.',
      icon: '🇮🇩',
    },
  ];

  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Powerful Features</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Everything you need to understand and act on customer feedback.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, idx) => (
            <div key={idx} className="p-6 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">{feature.title}</h3>
              <p className="text-sm text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}