import { Clock, Layers, Search, Target, AlertTriangle } from 'lucide-react';

export function ProblemSection() {
  const problems = [
    {
      title: 'Menghabiskan Waktu',
      description: 'Membaca dan merangkum ribuan ulasan pelanggan secara manual sangat lambat, melelahkan, dan tidak efisien.',
      icon: Clock,
      color: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    },
    {
      title: 'Sulit Diskalakan',
      description: 'Ketika cabang dan volume ulasan bertambah, pelaporan manual tidak lagi mampu mengejar kecepatan komplain.',
      icon: Layers,
      color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    },
    {
      title: 'Pola Masalah Tenggelam',
      description: 'Keluhan penting pelanggan sering tersembunyi di balik ribuan teks ulasan yang tidak terstruktur.',
      icon: Search,
      color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    },
    {
      title: 'Sulit Ditindaklanjuti',
      description: 'Tanpa data sentimen per aspek bisnis, manajemen bingung menentukan perbaikan operasional prioritas.',
      icon: Target,
      color: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    },
  ];

  return (
    <section id="problem" className="py-20 bg-slate-900 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 text-rose-400 rounded-full text-xs font-semibold mb-3 border border-rose-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Tantangan Bisnis Nyata</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            Mengapa Analisis Ulasan Manual Merugikan Bisnis?
          </h2>
          <p className="text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Perusahaan menerima ribuan respon di Google Maps dan media sosial setiap hari, namun merangkumnya secara manual menyebabkan respon lambat dan churn pelanggan.
          </p>
        </div>

        {/* Problem Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {problems.map((problem, idx) => {
            const Icon = problem.icon;
            return (
              <div
                key={idx}
                className="p-7 bg-slate-950 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all"
              >
                <div className={`w-12 h-12 rounded-xl ${problem.color} border flex items-center justify-center mb-5`}>
                  <Icon className="w-6 h-6 stroke-[1.8]" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{problem.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{problem.description}</p>
              </div>
            );
          })}
        </div>

        {/* Impact Statement */}
        <div className="mt-12 p-6 sm:p-8 bg-rose-950/30 border border-rose-800/40 rounded-2xl flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-rose-900/50 text-rose-400 flex items-center justify-center shrink-0 border border-rose-700/50">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-rose-200 mb-1">Dampak Keterlambatan Respon</h3>
            <p className="text-xs sm:text-sm text-rose-300/90 leading-relaxed">
              Satu isu buruk yang viral dan tidak terdeteksi sejak awal dapat memangkas reputasi cabang dan menurunkan kepuasan pelanggan hingga puluhan persen. Aksiva AI mencegah hal tersebut dengan deteksi anomali dini.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
