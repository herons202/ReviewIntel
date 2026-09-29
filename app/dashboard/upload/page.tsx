'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import Papa from 'papaparse';

interface CSVRow {
  review: string;
  rating: string;
  date: string;
  branch?: string;
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<CSVRow[]>([]);
  const [uploadedCount, setUploadedCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const supabase = createClient();

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      setError('File harus berformat CSV');
      return;
    }

    setFile(selectedFile);
    setError('');
    setPreview([]);

    // Parse CSV untuk preview
    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data as CSVRow[];
        setPreview(rows.slice(0, 5)); // Show first 5 rows
      },
      error: (error) => {
        setError(`Error parsing CSV: ${error.message}`);
      },
    });
  };

  // Validate CSV data
  const validateRow = (row: CSVRow): string | null => {
    if (!row.review || row.review.trim() === '') {
      return 'Review text harus tidak kosong';
    }

    const rating = parseInt(row.rating);
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return 'Rating harus angka 1-5';
    }

    // Check date format (YYYY-MM-DD)
    if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
      return 'Date harus format YYYY-MM-DD';
    }

    return null;
  };

  // Handle upload
  const handleUpload = async () => {
    if (!file) {
      setError('Pilih file terlebih dahulu');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Get current user
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setError('Anda harus login');
        setLoading(false);
        return;
      }

      // Parse CSV
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          const rows = results.data as CSVRow[];
          let successCount = 0;
          let errorRows: { row: number; error: string }[] = [];

          // Validate & upload each row
          for (let i = 0; i < rows.length; i++) {
            const row = rows[i];

            // Validate
            const validationError = validateRow(row);
            if (validationError) {
              errorRows.push({ row: i + 1, error: validationError });
              continue;
            }

            // Insert to database
            const { error: insertError } = await supabase
              .from('reviews')
              .insert({
                user_id: session.user.id,
                text: row.review,
                rating: parseInt(row.rating),
                date: new Date(row.date).toISOString(),
                branch: row.branch || null,
              });

            if (insertError) {
              errorRows.push({ row: i + 1, error: insertError.message });
            } else {
              successCount++;
            }
          }

          // Show results
          if (errorRows.length > 0) {
            const errorMsg = errorRows
              .map((e) => `Row ${e.row}: ${e.error}`)
              .join('\n');
            setError(`${successCount} berhasil, ${errorRows.length} error:\n${errorMsg}`);
          } else {
            setUploadedCount(successCount);
            setFile(null);
            setPreview([]);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }
        },
        error: (parseError) => {
          setError(`Error parsing CSV: ${parseError.message}`);
        },
      });
    } catch (err) {
      setError('Error uploading reviews');
    } finally {
      setLoading(false);
    }
  };

  // Handle success redirect
  if (uploadedCount > 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-green-900 mb-2">
            ✅ Upload Berhasil!
          </h2>
          <p className="text-green-700 mb-6">
            {uploadedCount} review berhasil disimpan ke database.
          </p>
          <button
            onClick={() => router.push('/dashboard/reviews')}
            className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition font-semibold"
          >
            Lihat Reviews
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Upload Reviews</h1>
        <p className="text-gray-600">
          Upload CSV file dengan customer reviews untuk dianalisis
        </p>
      </div>

      {/* Upload Area */}
      <div className="bg-white rounded-lg border-2 border-dashed border-blue-300 p-12 text-center mb-8">
        <div className="text-4xl mb-4">📁</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Drag & drop file CSV di sini
        </h3>
        <p className="text-gray-600 mb-6">atau pilih file dari komputer</p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
          id="csv-input"
        />

        <button
          onClick={() => document.getElementById('csv-input')?.click()}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          Pilih File CSV
        </button>

        {file && (
          <p className="text-green-600 mt-4 font-semibold">
            ✅ {file.name} dipilih
          </p>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg mb-8 whitespace-pre-wrap text-sm">
          {error}
        </div>
      )}

      {/* CSV Preview */}
      {preview.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Preview (5 baris pertama)
          </h3>
          <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">
                    Review
                  </th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">
                    Rating
                  </th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">
                    Branch
                  </th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, idx) => (
                  <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-3 max-w-xs truncate">{row.review}</td>
                    <td className="px-4 py-3">{row.rating}</td>
                    <td className="px-4 py-3">{row.date}</td>
                    <td className="px-4 py-3">{row.branch || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CSV Format Guide */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
        <h4 className="font-semibold text-blue-900 mb-3">📋 Format CSV yang Benar:</h4>
        <p className="text-blue-700 text-sm mb-3 font-mono bg-white p-3 rounded">
          review,rating,date,branch
        </p>
        <p className="text-blue-700 text-sm mb-3 font-mono bg-white p-3 rounded">
          "Pelayanannya bagus tapi nunggunya lama",3,2026-01-15,Bandung
        </p>
        <p className="text-blue-700 text-sm">
          ✅ review: text (bisa pakai quotes kalau ada koma)<br/>
          ✅ rating: 1-5<br/>
          ✅ date: YYYY-MM-DD format<br/>
          ✅ branch: nama cabang (opsional)
        </p>
      </div>

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={!file || loading}
        className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Uploading...' : 'Upload Reviews'}
      </button>
    </div>
  );
}