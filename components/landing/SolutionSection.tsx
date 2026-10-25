import { UploadCloud, Sparkles, Lightbulb, CheckCircle2 } from 'lucide-react';

export function SolutionSection() {
  const steps = [
    {
      number: '01',
      title: 'Unggah Dataset Ulasan',
      description: 'Cukup impor ulasan pelanggan dari Google Maps, medsos, atau file CSV dalam hitungan detik.',
      icon: UploadCloud,
    },
    {
      number: '02',
      title: 'Pemrosesan Cerdas Gemini AI',
      description: 'Model Google Gemini secara otomatis mengekstrak sentimen, aspek industri, dan bobot rating ulasan.',
      icon: Sparkles,
    },
    {
      number: '03',
      title: 'Ekstraksi Aspek & Isu',
      description: 'Pahami aspek mana yang paling dipuji (kebersihan, staf) dan mana yang memicu komplain pelanggan.',
      icon: Lightbulb,
    },
    {
      number: '04',
      title: 'Rekomendasi C-Level Nyata',
      description: 'Dapatkan poin tindakan solutif yang diprioritaskan untuk langsung dieksekusi tim operasional Anda.',
      icon: CheckCircle2,
    },
  ];

  return (
    <section id="solution" className="py-20 bg-slate-950 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-xs font-semibold mb-3 border border-blue-500/20">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Alur Kerja Cepat</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            Bagaimana Aksiva AI Bekerja
          </h2>
          <p className="text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Pipeline cerdas yang mengubah ribuan teks ulasan mentah menjadi visualisasi dan strategi bisnis yang jelas.
          </p>
        </div>

        {/* Process Flow */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={idx}
                className="bg-slate-900 p-6 sm:p-7 rounded-2xl border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs font-bold text-blue-400 bg-blue-950/60 px-2.5 py-1 rounded-lg border border-blue-800/60 font-mono">
                      {step.number}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-slate-800 text-slate-400 group-hover:bg-blue-600/20 group-hover:text-blue-400 transition-colors flex items-center justify-center">
                      <Icon className="w-5 h-5 stroke-[1.8]" />
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">{step.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
