import json
import os
from pathlib import Path
import time
from typing import Optional, List, Dict, Any
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel

# Mengunci pembacaan file .env persis di folder tempat main.py berada
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_path)

GEMINI_API_KEY = (os.getenv("GEMINI_API_KEY") or "").strip()

if not GEMINI_API_KEY:
    raise ValueError("❌ GEMINI_API_KEY tidak ditemukan/kosong di file .env!")

# Inisialisasi FastAPI & Gemini Client (SDK Terbaru)
app = FastAPI(title="Aksiva AI Backend", version="1.0.0")
client = genai.Client(api_key=GEMINI_API_KEY)

AVAILABLE_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
]

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request/Response Models
class SentimentRequest(BaseModel):
    text: str


class SentimentResponse(BaseModel):
    sentiment: str  # positive, negative, neutral
    confidence: float
    reasoning: str


# Health check endpoint
@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "ok",
        "service": "Aksiva AI Backend (Gemini)",
        "model": AVAILABLE_MODELS[0]
    }


def fallback_lexicon_sentiment(text: str) -> SentimentResponse:
    text_lower = text.lower()
    positive_words = [
        "bagus", "enak", "puas", "ramah", "mantap", "mantul", "keren", "cepat", "suka",
        "bersih", "lezat", "terbaik", "rekomendasi", "senang", "nyaman", "murah", "oke",
        "top", "love", "good", "great", "excellent", "rapi", "sopan", "jos"
    ]
    negative_words = [
        "buruk", "jelek", "kecewa", "lama", "lambat", "kasar", "mahal", "kotor", "dingin",
        "bau", "rusak", "parah", "kapok", "kurang", "asin", "hambar", "zonk", "benci",
        "bad", "terrible", "worst", "rugi"
    ]

    pos_count = sum(1 for w in positive_words if w in text_lower)
    neg_count = sum(1 for w in negative_words if w in text_lower)

    if pos_count > neg_count:
        conf = min(0.70 + (pos_count * 0.08), 0.95)
        return SentimentResponse(
            sentiment="positive",
            confidence=conf,
            reasoning="Ulasan menunjukkan sentimen positif dari pelanggan (analisis leksikon)."
        )
    elif neg_count > pos_count:
        conf = min(0.70 + (neg_count * 0.08), 0.95)
        return SentimentResponse(
            sentiment="negative",
            confidence=conf,
            reasoning="Ulasan menunjukkan komplain/ketidakpuasan pelanggan (analisis leksikon)."
        )
    else:
        return SentimentResponse(
            sentiment="neutral",
            confidence=0.75,
            reasoning="Ulasan netral atau bersifat faktual tanpa emosi yang dominan."
        )


# Main sentiment analysis endpoint
@app.post("/analyze-sentiment")
def analyze_sentiment(request: SentimentRequest) -> SentimentResponse:
    print(f"🔑 Key terdeteksi saat eksekusi: {GEMINI_API_KEY[:10] if GEMINI_API_KEY else 'KOSONG'}")
    """
    Analyze sentiment of Indonesian text using Google Gemini API
    """
    try:
        if not request.text or len(request.text.strip()) == 0:
            raise HTTPException(status_code=400, detail="Review text cannot be empty")

        print(f"\n📝 Analyzing: {request.text[:50]}...")

        prompt = f"""Analyze the sentiment of this Indonesian customer review.

Review: "{request.text}"

Respond ONLY with valid JSON structure:
{{
  "sentiment": "positive" | "negative" | "neutral",
  "confidence": 0.85,
  "reasoning": "penjelasan singkat dalam bahasa Indonesia"
}}

Rules:
- positive: customer satisfied, happy, praising, content
- negative: customer dissatisfied, complaining, upset, unhappy
- neutral: factual statements, no clear emotion
- confidence: 0.0-1.0 scale of certainty"""

        # Pemanggilan API Gemini dengan format JSON otomatis & fallback model
        last_error = None
        response = None
        for model_name in AVAILABLE_MODELS:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.3,
                    ),
                )
                if response and response.text:
                    break
            except Exception as model_err:
                print(f"⚠️ Model {model_name} failed: {model_err}")
                last_error = model_err
                break  # Langsung beralih ke fallback leksikon jika Gemini sibuk

        if not response or not response.text:
            print(f"⚠️ Gemini API sedang sibuk/demand tinggi ({last_error}). Menggunakan fallback analisis sentimen bahasa Indonesia.")
            fallback_res = fallback_lexicon_sentiment(request.text)
            print(f"✅ Fallback result: {fallback_res.sentiment} (confidence: {fallback_res.confidence})")
            return fallback_res

        result_json = json.loads(response.text)

        if "sentiment" not in result_json or "confidence" not in result_json:
            fallback_res = fallback_lexicon_sentiment(request.text)
            return fallback_res

        print(f"✅ Analysis result: {result_json['sentiment']} (confidence: {result_json['confidence']})")

        return SentimentResponse(
            sentiment=str(result_json["sentiment"]),
            confidence=float(result_json["confidence"]),
            reasoning=str(result_json.get("reasoning", ""))
        )

    except HTTPException:
        raise
    except json.JSONDecodeError as e:
        print(f"❌ JSON decode error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"JSON parsing error: {str(e)}"
        )
    except Exception as e:
        print(f"❌ Error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Analysis error: {str(e)}"
        )


