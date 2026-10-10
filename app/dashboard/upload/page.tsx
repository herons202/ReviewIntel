'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import Papa from 'papaparse';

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
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) return;

      const { count, error: countErr } = await supabase
        .from('reviews')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.user.id);

      if (!countErr && count !== null) {
        setExistingCount(count);
      }
    } catch (err) {
      console.error('Error fetching count:', err);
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
    // Bintang 4-5 = Positif (Pujian / Kepuasan Pelanggan)
    if (rating >= 4) {
      return 'positive';
    }
    // Bintang 1-2 = Negatif (Keluhan / Kritik Pelanggan)
    if (rating >= 1 && rating <= 2) {
      return 'negative';
    }
    // Bintang 3 = Netral (Objektif / Tidak Memuji & Tidak Menjatuhkan)
    if (rating === 3) {
      return 'neutral';
    }

    // Fallback khusus jika kolom rating tidak tersedia pada data:
    const posCount = positiveWords.filter((w) => textLower.includes(w)).length;
    const negCount = negativeWords.filter((w) => textLower.includes(w)).length;

    if (posCount > negCount) {
      return 'positive';
    }
    if (negCount > posCount) {
      return 'negative';
    }
    return 'neutral';
  };

  // Helper parsing tanggal fleksibel
  const parseFlexibleDate = (val: any): string => {
    if (!val) return new Date().toISOString();
    const str = String(val).trim();
    if (!str) return new Date().toISOString();

    const directDate = new Date(str);
    if (!isNaN(directDate.getTime()) && directDate.getFullYear() > 1990 && directDate.getFullYear() < 2100) {
      return directDate.toISOString();
    }

    // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
    const parts = str.split(/[-/.]/);
    if (parts.length === 3) {
      if (parts[2].length === 4) {
        const d = new Date(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
        if (!isNaN(d.getTime())) return d.toISOString();
      }
      if (parts[0].length === 4) {
        const d = new Date(`${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`);
        if (!isNaN(d.getTime())) return d.toISOString();
      }
    }
    return new Date().toISOString();
  };

  // Helper parsing rating (toleran teks seperti "5 stars", "4/5", "3")
  const parseFlexibleRating = (val: any): number => {
    if (val === null || val === undefined) return 5;
    const str = String(val).trim();
    if (!str) return 5;
    const match = str.match(/[1-5]/);
    if (match) {
      return parseInt(match[0], 10);
    }
    return 5;
  };

  // Smart Column Detection
  const detectColumns = (headers: string[], sampleRows: Record<string, any>[]): ColumnMapping => {
    const reviewCandidates = [
      'review', 'reviews', 'ulasan', 'komentar', 'comment', 'comments',
      'feedback', 'text', 'isi', 'content', 'deskripsi', 'description',
      'critique', 'saran', 'keluhan', 'review_text', 'customer_review',
      'pesan', 'opini', 'catatan', 'keterangan', 'kendala'
    ];
    const ratingCandidates = ['rating', 'ratings', 'bintang', 'star', 'stars', 'score', 'nilai', 'skor', 'rate'];
    const dateCandidates = ['date', 'tanggal', 'time', 'waktu', 'created_at', 'tgl', 'timestamp', 'published_at', 'datetime', 'tgl_ulasan', 'tgl_servis'];
    const branchCandidates = ['branch', 'cabang', 'outlet', 'lokasi', 'location', 'toko', 'unit', 'dealer', 'wilayah', 'posisi', 'store', 'bengkel'];

    const findMatch = (candidates: string[]) => {
      for (const h of headers) {
        const clean = h.trim().toLowerCase();
        if (candidates.some((c) => clean === c || clean.includes(c))) {
          return h;
        }
      }
      return '';
    };

    let reviewCol = findMatch(reviewCandidates);
    const ratingCol = findMatch(ratingCandidates);
    const dateCol = findMatch(dateCandidates);
    const branchCol = findMatch(branchCandidates);

    // Jika nama kolom tidak cocok kata kunci, pilih kolom dengan rata-rata karakter terpanjang
    if (!reviewCol && headers.length > 0) {
      let maxAvgLength = 0;
      let longestCol = headers[0];

      headers.forEach((h) => {
        let totalLen = 0;
        let count = 0;
        sampleRows.forEach((r) => {
          if (r[h] && typeof r[h] === 'string') {
            totalLen += r[h].trim().length;
            count++;
          }
        });
        const avg = count > 0 ? totalLen / count : 0;
        if (avg > maxAvgLength) {
          maxAvgLength = avg;
          longestCol = h;
        }
      });
      reviewCol = longestCol;
    }

    return {
      reviewCol: reviewCol || (headers[0] || ''),
      ratingCol: ratingCol || '',
      dateCol: dateCol || '',
      branchCol: branchCol || '',
    };
  };

  // Generate preview rows based on current mapping
  const buildPreview = (map: ColumnMapping, rows: Record<string, any>[]) => {
    const preview = rows.slice(0, 5).map((r) => {
      const rev = map.reviewCol && r[map.reviewCol] ? String(r[map.reviewCol]).trim() : '(Kosong)';
      const ratNum = map.ratingCol && r[map.ratingCol] ? parseFlexibleRating(r[map.ratingCol]) : 5;
      const ratStr = map.ratingCol && r[map.ratingCol] ? `${ratNum}★` : '5★ (Auto)';
      const dat = map.dateCol && r[map.dateCol] ? String(r[map.dateCol]).trim() : 'Hari ini (Auto)';
      const brn = map.branchCol && r[map.branchCol] ? String(r[map.branchCol]).trim() : 'Semua Lokasi (Auto)';
      const sent = classifySentiment(rev, ratNum);
      return { review: rev, rating: ratStr, date: dat, branch: brn, sentiment: sent };
    });
    setPreviewRows(preview);
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('File harus berformat CSV (.csv)');
      return;
    }

    setFile(selectedFile);
    setError('');
    setPreviewRows([]);
    setSuccessInfo(null);

    // Parse CSV untuk preview & deteksi kolom pintar
    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = (results.data || []) as Record<string, any>[];
        const headers = results.meta.fields || [];

        if (rows.length === 0 || headers.length === 0) {
          setError('File CSV kosong atau tidak memiliki baris data.');
          return;
        }

        setCsvHeaders(headers);
        setAllRawRows(rows);

        const detected = detectColumns(headers, rows.slice(0, 15));
        setMapping(detected);
        buildPreview(detected, rows);
      },
      error: (parseErr) => {
        setError(`Error membaca CSV: ${parseErr.message}`);
      },
    });
  };

  // When user changes mapping manually
  const handleMappingChange = (field: keyof ColumnMapping, value: string) => {
    const updated = { ...mapping, [field]: value };
    setMapping(updated);
    buildPreview(updated, allRawRows);
  };

  // Handle bersihkan database secara manual
  const handleClearDatabase = async () => {
    if (!existingCount || existingCount === 0) return;
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus semua ${existingCount} review dari database? Data yang dihapus tidak dapat dipulihkan.`
    );
    if (!confirmed) return;

    setClearing(true);
    setError('');
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setError('Sesi berakhir, silakan login kembali.');
        return;
      }

      const { error: delError } = await supabase
        .from('reviews')
        .delete()
        .eq('user_id', session.user.id);

      if (delError) {
        setError(`Gagal membersihkan database: ${delError.message}`);
      } else {
        setExistingCount(0);
        alert('✅ Semua review berhasil dibersihkan dari database.');
      }
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan saat menghapus database');
    } finally {
      setClearing(false);
    }
  };

  // Handle upload super fleksibel dengan otomatisasi sentimen
  const handleUpload = async () => {
    if (!file || allRawRows.length === 0) {
      setError('Pilih file CSV terlebih dahulu');
      return;
    }

    if (!mapping.reviewCol) {
      setError('Silakan pilih kolom yang memuat kalimat ulasan pelanggan.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusMessage('Mempersiapkan data ulasan & analisis sentimen...');

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setError('Anda harus login terlebih dahulu');
        setLoading(false);
        return;
      }

      setStatusMessage(`Menganalisis sentimen ${allRawRows.length} ulasan secara otomatis...`);

      const validRows: {
        user_id: string;
        text: string;
        rating: number;
        date: string;
        branch: string | null;
        sentiment: 'positive' | 'negative' | 'neutral';
      }[] = [];

      for (let i = 0; i < allRawRows.length; i++) {
        const row = allRawRows[i];
        const rawText = row[mapping.reviewCol];
        const cleanText = rawText ? String(rawText).trim() : '';

        // Hanya skip jika teks ulasan benar-benar kosong
        if (!cleanText) continue;

        // Rating: ambil jika ada kolom rating, jika tidak ada default ke 5
        let ratingNum = 5;
        if (mapping.ratingCol && row[mapping.ratingCol] !== undefined) {
          ratingNum = parseFlexibleRating(row[mapping.ratingCol]);
        }

        // Tanggal: ambil jika ada, default ke hari ini
        let dateIso = new Date().toISOString();
        if (mapping.dateCol && row[mapping.dateCol]) {
          dateIso = parseFlexibleDate(row[mapping.dateCol]);
        }

        // Cabang: ambil jika ada
        let branchVal: string | null = null;
        if (mapping.branchCol && row[mapping.branchCol]) {
          const b = String(row[mapping.branchCol]).trim();
          if (b) branchVal = b;
        }

        // Klasifikasi sentimen instan
        const assignedSentiment = classifySentiment(cleanText, ratingNum);

        validRows.push({
          user_id: session.user.id,
          text: cleanText,
          rating: ratingNum,
          date: dateIso,
          branch: branchVal,
          sentiment: assignedSentiment,
        });
      }

      if (validRows.length === 0) {
        setError(`Tidak ditemukan ulasan yang valid pada kolom "${mapping.reviewCol}". Pastikan kolom yang dipilih berisi kalimat ulasan.`);
        setLoading(false);
        return;
      }

      // Jika opsi ganti dataset aktif, bersihkan ulasan lama
      if (replaceExisting) {
        setStatusMessage('Menghapus dataset lama agar data tidak menumpuk...');
        const { error: deleteError } = await supabase
          .from('reviews')
          .delete()
          .eq('user_id', session.user.id);

        if (deleteError) {
          setError(`Gagal membersihkan dataset lama: ${deleteError.message}`);
          setLoading(false);
          return;
        }
      }

      // Batch insert untuk efisiensi
      setStatusMessage(`Menyimpan ${validRows.length} ulasan lengkap dengan sentimen ke database...`);
      const BATCH_SIZE = 100;
      for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
        const chunk = validRows.slice(i, i + BATCH_SIZE);
        const { error: insertError } = await supabase
          .from('reviews')
          .insert(chunk);

        if (insertError) {
          throw new Error(`Gagal menyimpan ke database: ${insertError.message}`);
        }
      }

      setSuccessInfo({ count: validRows.length, replaced: replaceExisting });
      setFile(null);
      setAllRawRows([]);
      setCsvHeaders([]);
      setPreviewRows([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchExistingCount();
    } catch (err: any) {
      console.error(err);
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
        <div className="bg-green-50/80 border border-green-200 rounded-2xl p-8 text-center shadow-xs">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
            🎉
          </div>
          <h2 className="text-2xl font-bold text-green-950 mb-2">
            Upload & Analisis Selesai!
          </h2>
          <p className="text-green-800 text-sm mb-2">
            <strong>{successInfo.count} ulasan</strong> telah berhasil disimpan dan <strong>seluruh sentimen telah dianalisis otomatis</strong>.
          </p>
          <p className="text-green-600 text-xs mb-6">
            Dashboard, Analisis Aspek, dan Insight Anda sekarang sudah siap dibuka langsung tanpa perlu klik tombol analisis lagi!
          </p>

          <div className="flex flex-wrap gap-3 justify-center mt-6">
            <button
              onClick={() => router.push('/dashboard')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl transition font-semibold text-sm cursor-pointer shadow-xs flex items-center gap-2"
            >
              <span>📊</span>
              <span>Buka Dashboard</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/analysis')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl transition font-semibold text-sm cursor-pointer shadow-xs flex items-center gap-2"
            >
              <span>🔍</span>
              <span>Buka Analisis Aspek</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/reviews')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl transition font-semibold text-sm cursor-pointer shadow-xs flex items-center gap-2"
            >
              <span>📋</span>
              <span>Lihat Semua Review</span>
            </button>
            <button
              onClick={() => {
                setSuccessInfo(null);
                fetchExistingCount();
              }}
              className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2.5 rounded-xl transition font-semibold text-sm cursor-pointer shadow-2xs"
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
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Upload Dataset Reviews
        </h1>
        <p className="text-gray-500 text-xs sm:text-sm mt-1">
          Unggah file CSV ulasan pelanggan dari bengkel, BPJS, Astra, retail, cafe, atau format apa pun.
        </p>
      </div>

      {/* Existing Data Status Banner */}
      {existingCount !== null && (
        <div className="p-4 rounded-xl border bg-slate-50 border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">
                📊 Status Database:
              </span>
              <span className="font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full text-xs border border-blue-200">
                {existingCount} reviews tersimpan
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {existingCount > 0
                ? 'Data ulasan siap dianalisis di Dashboard, Analysis, dan Insight.'
                : 'Database Anda saat ini bersih (belum ada ulasan).'}
            </p>
          </div>

          {existingCount > 0 && (
            <button
              type="button"
              onClick={handleClearDatabase}
              disabled={clearing || loading}
              className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition disabled:opacity-50 whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
            >
              <span>🗑️</span>
              <span>{clearing ? 'Membersihkan...' : 'Kosongkan Database'}</span>
            </button>
          )}
        </div>
      )}

      {/* Upload Drag & Drop Area */}
      <div className="bg-white rounded-2xl border-2 border-dashed border-blue-300 p-8 text-center hover:border-blue-500 transition shadow-2xs">
        <div className="text-4xl mb-2">📁</div>
        <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
          {file ? file.name : 'Pilih atau Tarik File CSV ke Sini'}
        </h3>
        <p className="text-gray-500 text-xs mb-4">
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
            className="bg-blue-600 text-white px-6 py-2.5 rounded-xl hover:bg-blue-700 transition font-bold text-sm cursor-pointer shadow-xs"
          >
            {file ? 'Ganti File CSV' : 'Pilih File CSV'}
          </button>
        </div>

        {file && (
          <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1 bg-green-50 border border-green-200 rounded-full text-green-700 text-xs font-semibold">
            <span>✅ Siap diproses: {allRawRows.length} baris terdeteksi</span>
            <span className="text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
          </div>
        )}
      </div>

      {/* Interactive Column Mapping Box */}
      {file && csvHeaders.length > 0 && (
        <div className="p-5 bg-linear-to-br from-blue-50/60 to-indigo-50/40 border border-blue-200 rounded-2xl space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="font-bold text-blue-950 flex items-center gap-2 text-sm">
                <span className="text-base">✨</span>
                <span>Pencocokan Kolom Fleksibel</span>
                <span className="text-[11px] bg-blue-100 text-blue-800 font-semibold px-2 py-0.5 rounded-full">
                  Otomatis Terdeteksi
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-0.5">
                AI Aksiva telah mendeteksi kolom yang sesuai. Anda bebas mengganti kolom di bawah jika diperlukan:
              </p>
            </div>
            <span className="text-xs font-semibold text-gray-500">
              {csvHeaders.length} Kolom Ditemukan
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. Kolom Ulasan (Wajib) */}
            <div className="p-3 bg-white rounded-xl border border-blue-200 shadow-2xs">
              <label className="block text-[11px] font-bold text-blue-900 uppercase tracking-wider mb-1">
                💬 Kolom Ulasan <span className="text-red-500">*</span>
              </label>
              <select
                value={mapping.reviewCol}
                onChange={(e) => handleMappingChange('reviewCol', e.target.value)}
                className="w-full text-xs font-semibold text-gray-800 bg-blue-50/50 border border-blue-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Kalimat / teks ulasan pelanggan</p>
            </div>

            {/* 2. Kolom Rating (Opsional) */}
            <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-2xs">
              <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                ⭐ Kolom Rating
              </label>
              <select
                value={mapping.ratingCol}
                onChange={(e) => handleMappingChange('ratingCol', e.target.value)}
                className="w-full text-xs font-semibold text-gray-800 bg-gray-50 border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value="">-- Tidak Ada (Default 5★) --</option>
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Skor bintang 1-5 (opsional)</p>
            </div>

            {/* 3. Kolom Tanggal (Opsional) */}
            <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-2xs">
              <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                📅 Kolom Tanggal
              </label>
              <select
                value={mapping.dateCol}
                onChange={(e) => handleMappingChange('dateCol', e.target.value)}
                className="w-full text-xs font-semibold text-gray-800 bg-gray-50 border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value="">-- Tidak Ada (Default Hari Ini) --</option>
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Tanggal ulasan (opsional)</p>
            </div>

            {/* 4. Kolom Cabang/Lokasi (Opsional) */}
            <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-2xs">
              <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                🏢 Kolom Cabang / Unit
              </label>
              <select
                value={mapping.branchCol}
                onChange={(e) => handleMappingChange('branchCol', e.target.value)}
                className="w-full text-xs font-semibold text-gray-800 bg-gray-50 border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value="">-- Tidak Ada (Semua 1 Lokasi) --</option>
                {csvHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Outlet, dealer, atau cabang</p>
            </div>
          </div>
        </div>
      )}

      {/* CSV Live Preview */}
      {previewRows.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span>👁️</span>
              <span>Preview Data Terpetakan & Analisis Otomatis</span>
            </h3>
            <span className="text-xs text-gray-500 font-medium">
              Total {allRawRows.length} baris ulasan
            </span>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-2xs">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-700">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Teks Ulasan (Kolom: {mapping.reviewCol})</th>
                  <th className="px-4 py-2.5 text-center font-semibold whitespace-nowrap">Rating</th>
                  <th className="px-4 py-2.5 text-center font-semibold whitespace-nowrap">Sentimen Otomatis</th>
                  <th className="px-4 py-2.5 text-left font-semibold whitespace-nowrap">Tanggal</th>
                  <th className="px-4 py-2.5 text-left font-semibold whitespace-nowrap">Cabang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/80 transition">
                    <td className="px-4 py-2.5 max-w-md truncate text-gray-900 font-medium">
                      {row.review}
                    </td>
                    <td className="px-4 py-2.5 text-center text-amber-600 font-bold whitespace-nowrap">
                      {row.rating}
                    </td>
                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                      {row.sentiment === 'positive' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                          🟢 Positif
                        </span>
                      )}
                      {row.sentiment === 'negative' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                          🔴 Negatif
                        </span>
                      )}
                      {row.sentiment === 'neutral' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                          🟡 Netral
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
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
      <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-2xs">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={replaceExisting}
            onChange={(e) => setReplaceExisting(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
          <div>
            <span className="text-sm font-bold text-gray-900">
              Otomatis ganti ulasan lama (Mode: Dataset Baru)
            </span>
            <p className="text-xs text-gray-500 mt-0.5">
              Direkomendasikan agar dataset tidak menumpuk berkali-kali. Ulasan lama akan dibersihkan sebelum dataset baru disimpan.
            </p>
          </div>
        </label>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs whitespace-pre-wrap">
          {error}
        </div>
      )}

      {/* Flexible Guide Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
        <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
          <span>💡</span> Kebebasan Format CSV Aksiva AI
        </div>
        <p className="leading-relaxed">
          Dataset ulasan dari platform apa pun (Google Maps, CRM bengkel internal, Astra, BPJS, e-commerce, atau file Excel yang di-save ke CSV) dapat langsung dianalisis. Aksiva secara cerdas hanya mensyaratkan <strong>1 kolom teks ulasan</strong>, sementara kolom rating, tanggal, dan cabang bersifat opsional.
        </p>
      </div>

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={!file || loading || clearing}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl transition font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            <span>{statusMessage || 'Menyimpan Ulasan...'}</span>
          </>
        ) : (
          <span>
            {file
              ? replaceExisting
                ? `🚀 Ganti & Simpan Dataset Baru (${allRawRows.length} Ulasan Lengkap)`
                : `➕ Tambahkan ${allRawRows.length} Ulasan ke Dataset (Append)`
              : 'Pilih File CSV Terlebih Dahulu'}
          </span>
        )}
      </button>
    </div>
  );
}