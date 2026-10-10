# Aksiva AI (ReviewIntel)
> **Platform Analisis Intelijen Reputasi Bisnis & Opini Publik Multi-Channel Berbasis Kecerdasan Buatan (Google Gemini)**

[![Next.js](https://img.shields.io/badge/Next.js-16.3.5-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.13-yellow?logo=python)](https://python.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-3.1_Flash-orange?logo=google)](https://ai.google.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e?logo=supabase)](https://supabase.com/)

---

## 📌 Ringkasan Proyek

**Aksiva AI** adalah solusi kecerdasan buatan (*AI-powered intelligence platform*) untuk memantau, mengelompokkan, dan menganalisis ribuan ulasan pelanggan lintas cabang dan lintas platform (**Google Maps, TikTok, Instagram, Facebook, dan Portal Berita**).

Sistem ini membantu manajemen bisnis, operasional cabang, dan jajaran direksi (C-Level) untuk:
1. **Melihat performa seluruh cabang sekaligus** (*Agregat Semua Cabang*) maupun membedah cabang tertentu.
2. **Mendeteksi isu mendesak & keluhan pelanggan** (*Emerging Issues*) secara instan.
3. **Menganalisis kepuasan per aspek industri (*ABSA*)** seperti kenyamanan kamar, kebersihan, kecepatan check-in, dan keramahan staf.
4. **Mendapatkan rekomendasi strategis C-Level** untuk menjaga reputasi brand dan mencegah *churn* pelanggan ke kompetitor.

Dokumen perancangan proyek lengkap dapat dibaca pada file:  
👉 **[RANCANGAN_PROYEK_AKSIVA_AI.md](./RANCANGAN_PROYEK_AKSIVA_AI.md)**

---

## 🚀 Fitur Utama

* 📊 **Executive Dashboard:** Visualisasi metrik makro, rasio sentimen, dan tren ulasan pelanggan.
* 📁 **Instant CSV Upload Pipeline:** Cukup unggah file ulasan CSV; sistem otomatis melakukan *lexicon auto-tagging* dan penyimpanan database secara instan tanpa tombol tambahan.
* 🔍 **Review Explorer:** Penjelajah ulasan interaktif dengan filter cabang, bintang rating, dan sentimen.
* 🏷️ **Aspect-Based Sentiment Analysis (ABSA):** Deteksi aspek kepuasan spesifik industri dengan taksonomi adaptif (Hotel, Bengkel, Restoran, BPJS, Antam/Retail).
* 🌐 **Multi-Channel Reputation Insights:** Rangkuman narasi percakapan publik di medsos & Google Maps, akar masalah keluhan, serta implikasi reputasi eksekutif.

---

## 🛠️ Arsitektur Teknologi

* **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts.
* **Backend API Gateway (BFF):** Next.js Route Handlers (`app/api/`).
* **AI Intelligence Microservice:** Python 3.13, FastAPI, Uvicorn, Google GenAI SDK (`google-genai`).
* **Model AI:** Google Gemini 3.1 Flash Lite & Gemini 3 Flash dengan failover leksikon Bahasa Indonesia.
* **Database & Autentikasi:** Supabase (Cloud PostgreSQL + Supabase Auth).

---

## 💻 Panduan Menjalankan Sistem Secara Lokal

### 1. Menjalankan Frontend (Next.js)
Pastikan dependensi Node.js telah terpasang:
```bash
npm install
npm run dev
```
Buka peramban di: **`http://localhost:3000`**

### 2. Menjalankan AI Backend (FastAPI)
Buka terminal baru di folder proyek:
```bash
pip install -r backend/requirements.txt
python backend/main.py
```
Backend AI akan aktif di: **`http://localhost:8000`**  
Dokumentasi interaktif Swagger API: **`http://localhost:8000/docs`**

---

## 📄 Dokumen Perancangan Proyek
Untuk penjelasan rinci mengenai:
* Latar Belakang & Tujuan
* Ruang Lingkup Fitur Lengkap
* Alur Kerja Sistem (Flowchart & Mermaid Diagram)
* Entity Relationship Diagram (ERD Database Supabase)
* Konsep Database Lanjutan & AI NLP
* Pembagian Tim & Roadmap

Silakan buka file **[RANCANGAN_PROYEK_AKSIVA_AI.md](./RANCANGAN_PROYEK_AKSIVA_AI.md)**.
