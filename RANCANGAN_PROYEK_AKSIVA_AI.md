# Rancangan Proyek: Aksiva AI (ReviewIntel)
**Platform Analisis Intelijen Reputasi Bisnis & Opini Publik Multi-Channel Berbasis Kecerdasan Buatan (AI)**

---

## 1. Latar Belakang & Ide

Di era digital saat ini, reputasi sebuah bisnis sangat ditentukan oleh ulasan publik (*customer reviews & social feedback*). Pelanggan mengekspresikan kepuasan dan kekecewaan mereka di berbagai platform publik seperti **Google Maps, TikTok, Instagram, Facebook, OTA (Online Travel Agent), hingga portal berita**.

### Permasalahan yang Dihadapi:
1. **Penyebaran Data Ulasan yang Terfragmentasi:** Perusahaan dengan banyak cabang (seperti jaringan hotel, bengkel, retail, restoran, dan layanan publik) kesulitan mengumpulkan dan memantau ratusan hingga ribuan ulasan yang tersebar di berbagai platform.
2. **Keterbatasan Analisis Manual:** Membaca ulasan satu per satu memakan waktu lama, rawan bias, dan tidak mampu mendeteksi pola keluhan kritis (*emerging issues*) secara *real-time*.
3. **Risiko Churn Pelanggan:** Keluhan tersembunyi (misalnya antrean panjang di jam sibuk, ketidaksesuaian harga dengan fasilitas, atau staf yang tidak responsif) sering terlambat ditangani, berakibat pada jatuhnya rating digital dan berpindahnya pelanggan ke kompetitor.

### Solusi — Aksiva AI:
Aksiva AI adalah platform analitik intelijen reputasi bisnis cerdas yang mengotomatisasi pengumpulan, klasifikasi sentimen berbasis aspek (*Aspect-Based Sentiment Analysis*), dan sintesis narasi multi-channel menggunakan **Google Gemini AI**. Aksiva AI mentransformasi data mentah ribuan ulasan menjadi **ringkasan eksekutif, deteksi isu mendesak, dan implikasi reputasi strategis tingkat C-Level / Direksi**.

---

## 2. Tujuan Proyek