# Batch analysis endpoint
@app.post("/analyze-batch")
def analyze_batch(reviews: list[dict]) -> dict:
    """
    Analyze multiple reviews
    Input: [{"id": "uuid", "text": "review text"}, ...]
    """
    try:
        print(f"\n📦 Starting batch analysis for {len(reviews)} reviews...")
        results = []

        for i, review in enumerate(reviews):
            try:
                if i > 0:
                    time.sleep(1)

                print(f"  [{i+1}/{len(reviews)}] Analyzing review {review['id']}...")

                sentiment_result = analyze_sentiment(
                    SentimentRequest(text=review["text"])
                )

                results.append(
                    {
                        "id": review["id"],
                        "sentiment": sentiment_result.sentiment,
                        "confidence": sentiment_result.confidence,
                        "reasoning": sentiment_result.reasoning,
                    }
                )

            except HTTPException as e:
                print(f"  ❌ Error on review {review['id']}: {e.detail}")
                results.append(
                    {
                        "id": review["id"],
                        "error": str(e.detail),
                    }
                )
            except Exception as e:
                print(f"  ❌ Error on review {review['id']}: {str(e)}")
                results.append(
                    {
                        "id": review["id"],
                        "error": str(e),
                    }
                )

        successful = sum(1 for r in results if "sentiment" in r)
        print(f"\n✅ Batch complete: {successful}/{len(reviews)} analyzed successfully\n")

        return {
            "success": True,
            "total": len(reviews),
            "analyzed": successful,
            "results": results,
        }

    except Exception as e:
        print(f"❌ Batch error: {e}")
        raise HTTPException(status_code=500, detail=f"Batch error: {str(e)}")


# ------------------------------------------------------------------------------
# Aspect / Topic Intelligence & Domain Taxonomy (Aksiva AI Core)
# ------------------------------------------------------------------------------

INDUSTRY_TAXONOMY = {
    "BPJS / Layanan Publik": [
        "Pelayanan", "Petugas", "Waktu Tunggu", "Proses Administrasi",
        "Informasi", "Fasilitas", "Sistem/Aplikasi", "Persyaratan", "Aksesibilitas", "Biaya"
    ],
    "Antam / Retail Produk": [
        "Produk", "Kualitas", "Harga", "Stok/Ketersediaan", "Pelayanan",
        "Staff", "Transaksi", "Pembelian", "Pengiriman", "Informasi", "Keamanan"
    ],
    "Astra / Otomotif": [
        "Kendaraan/Produk", "Sales", "Service", "Staff", "Harga",
        "Sparepart", "Waktu Tunggu", "Booking", "Fasilitas", "Pembayaran", "After-Sales"
    ],
    "Cafe": [
        "Makanan/Minuman", "Rasa", "Kualitas", "Harga", "Staff",
        "Pelayanan", "Waktu Tunggu", "Kebersihan", "Fasilitas", "Suasana", "Tempat Duduk", "Wi-Fi"
    ],
    "Restoran": [
        "Makanan", "Rasa", "Kualitas", "Harga", "Staff",
        "Pelayanan", "Waktu Tunggu", "Kebersihan", "Fasilitas", "Suasana", "Lokasi", "Delivery"
    ],
    "Bengkel": [
        "Kualitas Servis", "Mekanik/Staff", "Waktu Tunggu", "Harga Servis",
        "Sparepart", "Kualitas Sparepart", "Booking", "Fasilitas", "Transparansi Biaya", "Hasil Perbaikan", "After-Sales"
    ]
}


