'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  Cpu,
  Database,
  Bell,
  ShieldCheck,
  Building2,
  Trash2,
  Save,
  CheckCircle2,
  Sliders,
  Key,
  RefreshCw,
  AlertTriangle,
  Info,
  Sun,
  Moon,
} from 'lucide-react';

export default function SettingsPage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [brandName, setBrandName] = useState('PT Antam Tbk - Logam Mulia');
  const [industry, setIndustry] = useState('Retail Logam Mulia & Perhiasan');
  const [alertThreshold, setAlertThreshold] = useState(10);
  const [selectedModel, setSelectedModel] = useState('gemini-1.5-flash');
  const [dailyDigest, setDailyDigest] = useState(true);
  const [slackWebhook, setSlackWebhook] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('aksiva_theme') as 'dark' | 'light' | null;
      if (savedTheme) {
        setTheme(savedTheme);
      }

      const handleThemeSync = () => {
        const current = localStorage.getItem('aksiva_theme') as 'dark' | 'light' | null;
        setTheme(current === 'light' ? 'light' : 'dark');
      };
      window.addEventListener('aksiva-theme-change', handleThemeSync);

      const savedConfig = localStorage.getItem('aksiva_system_settings');
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        if (parsed.brandName) setBrandName(parsed.brandName);
        if (parsed.industry) setIndustry(parsed.industry);
        if (parsed.alertThreshold) setAlertThreshold(parsed.alertThreshold);
        if (parsed.selectedModel) setSelectedModel(parsed.selectedModel);
        if (parsed.slackWebhook) setSlackWebhook(parsed.slackWebhook);
        if (parsed.dailyDigest !== undefined) setDailyDigest(parsed.dailyDigest);
      }

      return () => window.removeEventListener('aksiva-theme-change', handleThemeSync);
    } catch (e) {
      console.warn('Could not read settings from localStorage', e);
    }
  }, []);

  const handleThemeChange = (newTheme: 'dark' | 'light') => {
    setTheme(newTheme);
    localStorage.setItem('aksiva_theme', newTheme);
    if (newTheme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
    window.dispatchEvent(new Event('aksiva-theme-change'));
  };

  const handleSave = () => {
    try {
      const config = {
        brandName,
        industry,
        alertThreshold,
        selectedModel,
        slackWebhook,
        dailyDigest,
      };
      localStorage.setItem('aksiva_system_settings', JSON.stringify(config));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.warn('Failed saving settings', e);
    }
  };

  const handleResetData = () => {
    try {
      localStorage.removeItem('aksiva_local_reviews');
      localStorage.removeItem('aksiva_recommendations_v1');
      setShowResetModal(false);
      window.location.reload();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-blue-400 bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-800/60 flex items-center gap-1.5">
              <Settings className="w-3 h-3 text-blue-400" />
              <span>Sistem & Preferensi</span>
            </span>
            <span className="text-slate-700">•</span>
            <span className="text-xs text-slate-400 font-semibold">Konfigurasi Cockpit</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Pengaturan Intelegensi & Profil Organisasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Kelola model AI, parameter ambang batas alert krisis reputasi, dan integrasi data ulasan.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          {savedSuccess ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>Tersimpan!</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </>
          )}
        </button>
      </div>

      {/* Success Notification Banner */}
      {savedSuccess && (
        <div className="bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 p-4 rounded-2xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Pengaturan sistem dan preferensi integrasi berhasil disimpan secara lokal.</span>
        </div>
      )}

      {/* Grid Settings Panels */}
      <div className="space-y-6">
        {/* Panel 0: Tema & Tampilan Antarmuka */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <Sun className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-white">Preferensi Tema & Tampilan</h2>
              <p className="text-xs text-slate-400">
                Pilih skema pencahayaan tampilan antarmuka: Mode Gelap (Dark Mode) atau Mode Cerah (Light Mode).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleThemeChange('dark')}
              className={`p-4 rounded-xl border text-left transition flex items-start gap-3 cursor-pointer ${
                theme === 'dark'
                  ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                <Moon className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Mode Gelap (Dark Mode)</span>
                  {theme === 'dark' && (
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Nuansa cockpit malam yang elegan, kontras tinggi, dan nyaman untuk penggunaan jangka panjang.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleThemeChange('light')}
              className={`p-4 rounded-xl border text-left transition flex items-start gap-3 cursor-pointer ${
                theme === 'light'
                  ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-blue-400 shrink-0">
                <Sun className="w-5 h-5 text-amber-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Mode Cerah (Light Mode)</span>
                  {theme === 'light' && (
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Tampilan bersih, cerah, dan tajam untuk lingkungan dengan pencahayaan terang atau presentasi.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Panel 1: Profil Brand & Industri */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <Building2 className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-white">Profil Brand & Unit Usaha</h2>
              <p className="text-xs text-slate-400">
                Nama entitas dan konteks industri yang menjadi panduan klasifikasi sentimen AI.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Nama Brand / Entitas
              </label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Klasifikasi Sektor Industri
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="Retail Logam Mulia & Perhiasan">Retail Logam Mulia & Perhiasan</option>
                <option value="Perbankan & Financial Technology">Perbankan & Financial Technology</option>
                <option value="Hospitality, Hotel & Restoran">Hospitality, Hotel & Restoran</option>
                <option value="E-Commerce & Logistik">E-Commerce & Logistik</option>
                <option value="Kesehatan & Farmasi">Kesehatan & Farmasi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Panel 2: Konfigurasi AI Engine & Telemetri */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <Cpu className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-white">AI Engine & NLP Telemetri</h2>
              <p className="text-xs text-slate-400">
                Pilih model kecerdasan buatan untuk analisis aspek ulasan dan ringkasan eksekutif.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Model LLM Aktif
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (Ultra-Cepat & Efisien)</option>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recommended)</option>
                <option value="lexicon-fallback">Hybrid Offline Lexicon (Tanpa Kuota API)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5 flex items-center justify-between">
                <span>Ambang Peringatan Negatif:</span>
                <span className="text-rose-400 font-extrabold">{alertThreshold}%</span>
              </label>
              <input
                type="range"
                min="3"
                max="30"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500 mt-2"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Kirim peringatan jika persentase ulasan negatif melampaui angka ini.
              </p>
            </div>
          </div>

          {/* Telemetry Status Card */}
          <div className="bg-slate-950 text-slate-300 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <div>
                <span className="font-bold text-white">Backend Python FastAPI:</span>{' '}
                <span className="text-slate-400">localhost:8000 (Operational)</span>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded-md self-start sm:self-auto">
              Auto-Failover Aktif
            </span>
          </div>
        </div>

        {/* Panel 3: Notifikasi & Webhook Alert */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <Bell className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-white">Integrasi Webhook & Alert Tim</h2>
              <p className="text-xs text-slate-400">
                Hubungkan kanal komunikasi tim internal untuk update eskalasi ulasan kritis.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Slack / Discord Webhook URL (Opsional)
              </label>
              <input
                type="url"
                placeholder="https://hooks.slack.com/services/..."
                value={slackWebhook}
                onChange={(e) => setSlackWebhook(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-950 rounded-xl border border-slate-800">
              <div>
                <span className="text-xs font-bold text-white block">
                  Ringkasan Eksekutif Harian
                </span>
                <span className="text-[11px] text-slate-400">
                  Kirim rekapitulasi reputasi harian otomatis ke dashboard dan email terdaftar.
                </span>
              </div>
              <input
                type="checkbox"
                checked={dailyDigest}
                onChange={(e) => setDailyDigest(e.target.checked)}
                className="w-4 h-4 rounded-md text-blue-600 focus:ring-blue-500 border-slate-700 bg-slate-900 accent-blue-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Panel 4: Pengelolaan Cache & Data Lokal */}
        <div className="bg-slate-900 rounded-2xl border border-rose-900/60 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 text-rose-400">
            <Trash2 className="w-5 h-5" />
            <h2 className="text-base font-bold text-white">Zona Manajemen Data</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Menghapus cache ulasan lokal yang diunggah secara offline dan mengembalikan status matriks rekomendasi ke setelan default awal.
          </p>

          <button
            onClick={() => setShowResetModal(true)}
            className="px-4 py-2 bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-900/70 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Cache Ulasan & Kembalikan Data Demo</span>
          </button>
        </div>
      </div>

      {/* Modal Konfirmasi Reset */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-800 animate-in fade-in zoom-in-95">
            <div className="w-10 h-10 rounded-xl bg-rose-950/60 border border-rose-900/60 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Konfirmasi Reset Cache</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Tindakan ini akan mengosongkan dataset ulasan CSV lokal Anda dan mengembalikan status action plan ke default. Lanjutkan?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleResetData}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
