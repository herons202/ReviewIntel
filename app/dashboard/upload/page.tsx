'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import Papa from 'papaparse';
import {
  UploadCloud,
  CheckCircle2,
  BarChart3,
  Search,
  MessageSquareText,
  Database,
  Trash2,
  Sparkles,
  MessageSquare,
  Star,
  Calendar,
  Building2,
  Eye,
  Info,
  Plus,
  RefreshCw,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';

interface ColumnMapping {
  reviewCol: string;
  ratingCol: string; // '' means no rating column (default to 5)
  dateCol: string;   // '' means no date column (default to today)
  branchCol: string; // '' means no branch column (default to null)
}

interface ParsedPreviewRow {
  review: string;
  rating: string;
  date: string;
  branch: string;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ count: number; replaced: boolean } | null>(null);

  // Raw parsed CSV data
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [allRawRows, setAllRawRows] = useState<Record<string, any>[]>([]);
  const [previewRows, setPreviewRows] = useState<ParsedPreviewRow[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    reviewCol: '',
    ratingCol: '',
    dateCol: '',
    branchCol: '',
  });

  const [replaceExisting, setReplaceExisting] = useState(true);
  const [existingCount, setExistingCount] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const supabase = createClient();

  // Fetch current database review count
  const fetchExistingCount = async () => {
    try {
      let count = 0;
      if (typeof window !== 'undefined') {
        const local = localStorage.getItem('aksiva_local_reviews');
        if (local) {
          try {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed)) count = parsed.length;
          } catch {}
        }
      }

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const { count: dbCount, error: countErr } = await supabase
            .from('reviews')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', session.user.id);

          if (!countErr && dbCount !== null && dbCount > 0) {
            count = dbCount;
          }
        }
      } catch {}

      setExistingCount(count);
    } catch (err) {
      console.error('Error fetching count:', err);
      setExistingCount(0);
    }
  };

  useEffect(() => {
    fetchExistingCount();
  }, []);

  // Helper Klasifikasi Sentimen Otomatis (Akurasi Tinggi: Leksikon Indonesia + Bobot Rating)
  const classifySentiment = (text: string, rating: number): 'positive' | 'negative' | 'neutral' => {
    const textLower = text.toLowerCase();

    const positiveWords = [
      'bagus', 'enak', 'puas', 'ramah', 'mantap', 'mantul', 'keren', 'cepat', 'suka',
      'bersih', 'lezat', 'terbaik', 'rekomendasi', 'senang', 'nyaman', 'murah', 'oke',
      'top', 'love', 'good', 'great', 'excellent', 'rapi', 'sopan', 'jos', 'bintang',
      'membantu', 'aman', 'memuaskan', 'juara', 'worth it', 'sesuai', 'sempurna', 'terima kasih',
      'asli', 'berkualitas', 'profesional', 'tanggap', 'lengkap', 'terpercaya', 'berhasil',
      'memuaskan', 'solutif', 'recomended', 'berkualitas'
    ];

    const negativeWords = [
      'buruk', 'jelek', 'kecewa', 'lama', 'lambat', 'kasar', 'mahal', 'kotor', 'dingin',
      'bau', 'rusak', 'parah', 'kapok', 'kurang', 'asin', 'hambar', 'zonk', 'benci',
      'bad', 'terrible', 'worst', 'rugi', 'tipu', 'penipuan', 'palsu', 'lelet', 'ribet',
      'emosi', 'payah', 'nyesel', 'menyesal', 'bohong', 'kehilangan', 'sial', 'antri lama',
      'tidak ramah', 'gak ramah', 'kecewa banget', 'lamban', 'antre', 'mengecewakan', 'susah'
    ];

    // Aturan Tegas: Rating Bintang Menentukan Kategori Sentimen
    if (rating >= 4) {
      return 'positive';
    }
    if (rating <= 2) {
      return 'negative';
    }

    // Untuk rating 3 atau jika rating default: Analisis berbasis leksikon
    let posScore = 0;
    let negScore = 0;

    positiveWords.forEach((word) => {
      if (textLower.includes(word)) posScore++;
    });

    negativeWords.forEach((word) => {
      if (textLower.includes(word)) negScore++;
    });

    if (posScore > negScore) return 'positive';
    if (negScore > posScore) return 'negative';
    return 'neutral';
  };

  // Parsing & deteksi kolom pintar saat file dipilih
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      setError('File harus berformat CSV (.csv)');
      return;
    }

    setFile(selectedFile);

    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          setError('File CSV kosong atau tidak memiliki baris data.');
          return;
        }

        const headers = results.meta.fields || [];
        setCsvHeaders(headers);

        const rawRows = results.data as Record<string, any>[];
        setAllRawRows(rawRows);

        // Auto-detect kolom terbaik
        const autoMap: ColumnMapping = {
          reviewCol: '',
          ratingCol: '',
          dateCol: '',
          branchCol: '',
        };

        const headersLower = headers.map((h) => ({ original: h, lower: h.toLowerCase().trim() }));

        // 1. Deteksi Kolom Review (Wajib)
        const reviewKeywords = [
          'review', 'ulasan', 'komentar', 'comment', 'text', 'isi_ulasan', 'feedback',
          'deskripsi', 'description', 'message', 'pesan', 'keluhan', 'detail'
        ];
        for (const kw of reviewKeywords) {
          const match = headersLower.find((h) => h.lower === kw || h.lower.includes(kw));
          if (match) {
            autoMap.reviewCol = match.original;
            break;
          }
        }
        if (!autoMap.reviewCol && headers.length > 0) {
          // Cari kolom teks terpanjang dari baris pertama jika tidak ada nama kolom eksplisit
          const firstRow = rawRows[0] || {};
          let longestHeader = headers[0];
          let maxLen = 0;
          for (const h of headers) {
            const val = String(firstRow[h] || '');
            if (val.length > maxLen) {
              maxLen = val.length;
              longestHeader = h;
            }
          }
          autoMap.reviewCol = longestHeader;
        }

        // 2. Deteksi Kolom Rating
        const ratingKeywords = ['rating', 'bintang', 'star', 'skor', 'score', 'rate', 'nilai'];
        for (const kw of ratingKeywords) {
          const match = headersLower.find((h) => h.lower === kw || h.lower.includes(kw));
          if (match) {
            autoMap.ratingCol = match.original;
            break;
          }
        }

        // 3. Deteksi Kolom Tanggal
        const dateKeywords = ['date', 'tanggal', 'waktu', 'time', 'created_at', 'posted', 'tgl'];
        for (const kw of dateKeywords) {
          const match = headersLower.find((h) => h.lower === kw || h.lower.includes(kw));
          if (match) {
            autoMap.dateCol = match.original;
            break;
          }
        }

        // 4. Deteksi Kolom Cabang / Lokasi
        const branchKeywords = ['branch', 'cabang', 'outlet', 'lokasi', 'location', 'unit', 'toko', 'store', 'dealer', 'bengkel'];
        for (const kw of branchKeywords) {
          const match = headersLower.find((h) => h.lower === kw || h.lower.includes(kw));
          if (match) {
            autoMap.branchCol = match.original;
            break;
          }
        }

        setMapping(autoMap);
        updatePreview(rawRows, autoMap);
      },
      error: (parseErr) => {
        setError(`Gagal membaca file CSV: ${parseErr.message}`);
      },
    });
  };

  // Perbarui preview saat mapping diubah
  const updatePreview = (rows: Record<string, any>[], map: ColumnMapping) => {
    if (!map.reviewCol) {
      setPreviewRows([]);
      return;
    }

    const first5 = rows.slice(0, 5).map((r) => {
      const reviewText = String(r[map.reviewCol] || '').trim();
      let ratNum = 5;
      if (map.ratingCol && r[map.ratingCol]) {
        const parsed = parseInt(String(r[map.ratingCol]).trim(), 10);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= 5) {
          ratNum = parsed;
        }
      }
      const ratStr = map.ratingCol && r[map.ratingCol] ? `${ratNum} Bintang` : '5 Bintang (Auto)';

      let dateStr = new Date().toISOString().split('T')[0];
      if (map.dateCol && r[map.dateCol]) {
        const rawDate = String(r[map.dateCol]).trim();
        const parsedDate = new Date(rawDate);
        if (!isNaN(parsedDate.getTime())) {
          dateStr = parsedDate.toISOString().split('T')[0];
        }
      }

      let branchStr = '-';
      if (map.branchCol && r[map.branchCol]) {
        branchStr = String(r[map.branchCol]).trim() || '-';
      }

      const sentiment = classifySentiment(reviewText, ratNum);

      return {
        review: reviewText,
        rating: ratStr,
        date: dateStr,
        branch: branchStr,
        sentiment,
      };
    });

    setPreviewRows(first5);
  };

  const handleMappingChange = (key: keyof ColumnMapping, value: string) => {
    const updated = { ...mapping, [key]: value };
    setMapping(updated);
    updatePreview(allRawRows, updated);
  };

  // Bersihkan database (Clear All Reviews)
  const handleClearDatabase = async () => {
    const confirmed = window.confirm(
      'Apakah Anda yakin ingin menghapus seluruh review yang tersimpan di database saat ini? Aksi ini tidak dapat dibatalkan.'
    );
    if (!confirmed) return;

    setClearing(true);
    try {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          await supabase
            .from('reviews')
            .delete()
            .eq('user_id', session.user.id);
        }
      } catch {}

      // Bersihkan juga penyimpanan lokal
      if (typeof window !== 'undefined') {
        localStorage.removeItem('aksiva_local_reviews');
      }

      setExistingCount(0);
      alert('Semua review berhasil dibersihkan dari database.');
    } catch (err: any) {
      alert(err?.message || 'Error saat membersihkan database');
    } finally {
      setClearing(false);
    }
  };

  // Eksekusi Simpan & Tagging Sentimen ke Database
  const handleUpload = async () => {
    if (!file || allRawRows.length === 0) {
      setError('Silakan pilih file CSV terlebih dahulu.');
      return;
    }

    if (!mapping.reviewCol) {
      setError('Pilih minimal 1 kolom ulasan yang berisi teks review pelanggan.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusMessage('Menyiapkan koneksi data ulasan...');

    try {
      let userId = 'user-active';
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user?.id) {
          userId = session.user.id;
        }
      } catch {}

      if (userId === 'user-active' && typeof window !== 'undefined') {
        const authUser = localStorage.getItem('aksiva_auth_user') || localStorage.getItem('aksiva_demo_user');
        if (authUser) {
          try {
            const parsed = JSON.parse(authUser);
            if (parsed.id) userId = parsed.id;
          } catch {}
        }
      }

      // Hapus data lama jika opsi replaceExisting aktif
      if (replaceExisting && existingCount && existingCount > 0) {
        setStatusMessage('Membersihkan dataset lama...');
        try {
          await supabase
            .from('reviews')
            .delete()
            .eq('user_id', userId);
        } catch {}

        if (typeof window !== 'undefined') {
          localStorage.removeItem('aksiva_local_reviews');
        }
      }

      setStatusMessage('Mengklasifikasi sentimen ulasan...');

      const reviewsToInsert = allRawRows
        .map((row) => {
          const rawText = row[mapping.reviewCol];
          if (!rawText) return null;
          const text = String(rawText).trim();
          if (!text || text.length < 2) return null;

          let rating = 5;
          if (mapping.ratingCol && row[mapping.ratingCol]) {
            const parsedRating = parseInt(String(row[mapping.ratingCol]).trim(), 10);
            if (!isNaN(parsedRating) && parsedRating >= 1 && parsedRating <= 5) {
              rating = parsedRating;
            }
          }

          let date = new Date().toISOString().split('T')[0];
          if (mapping.dateCol && row[mapping.dateCol]) {
            const rawDate = String(row[mapping.dateCol]).trim();
            const parsedDate = new Date(rawDate);
            if (!isNaN(parsedDate.getTime())) {
              date = parsedDate.toISOString().split('T')[0];
            }
          }

          let branch: string | null = null;
          if (mapping.branchCol && row[mapping.branchCol]) {
            const b = String(row[mapping.branchCol]).trim();
            if (b) branch = b;
          }

          const sentiment = classifySentiment(text, rating);

          return {
            user_id: userId,
            text,
            rating,
            date,
            branch,
            sentiment,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (reviewsToInsert.length === 0) {
        throw new Error('Tidak ada baris teks ulasan valid yang ditemukan pada kolom yang dipilih.');
      }

      // Simpan ke local storage agar bisa langsung diakses di dashboard
      if (typeof window !== 'undefined') {
        localStorage.setItem('aksiva_local_reviews', JSON.stringify(reviewsToInsert));
      }

      // Coba simpan ke Supabase jika terhubung
      try {
        const BATCH_SIZE = 100;
        const totalBatches = Math.ceil(reviewsToInsert.length / BATCH_SIZE);

        for (let i = 0; i < totalBatches; i++) {
          const currentBatch = reviewsToInsert.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
          setStatusMessage(
            `Menyimpan: ${Math.min((i + 1) * BATCH_SIZE, reviewsToInsert.length)} / ${reviewsToInsert.length} ulasan...`
          );

          await supabase.from('reviews').insert(currentBatch);
        }
      } catch (e) {
        console.warn('Supabase insert bypassed or offline:', e);
      }

      setSuccessInfo({
        count: reviewsToInsert.length,
        replaced: replaceExisting,
      });

      // Reset file input
      setFile(null);
      setAllRawRows([]);
      setPreviewRows([]);
      setCsvHeaders([]);
      if (fileInputRef.current) fileInputRef.current.value = '';

    } catch (err: any) {
      console.error('Upload Error:', err);
      setError(err?.message || 'Error saat mengupload reviews');
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  };

  // Tampilan Sukses Upload
  if (successInfo) {
    return (
      <div className="max-w-2xl mx-auto my-8">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-14 h-14 bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Upload & Analisis Selesai!
          </h2>
          <p className="text-slate-300 text-sm mb-2">
            <strong className="text-white">{successInfo.count} ulasan</strong> telah berhasil disimpan dan <strong className="text-white">seluruh sentimen telah dianalisis otomatis</strong>.
          </p>
          <p className="text-slate-400 text-xs mb-6 max-w-md mx-auto">
            Dashboard, Analisis Aspek, dan Insight Anda sekarang sudah siap dibuka langsung tanpa perlu klik tombol analisis lagi.
          </p>

          <div className="flex flex-wrap gap-2.5 justify-center mt-6">
            <button
              onClick={() => router.push('/dashboard')}
              className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl transition font-semibold text-xs cursor-pointer shadow-xs flex items-center gap-2"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Buka Dashboard</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/analysis')}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl transition font-semibold text-xs cursor-pointer shadow-xs flex items-center gap-2"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Buka Analisis Aspek</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/reviews')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl transition font-semibold text-xs cursor-pointer shadow-xs flex items-center gap-2"
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>Lihat Semua Review</span>
            </button>
            <button
              onClick={() => {
                setSuccessInfo(null);
                fetchExistingCount();
              }}
              className="bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 px-4 py-2.5 rounded-xl transition font-semibold text-xs cursor-pointer shadow-xs"
            >
              Upload Dataset Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Upload Dataset Reviews
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">
          Unggah file CSV ulasan pelanggan dari bengkel, BPJS, Astra, retail, cafe, atau format apa pun.
        </p>
      </div>

      {/* Existing Data Status Banner */}
      {existingCount !== null && (
        <div className="p-4 rounded-xl border bg-slate-900 border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-950/60 text-blue-400 border border-blue-800/60 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">
                  Status Database:
                </span>
                <span className="font-bold text-blue-400 bg-blue-950/70 px-2.5 py-0.5 rounded-full text-xs border border-blue-800/60">
                  {existingCount} reviews tersimpan
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {existingCount > 0
                  ? 'Data ulasan siap dianalisis di Dashboard, Analysis, dan Insight.'
                  : 'Database Anda saat ini bersih (belum ada ulasan).'}
              </p>
            </div>
          </div>

          {existingCount > 0 && (
            <button
              type="button"
              onClick={handleClearDatabase}
              disabled={clearing || loading}
              className="px-3.5 py-2 text-xs font-semibold text-rose-400 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-900/60 rounded-xl transition disabled:opacity-50 whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearing ? 'Membersihkan...' : 'Kosongkan Database'}</span>
            </button>
          )}
        </div>
      )}

      {/* Upload Drag & Drop Area */}
      <div className="bg-slate-900 rounded-2xl border-2 border-dashed border-slate-800 hover:border-blue-500 p-8 text-center transition shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <UploadCloud className="w-6 h-6 stroke-[1.8]" />
        </div>
        <h3 className="text-base font-bold text-white mb-1">
          {file ? file.name : 'Pilih atau Tarik File CSV ke Sini'}
        </h3>
        <p className="text-slate-400 text-xs mb-4">
          Tidak perlu format khusus! Aksiva AI otomatis mencocokkan kolom ulasan Anda
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
          id="csv-input"
        />

        <div className="flex justify-center gap-3">
          <button
            onClick={() => document.getElementById('csv-input')?.click()}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-500 transition font-semibold text-xs cursor-pointer shadow-xs inline-flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{file ? 'Ganti File CSV' : 'Pilih File CSV'}</span>
          </button>
        </div>

        {file && (
          <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-950/60 border border-emerald-800/60 rounded-full text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Siap diproses: {allRawRows.length} baris terdeteksi</span>
            <span className="text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
          </div>
        )}
      </div>

      {/* Interactive Column Mapping Box */}
      {file && csvHeaders.length > 0 && (
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <div className="font-bold text-white flex items-center gap-2 text-sm">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>Pencocokan Kolom Fleksibel</span>
                <span className="text-[10px] bg-blue-950/70 text-blue-400 font-semibold px-2 py-0.5 rounded-full border border-blue-800/60">
                  Otomatis Terdeteksi
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                AI Aksiva telah mendeteksi kolom yang sesuai. Anda bebas mengganti kolom di bawah jika diperlukan:
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {csvHeaders.length} Kolom Ditemukan
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. Kolom Ulasan (Wajib) */}
            <div className="p-3 bg-slate-950 rounded-xl border border-blue-800/60 shadow-xs">
              <label className="block text-[11px] font-bold text-blue-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                <span>Kolom Ulasan <span className="text-rose-400">*</span></span>
              </label>
              <select
                value={mapping.reviewCol}
                onChange={(e) => handleMappingChange('reviewCol', e.target.value)}
                className="w-full text-xs font-semibold text-slate-200 bg-slate-900 border border-blue-700/60 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">Kalimat / teks ulasan pelanggan</p>
            </div>

            {/* 2. Kolom Rating (Opsional) */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-xs">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-400" />
                <span>Kolom Rating</span>
              </label>
              <select
                value={mapping.ratingCol}
                onChange={(e) => handleMappingChange('ratingCol', e.target.value)}
                className="w-full text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value="">-- Tidak Ada (Default 5 Bintang) --</option>
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">Skor bintang 1-5 (opsional)</p>
            </div>

            {/* 3. Kolom Tanggal (Opsional) */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-xs">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Kolom Tanggal</span>
              </label>
              <select
                value={mapping.dateCol}
                onChange={(e) => handleMappingChange('dateCol', e.target.value)}
                className="w-full text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value="">-- Tidak Ada (Default Hari Ini) --</option>
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">Tanggal ulasan (opsional)</p>
            </div>

            {/* 4. Kolom Cabang/Lokasi (Opsional) */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-xs">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span>Kolom Cabang / Unit</span>
              </label>
              <select
                value={mapping.branchCol}
                onChange={(e) => handleMappingChange('branchCol', e.target.value)}
                className="w-full text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value="">-- Tidak Ada (Semua 1 Lokasi) --</option>
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">Outlet, dealer, atau cabang</p>
            </div>
          </div>
        </div>
      )}

      {/* CSV Live Preview */}
      {previewRows.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-blue-400" />
              <span>Preview Data Terpetakan & Analisis Otomatis</span>
            </h3>
            <span className="text-xs text-slate-400 font-medium">
              Total {allRawRows.length} baris ulasan
            </span>
          </div>

          <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-300">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Teks Ulasan (Kolom: {mapping.reviewCol})</th>
                  <th className="px-4 py-2.5 text-center font-semibold whitespace-nowrap">Rating</th>
                  <th className="px-4 py-2.5 text-center font-semibold whitespace-nowrap">Sentimen Otomatis</th>
                  <th className="px-4 py-2.5 text-left font-semibold whitespace-nowrap">Tanggal</th>
                  <th className="px-4 py-2.5 text-left font-semibold whitespace-nowrap">Cabang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition">
                    <td className="px-4 py-2.5 max-w-md truncate text-slate-200 font-medium">
                      {row.review}
                    </td>
                    <td className="px-4 py-2.5 text-center text-amber-400 font-bold whitespace-nowrap">
                      {row.rating}
                    </td>
                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                      {row.sentiment === 'positive' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          <span>Positif</span>
                        </span>
                      )}
                      {row.sentiment === 'negative' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-950/60 text-rose-400 border border-rose-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                          <span>Negatif</span>
                        </span>
                      )}
                      {row.sentiment === 'neutral' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/60 text-amber-400 border border-amber-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                          <span>Netral</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                      {row.branch}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mode Upload Option (Replace vs Append) */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl shadow-xs">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={replaceExisting}
            onChange={(e) => setReplaceExisting(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer bg-slate-950"
          />
          <div>
            <span className="text-xs sm:text-sm font-bold text-white">
              Otomatis ganti ulasan lama (Mode: Dataset Baru)
            </span>
            <p className="text-xs text-slate-400 mt-0.5">
              Direkomendasikan agar dataset tidak menumpuk berkali-kali. Ulasan lama akan dibersihkan sebelum dataset baru disimpan.
            </p>
          </div>
        </label>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-rose-950/40 border border-rose-900/60 text-rose-300 rounded-xl text-xs whitespace-pre-wrap flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Flexible Guide Card */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
        <div className="font-bold text-white mb-1 flex items-center gap-1.5">
          <Info className="w-4 h-4 text-blue-400" />
          <span>Kebebasan Format CSV Aksiva AI</span>
        </div>
        <p className="leading-relaxed">
          Dataset ulasan dari platform apa pun (Google Maps, CRM bengkel internal, Astra, BPJS, e-commerce, atau file Excel yang di-save ke CSV) dapat langsung dianalisis. Aksiva secara cerdas hanya mensyaratkan <strong className="text-slate-200">1 kolom teks ulasan</strong>, sementara kolom rating, tanggal, dan cabang bersifat opsional.
        </p>
      </div>

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={!file || loading || clearing}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl transition font-semibold text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs"
      >
        {loading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>{statusMessage || 'Menyimpan Ulasan...'}</span>
          </>
        ) : (
          <span className="inline-flex items-center gap-2">
            {file ? (
              replaceExisting ? (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Ganti & Simpan Dataset Baru ({allRawRows.length} Ulasan)</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Tambahkan {allRawRows.length} Ulasan ke Dataset (Append)</span>
                </>
              )
            ) : (
              'Pilih File CSV Terlebih Dahulu'
            )}
          </span>
        )}
      </button>
    </div>
  );
}