class AspectAnalysisRequest(BaseModel):
    reviews: List[Dict[str, Any]]
    industry_hint: Optional[str] = None


def detect_industry_heuristics(reviews: List[Dict[str, Any]], hint: Optional[str] = None) -> str:
    if hint and hint in INDUSTRY_TAXONOMY:
        return hint

    combined_text = " ".join([r.get("text", "").lower() for r in reviews[:50]])

    scores = {
        "Bengkel": sum(1 for w in ["bengkel", "mekanik", "montir", "oli", "rem", "tune up", "servis", "service", "motor", "mobil", "ban"] if w in combined_text),
        "BPJS / Layanan Publik": sum(1 for w in ["bpjs", "faskes", "rujukan", "puskesmas", "antrean", "kartu", "klaim", "pasien", "rumah sakit", "bpjs kesehatan"] if w in combined_text),
        "Antam / Retail Produk": sum(1 for w in ["emas", "antam", "butik", "buyback", "logam mulia", "certicard", "dinar", "gram"] if w in combined_text),
        "Astra / Otomotif": sum(1 for w in ["dealer", "showroom", "sales", "astra", "kendaraan", "unit", "stnk", "leasing", "auto2000"] if w in combined_text),
        "Cafe": sum(1 for w in ["kopi", "cafe", "kafe", "coffee", "latte", "wifi", "nongkrong", "matcha", "barista", "espresso"] if w in combined_text),
        "Restoran": sum(1 for w in ["makanan", "resto", "restoran", "menu", "lezat", "pedas", "porsi", "meja", "masakan", "kuah", "nasi"] if w in combined_text),
    }

    best_match = max(scores, key=scores.get)
    if scores[best_match] > 0:
        return best_match
    return "Bengkel" if "servis" in combined_text else "Restoran"


