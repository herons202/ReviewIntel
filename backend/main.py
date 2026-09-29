import json
import os
from pathlib import Path
import time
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