1. **Otomasi Analisis Sentimen & Aspek (ABSA):** Mengklasifikasikan sentimen pelanggan (Positif, Netral, Negatif) secara otomatis beserta aspek spesifiknya tanpa perlu penandaan manual berulang.
2. **Sintesis Narasi Reputasi Multi-Channel:** Merangkum topik pembicaraan nyata di Google Maps, TikTok, Instagram, dan media berita menjadi narasi makro yang mudah dipahami manajemen.
3. **Analisis Agregat Multi-Cabang (*Bird's-Eye View*):** Memberikan kemampuan bagi manajemen puncak untuk melihat performa seluruh cabang sekaligus (**"Semua Cabang"**) maupun melakukan *drill-down* mendalam ke cabang spesifik.
4. **Menerapkan Arsitektur Modern & Resilien:** Menggabungkan Next.js 16 (App Router), Supabase (PostgreSQL), dan Python FastAPI dengan sistem *failover cerdas* (Multi-Model AI Gemini + Rule-Based Indonesian Lexicon Engine).

---

## 3. Ruang Lingkup Fitur

### A. Sisi Pengguna / Manajemen Bisnis
1. **Dashboard Utama (Executive Metrics):**
   * Metrik makro: Total Ulasan, Rasio Sentimen Positif, Netral, dan Negatif.
   * Grafik tren sentimen dan visualisasi distribusi kepuasan pelanggan interaktif.
   * Filter dinamis berdasarkan **Cabang** dan **Rentang Waktu**.
2. **Otomasi Upload Dataset (CSV/Excel Pipeline):**
   * Unggah berkas ulasan pelanggan (kolom: tanggal, cabang, rating, teks ulasan, kategori/metadata).
   * Pemrosesan otomatis di latar belakang: parsing instan, deteksi leksikon, penyimpanan aman ke database tanpa klik tombol tambahan.
3. **Manajemen & Penjelajahan Ulasan (Review Explorer):**
   * Tabel ulasan lengkap dengan filter cabang, bintang rating (1★ hingga 5★), dan label sentimen.
   * Pencarian ulasan berbasis kata kunci tertentu.
4. **Analisis Aspek Khusus Industri (ABSA - Aspect-Based Sentiment Analysis):**
   * Deteksi otomatis taksonomi industri (Hotel, Bengkel, Restoran, Retail/Antam, Layanan Publik/BPJS).
   * Breakdown skor kepuasan per aspek (misal pada Hotel: Kamar, Kebersihan, Pelayanan Staff, Check-in, Makanan, Nilai Harga).
   * Ringkasan apresiasi tertinggi (*Top Appreciations*) dan keluhan utama (*Top Complaints*) lengkap dengan kutipan ulasan asli pelanggan.
   * Peringatan isu kritis yang melonjak tajam (*Emerging Issues Alert*).
5. **Intelijen Wawasan Reputasi (Executive Multi-Channel Insights):**
   * Ringkasan makro opini publik lintas platform.
   * Analisis narasi terpisah per channel: Google Maps, Instagram, TikTok, Facebook, dan Portal Berita.
   * Kesimpulan umum pendorong kepuasan dan akar masalah komplain pelanggan.
   * Rekomendasi implikasi reputasi dan kebijakan operasional tingkat Direksi (C-Level).

### B. Sisi Sistem & Kecerdasan Buatan (Backend AI)
1. **Deteksi Taksonomi Industri Adaptif:** Mengidentifikasi jenis industri secara otomatis berdasarkan kueri teks ulasan dan metadata cabang.
2. **Arsitektur Failover Multi-Model Gemini:** Menjamin sistem 100% selalu beroperasi dengan mencoba model secara hierarkis (`gemini-3.1-flash-lite` $\rightarrow$ `gemini-3-flash` $\rightarrow$ Fallback Lexicon Engine) apabila salah satu model mengalami antrean atau limit kuota.
3. **Penghitungan Sentimen Matematis Riil:** Memastikan angka persentase pada narasi AI selaras 100% dengan data agregat ulasan di database.

---

## 4. Alur Kerja Sistem (System Workflow)

```mermaid
flowchart TD
    A[Pengguna Upload File Ulasan CSV] --> B[Browser / PapaParse: Validasi & Parsing Data]
    B --> C[Next.js API Route: Auto-Tagging Sentimen & Metadata]
    C --> D[(Supabase Database: Tabel Reviews)]
    
    D --> E[Pengguna Membuka Dashboard / Analisis / Insight]
    
    subgraph AI Intelligence Pipeline
        E -->|Request Data Ulasan| F[Next.js BFF /api/insights & /api/analysis]
        F -->|Kirim Dataset Terpilih| G[FastAPI Python Microservice :8000]
        G --> H{Deteksi Industri & Sampling Representatif}
        H --> I[Google Gemini AI Engine: Model 3.1 Flash]
        I -->|Sukses| J[Sintesis JSON Narasi Multi-Channel & ABSA]
        I -->|Fallback/Limit| K[Heuristic Indonesian Lexicon & Rule Engine]
        K --> J
    end
    
    J --> L[Frontend Next.js: Render Visualisasi Recharts & Executive Insights]
    L --> M[Manajemen Menerima Rekomendasi Keputusan Strategis C-Level]
```

### Tahapan Detail:
1. **Input:** Pengguna mengunggah dataset CSV ulasan pelanggan dari berbagai cabang.
2. **Ingestion & Storage:** Next.js Route Handler memvalidasi, memberi tag awal sentimen, dan menyimpannya ke Supabase PostgreSQL.
3. **Ekstraksi AI:** Saat halaman Analisis atau Insight dibuka, Next.js meneruskan data ulasan ke FastAPI microservice.
4. **Pemrosesan Cerdas:** FastAPI mendeteksi industri yang relevan, mengambil sampel berimbang (keluhan negatif dan apresiasi positif), lalu mengirimkan prompt terstruktur ke Google Gemini.
5. **Output Eksekutif:** Hasil diolah menjadi visualisasi grafis interaktif, breakdown channel medsos, serta poin-poin kesimpulan dan implikasi reputasi.

---

## 5. Rancangan Database (ERD)

Database menggunakan **PostgreSQL pada Supabase** dengan skema terstruktur sebagai berikut:

```mermaid
erDiagram
    USERS ||--o{ REVIEWS : "mengunggah / memiliki"
    USERS ||--o{ BUSINESS_PROFILES : "mengelola"
    BUSINESS_PROFILES ||--o{ BRANCHES : "memiliki"
    BRANCHES ||--o{ REVIEWS : "menerima ulasan"
    USERS ||--o{ INSIGHT_SNAPSHOTS : "menyimpan riwayat"

    USERS {
        uuid id PK
        string email
        string full_name
        string role
        datetime created_at
    }

    BUSINESS_PROFILES {
        uuid id PK
        uuid user_id FK
        string company_name
        string industry_category
        datetime created_at
    }

    BRANCHES {
        uuid id PK
        uuid business_id FK
        string branch_name
        string city
        string address
        datetime created_at
    }

    REVIEWS {
        uuid id PK
        uuid user_id FK
        string branch
        int rating
        text text
        string sentiment
        float confidence
        string platform
        string room_type
        datetime date
        datetime created_at
    }

    INSIGHT_SNAPSHOTS {
        uuid id PK
        uuid user_id FK
        string branch_filter
        string period_filter
        jsonb overall_summary
        jsonb channels_data
        datetime generated_at
    }
```

### Deskripsi Tabel Utama:
* **`users`:** Menyimpan informasi identitas akun manajemen pengguna (terintegrasi dengan Supabase Auth).
* **`business_profiles` & `branches`:** Menyimpan identitas entitas bisnis serta daftar cabang fisik perusahaan.
* **`reviews`:** Tabel inti penyimpan seluruh ulasan pelanggan, rating (1–5 bintang), platform asal (Google Maps, TikTok, IG, FB), sentimen hasil analisis, dan metadata tanggal.
* **`insight_snapshots`:** Menyimpan *cache* dan riwayat hasil ekstraksi narasi kecerdasan buatan untuk mempercepat waktu *loading*.

---

## 6. Konsep & Pendekatan Teknis yang Diterapkan

| Konsep Teknis | Penerapan di Aksiva AI |
| :--- | :--- |
| **Aspect-Based Sentiment Analysis (ABSA)** | Menganalisis sentimen tidak hanya secara umum, tetapi dibedah per aspek spesifik industri (misal: membedakan antara makanan yang enak vs pelayanan yang lambat). |
| **Adaptive Domain Taxonomy** | Sistem secara otomatis mengidentifikasi karakteristik industri (Hotel, Otomotif, Restoran, dsb.) dan menyesuaikan parameter analisis tanpa konfigurasi manual. |
| **Hybrid Microservice Architecture** | Memisahkan peran UI & Data Gateway (**Next.js BFF**) dengan Mesin Pemrosesan NLP & AI (**FastAPI Python**) demi performa dan efisiensi memori. |
| **Graceful Degradation & High Availability** | Penerapan arsitektur *failover* multi-model AI. Jika kuota model utama habis, sistem otomatis beralih ke model cadangan, dan jika API eksternal terganggu, beralih ke *offline lexicon engine*. |
| **Stratified Balanced Sampling** | Pengambilan sampel representatif yang menjaga proporsi ulasan negatif (komplain) dan positif agar hasil sintesis AI tidak bias. |
| **Row Level Security (RLS)** | Kebijakan keamanan database Supabase untuk memastikan setiap perusahaan hanya dapat mengakses data ulasan miliknya sendiri. |

---

## 7. Arsitektur Teknologi

* **Frontend:** 
  * [Next.js 16](https://nextjs.org/) (React 19, App Router)
  * [TypeScript](https://www.typescriptlang.org/) (Strict Type Safety)
  * [Tailwind CSS v4](https://tailwindcss.com/) (Modern Responsive Styling)
  * [Recharts](https://recharts.org/) (Interactive Data Visualization)
  * [PapaParse](https://www.papaparse.com/) (Client-side Fast CSV Streaming)
* **Backend Gateway (BFF):** 
  * Next.js Route Handlers (`app/api/`)
* **AI Intelligence Microservice:** 
  * [Python 3.13](https://www.python.org/) + [FastAPI](https://fastapi.tiangolo.com/)
  * [Uvicorn](https://www.uvicorn.org/) (High-performance ASGI Server)
  * [Google GenAI SDK](https://ai.google.dev/) (`google-genai`)
  * Model: `gemini-3.1-flash-lite`, `gemini-3-flash`, `gemini-3.8-flash`
* **Database & Auth:** 
  * [Supabase](https://supabase.com/) (Managed Cloud PostgreSQL) + Supabase Auth
* **Version Control & Repository:** 
  * Git & [GitHub](https://github.com/herons202/ReviewIntel)

---

## 8. Pembagian Tim & Tanggung Jawab

| Peran (Role) | Tanggung Jawab Utama |
| :--- | :--- |
| **Project Lead & AI Engineer** | Merancang arsitektur sistem, membuat prompt engineering Gemini, logika deteksi taksonomi industri, dan engine failover di FastAPI. |
| **Fullstack Backend Developer** | Mengelola Next.js API Routes, integrasi Supabase SDK, validasi data, upload pipeline, dan komunikasi antar-service. |
| **Frontend / UI-UX Developer** | Membangun antarmuka Dashboard, halaman Ulasan, visualisasi Recharts, halaman ABSA, dan halaman Executive Insights. |
| **Database & Data Specialist** | Merancang skema tabel Supabase PostgreSQL, indeks performa query, keamanan RLS, dan penyiapan dataset uji (Hotel, Bengkel, Restoran). |
| **QA, Tester & Documentation** | Melakukan pengujian integrasi (E2E), verifikasi akurasi data agregat "Semua Cabang", penyusunan dokumen teknis, dan materi presentasi. |

---

## 9. Rencana Pengembangan (Roadmap)

### Fase 1 — Fondasi & Data Ingestion *(Telah Selesai)*
- Setup arsitektur Next.js 16, Supabase, dan FastAPI.
- Fitur upload dataset CSV otomatis dengan auto-tagging leksikon sentimen.
- Halaman dashboard metrik utama dan tabel penjelajah ulasan.

### Fase 2 — Analisis Aspek & Deteksi Industri *(Telah Selesai)*
- Implementasi taksonomi multi-industri (Hotel, Bengkel, Restoran, BPJS, Antam).
- Fitur *Aspect-Based Sentiment Analysis* (ABSA) dengan kutipan asli ulasan pelanggan.
- Deteksi isu kritis melonjak (*emerging issues alert*).

### Fase 3 — Executive Multi-Channel Insights *(Telah Selesai)*
- Analisis agregat **"Semua Cabang"** dan *drill-down* per-cabang.
- Breakdown sentimen dan narasi multi-channel (Google Maps, TikTok, Instagram, Facebook).
- Sintesis rekomendasi strategis C-Level dan implikasi reputasi brand.

### Fase 4 — Integrasi API Langsung & Otomasi Lanjutan *(Roadmap Masa Depan)*
- Integrasi langsung API Google Business Profile (Google Maps) dan Social Media Graph API (Instagram & TikTok) sehingga sistem menarik data otomatis tanpa upload file manual.
- Sistem notifikasi peringatan dini via WhatsApp / Email saat terjadi lonjakan komplain negatif.
- Modul Rekomendasi Tindakan Otomatis (*Actionable Prescriptive Recommendations*).