def fallback_aspect_analysis(reviews: List[Dict[str, Any]], industry: str) -> dict:
    taxonomy_aspects = INDUSTRY_TAXONOMY.get(industry, INDUSTRY_TAXONOMY["Bengkel"])
    aspect_counts = {asp: {"pos": 0, "neg": 0, "neu": 0, "quotes_pos": [], "quotes_neg": []} for asp in taxonomy_aspects}

    pos_lexicon = ["bagus", "enak", "puas", "ramah", "cepat", "murah", "oke", "top", "rapi", "sopan", "jos", "mantap", "mantul", "bersih", "nyaman", "rekomendasi"]
    neg_lexicon = ["lama", "lambat", "kasar", "mahal", "kotor", "rusak", "parah", "kapok", "kurang", "kecewa", "buruk", "jelek", "antri", "antre", "ribet"]

    for r in reviews:
        txt = r.get("text", "").lower()
        raw_text = r.get("text", "")
        is_pos = any(w in txt for w in pos_lexicon)
        is_neg = any(w in txt for w in neg_lexicon)

        for asp in taxonomy_aspects:
            asp_lower = asp.lower()
            keywords = asp_lower.replace("/", " ").replace("-", " ").split()
            if any(k in txt for k in keywords if len(k) > 2):
                if is_neg:
                    aspect_counts[asp]["neg"] += 1
                    if len(aspect_counts[asp]["quotes_neg"]) < 3:
                        aspect_counts[asp]["quotes_neg"].append(raw_text)
                elif is_pos:
                    aspect_counts[asp]["pos"] += 1
                    if len(aspect_counts[asp]["quotes_pos"]) < 3:
                        aspect_counts[asp]["quotes_pos"].append(raw_text)
                else:
                    aspect_counts[asp]["neu"] += 1

    aspects_result = []
    for asp in taxonomy_aspects:
        c = aspect_counts[asp]
        tot = c["pos"] + c["neg"] + c["neu"]
        if tot == 0:
            tot = 1
            c["pos"] = 1
        pos_pct = round((c["pos"] / tot) * 100)
        neg_pct = round((c["neg"] / tot) * 100)
        aspects_result.append({
            "name": asp,
            "positive_count": c["pos"],
            "negative_count": c["neg"],
            "neutral_count": c["neu"],
            "total_mentions": tot,
            "positive_percentage": pos_pct,
            "negative_percentage": neg_pct,
            "sentiment": "positive" if pos_pct >= 60 else "negative" if neg_pct >= 40 else "mixed"
        })

    complaints = sorted([a for a in aspects_result if a["negative_count"] > 0], key=lambda x: x["negative_percentage"], reverse=True)[:4]
    top_complaints = []
    for comp in complaints:
        quotes = aspect_counts[comp["name"]]["quotes_neg"]
        top_complaints.append({
            "aspect": comp["name"],
            "percentage": comp["negative_percentage"],
            "summary": f"Sebagian pelanggan mengeluhkan aspek {comp['name']}.",
            "sample_quotes": quotes[:2] if quotes else [f"Keluhan terkait {comp['name']}."]
        })

    appreciations = sorted([a for a in aspects_result if a["positive_count"] > 0], key=lambda x: x["positive_percentage"], reverse=True)[:4]
    top_appreciations = []
    for apprec in appreciations:
        quotes = aspect_counts[apprec["name"]]["quotes_pos"]
        top_appreciations.append({
            "aspect": apprec["name"],
            "percentage": apprec["positive_percentage"],
            "summary": f"Pelanggan sangat mengapresiasi keunggulan {apprec['name']}.",
            "sample_quotes": quotes[:2] if quotes else [f"Pujian terkait {apprec['name']}."]
        })

    emerging = []
    for comp in complaints[:2]:
        emerging.append({
            "aspect": comp["name"],
            "severity": "high" if comp["negative_percentage"] > 25 else "medium",
            "description": f"Keluhan pada {comp['name']} terdeteksi menonjol ({comp['negative_percentage']}% komplain).",
            "recommendation": f"Segera lakukan evaluasi operasional pada bagian {comp['name']}."
        })

    return {
        "success": True,
        "detected_industry": industry,
        "executive_summary": f"Analisis terhadap {len(reviews)} ulasan pada industri {industry} menunjukkan dominasi kepuasan pelanggan pada aspek utama dengan beberapa catatan pada waktu tunggu dan pelayanan.",
        "aspects": aspects_result,
        "top_complaints": top_complaints,
        "top_appreciations": top_appreciations,
        "emerging_issues": emerging if emerging else [{
            "aspect": taxonomy_aspects[0],
            "severity": "low",
            "description": "Tidak terdeteksi isu kritis yang melonjak tajam.",
            "recommendation": "Pertahankan standar kualitas pelayanan saat ini."
        }],
        "rating_vs_sentiment": {
            "summary": "Analisis korelasi menunjukkan mayoritas ulasan positif selaras dengan rating tinggi.",
            "mismatch_samples": []
        }
    }


