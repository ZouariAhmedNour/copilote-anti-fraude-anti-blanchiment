# ── Stage 1: Build ───────────────────────────────────────────────────────────
FROM python:3.11-slim AS base

WORKDIR /app

# System dependencies for OpenCV / image processing
RUN apt-get update && apt-get install -y --no-install-recommends \
        libglib2.0-0 \
        libsm6 \
        libxext6 \
        libxrender-dev \
        libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies (torch + easyocr = large, cached in Docker layer)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ── Stage 2: App ─────────────────────────────────────────────────────────────
COPY . .

# EasyOCR stores downloaded models in ~/.EasyOCR/model
# We mount a Docker volume there so models persist across container restarts
ENV EASYOCR_MODULE_PATH=/root/.EasyOCR

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
