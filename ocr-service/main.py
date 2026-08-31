"""
main.py — FastAPI OCR Microservice for Tunisian CIN Card Detection.

Endpoint:
  POST /ocr/cin
    - Accepts: multipart/form-data with field `file` (image/pdf)
    - Returns: CinOcrResponse JSON

Health:
  GET /health -> {"status": "ok"}
"""
import io
import time
import logging
import easyocr
import numpy as np
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

from models.schemas import CinOcrResponse
from services.cin_parser import parse_cin_text

# ── Logging ─────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(name)s  %(message)s")
logger = logging.getLogger("ocr-service")

# ── Global EasyOCR readers (loaded once at startup) ───────────────────────────
# EasyOCR requires separate reader instances for Arabic script vs Latin script.
ocr_reader_ar: easyocr.Reader | None = None
ocr_reader_fr: easyocr.Reader | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load EasyOCR models at startup (cached in volume)."""
    global ocr_reader_ar, ocr_reader_fr
    logger.info("Loading EasyOCR Arabic + French models…")
    ocr_reader_ar = easyocr.Reader(
        lang_list=["ar", "en"],
        gpu=False,
        verbose=False,
    )
    ocr_reader_fr = easyocr.Reader(
        lang_list=["fr", "en"],
        gpu=False,
        verbose=False,
    )
    logger.info("EasyOCR bilingual models loaded successfully.")
    yield
    logger.info("OCR service shutting down.")


# ── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="TrustGuard OCR Service",
    description="Microservice for automatic Tunisian CIN card data extraction (Arabic + French).",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],      # Spring Boot restricts access; allow all at this level
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "ok", "model": "easyocr-bilingual-ar-fr-en"}


@app.post("/ocr/cin", response_model=CinOcrResponse, summary="Extract data from a CIN card image")
async def ocr_cin(file: UploadFile = File(..., description="CIN card image (JPG, PNG, WEBP)")):
    """
    Accepts a CIN card photo (JPG / PNG / WEBP).
    Returns structured identity fields with per-field confidence scores.
    """
    if ocr_reader_ar is None or ocr_reader_fr is None:
        raise HTTPException(status_code=503, detail="OCR models not ready yet. Please retry in a moment.")

    # Validate content type
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/jpg", "application/octet-stream"}
    if file.content_type and file.content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail=f"Format non supporté ({file.content_type}). Veuillez utiliser un fichier JPG, PNG ou WEBP."
        )

    # Validate file size (15 MB max)
    MAX_SIZE = 15 * 1024 * 1024
    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="Le fichier dépasse la limite maximale autorisée de 15 Mo.")

    try:
        start = time.time()

        # Open image with Pillow (ensures valid image, convert to RGB)
        image = Image.open(io.BytesIO(contents)).convert("RGB")

        # Auto-resize large smartphone images to max 1400px (10x faster inference on CPU with high accuracy)
        MAX_DIM = 1400
        w, h = image.size
        if max(w, h) > MAX_DIM:
            scale = MAX_DIM / max(w, h)
            new_w, new_h = int(w * scale), int(h * scale)
            image = image.resize((new_w, new_h), Image.Resampling.LANCZOS)
            logger.info(f"Resized image from {w}x{h} to {new_w}x{new_h} for fast inference")

        img_np = np.array(image)

        # Run EasyOCR Arabic + Latin/French pipelines
        raw_ar = ocr_reader_ar.readtext(img_np, detail=1, paragraph=False)
        raw_fr = ocr_reader_fr.readtext(img_np, detail=1, paragraph=False)

        # Merge extracted text blocks with confidence > 0.15
        extracted_texts = []
        for _, text, conf in raw_ar:
            if conf > 0.15:
                extracted_texts.append(text.strip())
        for _, text, conf in raw_fr:
            if conf > 0.15:
                extracted_texts.append(text.strip())

        raw_text = " \n ".join(extracted_texts)
        logger.info(f"EasyOCR extracted {len(extracted_texts)} text blocks from {file.filename!r}")
        logger.info(f"Raw OCR text:\n---\n{raw_text}\n---")

        # Parse CIN fields from combined text
        result = parse_cin_text(raw_text)

        # Overwrite processing time with total wall-clock time
        result.processingTimeMs = int((time.time() - start) * 1000)
        logger.info(
            f"CIN parsed in {result.processingTimeMs}ms: CIN={result.identityNumber}, "
            f"Name={result.firstName} {result.lastName}, "
            f"DOB={result.dateOfBirth}, "
            f"Confidence={result.overallConfidence:.2%}"
        )
        return result

    except HTTPException:
        raise
    except Exception as exc:
        logger.exception(f"OCR processing failed for {file.filename!r}: {exc}")
        raise HTTPException(status_code=500, detail=f"OCR processing error: {str(exc)}")
