export function ProblemSection() {
  const problems = [
    {
      title: 'Time-Consuming',
      description: 'Manually reading and analyzing thousands of reviews is slow and inefficient.',
      icon: '⏱️',
    },
    {
      title: 'Difficult to Scale',
      description: 'As your business grows, manual analysis becomes impossible to maintain.',
      icon: '📊',
    },
    {
      title: 'Easy to Miss Patterns',
      description: 'Important customer trends and issues get buried in unstructured feedback.',
      icon: '🔍',
    },
    {
      title: 'Hard to Act On',
      description: 'Without structured insights, turning feedback into action is unclear.',
      icon: '🎯',
    },
  ];

  return (
    <section id="problem" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">The Problem</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Companies receive thousands of customer reviews, but analyzing them manually is slow, unreliable, and doesn't scale.
          </p>
        </div>

        {/* Problem Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {problems.map((problem, idx) => (
            <div key={idx} className="p-6 border border-gray-200 rounded-lg hover:border-blue-300 transition">
              <div className="text-4xl mb-4">{problem.icon}</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">{problem.title}</h3>
              <p className="text-gray-600">{problem.description}</p>
            </div>
          ))}
        </div>

        {/* Impact Statement */}
        <div className="mt-16 p-8 bg-red-50 border-l-4 border-red-500 rounded">
          <h3 className="text-lg font-semibold text-red-900 mb-2">The Cost of Not Acting</h3>
          <p className="text-red-700">
            Companies that don't understand customer feedback miss critical issues, lose loyal customers, and damage their reputation. Without timely action, one negative trend can cost thousands in lost revenue.
          </p>
        </div>
      </div>
    </section>
  );
}