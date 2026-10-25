import {
  Smile,
  Tag,
  BarChart2,
  TrendingUp,
  Building2,
  Briefcase,
  CheckCircle2,
  Languages,
} from 'lucide-react';

export function FeaturesSection() {
  const features = [
    {
      title: 'Klasifikasi Sentimen Cerdas',
      description: 'Klasifikasi otomatis ulasan menjadi Positif, Negatif, atau Netral dengan akurasi tinggi.',
      icon: Smile,
      color: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    },
    {
      title: 'Ekstraksi Topik Otomatis',
      description: 'Deteksi topik yang diperbincangkan pelanggan: pelayanan, harga, kualitas, atau antrean.',
      icon: Tag,
      color: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    },
    {
      title: 'Aspect-Based Sentiment (ABSA)',
      description: 'Pelanggan memuji rasa makanan namun mengeluhkan parkir? Sistem membedah kepuasan per aspek detail.',
      icon: BarChart2,
      color: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
    },
    {
      title: 'Analisis Tren Waktu',
      description: 'Pantau peningkatan atau penurunan reputasi secara kronologis untuk mendeteksi tren dini.',
      icon: TrendingUp,
      color: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    },
    {
      title: 'Komparasi Multi-Cabang',
      description: 'Bandingkan skor kepuasan antar outlet fisik. Temukan cabang mana yang membutuhkan supervisi.',
      icon: Building2,
      color: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
    },
    {
      title: 'AI Executive Insights',
      description: 'Rangkuman naratif otomatis untuk jajaran direksi tanpa harus membaca ulasan satu per satu.',
      icon: Briefcase,
      color: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
    },
    {
      title: 'Rekomendasi Terarah',
      description: 'Tindakan konkrit dengan estimasi dampak untuk meningkatkan loyalitas konsumen dan mencegah churn.',
      icon: CheckCircle2,
      color: 'bg-teal-500/10 text-teal-400 border border-teal-500/20',
    },
    {
      title: 'Dukungan Bahasa Indonesia & Slang',
      description: 'Memahami bahasa gaul, singkatan, dan konteks ulasan informal konsumen di Indonesia.',
      icon: Languages,
      color: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
    },
  ];

  return (
    <section id="features" className="py-20 bg-slate-900 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            Fitur Intelijen Reputasi Lengkap
          </h2>
          <p className="text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Semua modul yang dibutuhkan manajemen untuk mengawasi dan meningkatkan standar kepuasan pelanggan.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={idx}
                className="p-6 bg-slate-950 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all"
              >
                <div className={`w-11 h-11 rounded-xl ${feature.color} flex items-center justify-center mb-4`}>
                  <Icon className="w-5 h-5 stroke-[1.8]" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