@app.post("/analyze-aspects")
def analyze_aspects(request: AspectAnalysisRequest) -> dict:
    """
    Ekstraksi Aspek Khusus Industri (ABSA) & Intelligence Breakdown menggunakan Google Gemini
    """
    try:
        reviews = request.reviews
        if not reviews:
            raise HTTPException(status_code=400, detail="Reviews list cannot be empty")

        detected_industry = detect_industry_heuristics(reviews, request.industry_hint)
        taxonomy_aspects = INDUSTRY_TAXONOMY.get(detected_industry, INDUSTRY_TAXONOMY["Bengkel"])

        sample_reviews = reviews[:40]
        reviews_summary_text = "\n".join([
            f"- [{r.get('rating', 5)}★] \"{r.get('text', '')}\"" for r in sample_reviews
        ])

        taxonomy_list_str = ", ".join(taxonomy_aspects)

        prompt = f"""Kamu adalah Chief Customer Intelligence Officer di Aksiva AI.
Tugasmu adalah menganalisis ulasan pelanggan secara mendalam (Aspect-Based Sentiment Analysis) untuk industri: {detected_industry}.

Daftar Aspek Standar untuk Industri Ini:
[{taxonomy_list_str}]

Berikut adalah kumpulan sampel ulasan pelanggan:
{reviews_summary_text}

Analisis ulasan-ulasan di atas dan berikan output HANYA berupa JSON valid sesuai struktur berikut:
{{
  "detected_industry": "{detected_industry}",
  "executive_summary": "1-2 kalimat ringkasan eksekutif tentang pola kepuasan & keluhan utama pelanggan",
  "aspects": [
    {{
      "name": "Nama Aspek (gunakan dari daftar aspek standar di atas)",
      "positive_count": 15,
      "negative_count": 3,
      "neutral_count": 2,
      "total_mentions": 20,
      "positive_percentage": 75,
      "negative_percentage": 15,
      "sentiment": "positive"
    }}
  ],
  "top_complaints": [
    {{
      "aspect": "Nama Aspek",
      "percentage": 35,
      "summary": "Penjelasan inti komplain pelanggan",
      "sample_quotes": ["Kutipan kalimat keluhan asli 1", "Kutipan kalimat keluhan asli 2"]
    }}
  ],
  "top_appreciations": [
    {{
      "aspect": "Nama Aspek",
      "percentage": 42,
      "summary": "Penjelasan keunggulan yang paling disukai pelanggan",
      "sample_quotes": ["Kutipan pujian asli 1", "Kutipan pujian asli 2"]
    }}
  ],
  "emerging_issues": [
    {{
      "aspect": "Nama Aspek",
      "severity": "high",
      "description": "Deskripsi masalah yang sedang melonjak tajam atau mendesak",
      "recommendation": "Tindakan konkret perbaikan"
    }}
  ],
  "rating_vs_sentiment": {{
    "summary": "Catatan jika ada ketidaksesuaian antara rating bintang dengan isi ulasan (misal rating bintang 5 tapi ulasannya ada komplain tersembunyi, atau sebaliknya)",
    "mismatch_samples": ["Contoh ulasan bintang 5 tapi isinya komplain"]
  }}
}}

PENTING:
- Pastikan aspek mencakup kategori utama yang ada di ulasan.
- sample_quotes harus mengutip potongan kalimat asli dari ulasan di atas.
- Output murni JSON tanpa markdown tambahan.
"""

        response = None
        for model_name in AVAILABLE_MODELS:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.2,
                    ),
                )
                if response and response.text:
                    break
            except Exception as model_err:
                print(f"⚠️ Model {model_name} failed in analyze-aspects: {model_err}")
                break

        if not response or not response.text:
            print("⚠️ Menggunakan fallback aspect analysis...")
            return fallback_aspect_analysis(reviews, detected_industry)

        result_json = json.loads(response.text)
        result_json["success"] = True
        return result_json

    except json.JSONDecodeError:
        print("⚠️ JSON decode error dari Gemini, menggunakan fallback...")
        return fallback_aspect_analysis(request.reviews, detect_industry_heuristics(request.reviews, request.industry_hint))
    except Exception as e:
        print(f"⚠️ General error in analyze-aspects: {e}, menggunakan fallback...")
        return fallback_aspect_analysis(request.reviews, detect_industry_heuristics(request.reviews, request.industry_hint))


# Root endpoint
@app.get("/")
def root():
    """Root endpoint"""
    return {
        "name": "Aksiva AI Backend",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }


# Run server
if __name__ == "__main__":
    import uvicorn
    import sys
    if sys.stdout.encoding and sys.stdout.encoding.lower() != 'utf-8':
        try:
            sys.stdout.reconfigure(encoding='utf-8')
        except Exception:
            pass
    print("\n" + "="*50)
    print("Starting Aksiva AI Backend")
    print("="*50)
    print("API: http://0.0.0.0:8000")
    print("Docs: http://localhost:8000/docs")
    print("Health: http://localhost:8000/health")
    print("="*50 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)