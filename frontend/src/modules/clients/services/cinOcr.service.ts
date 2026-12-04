/**
 * cinOcr.service.ts — CIN OCR pipeline: sends the card image to the backend,
 * which proxies it to the Python FastAPI + EasyOCR microservice.
 *
 * ARCHITECTURE :
 *   Browser -> POST /api/v1/clients/ocr-cin (Spring Boot, JWT secured)
 *           -> POST http://ocr-service:8000/ocr/cin (Python EasyOCR, internal)
 *           <- CinExtractionResult JSON (fields + confidence scores)
 */
import apiClient from '@/api/client'
import { API_ENDPOINTS } from '@/app/config/endpoints'

// ── Types ────────────────────────────────────────────────────────────────────

export interface FieldConfidence {
  field: string
  label: string
  value: string
  confidence: number     // 0.0 → 1.0
}

export interface CinExtractionResult {
  identityNumber?: string
  firstName?: string
  lastName?: string
  dateOfBirth?: string   // ISO: YYYY-MM-DD
  nationality?: string
  address?: string
  overallConfidence: number
  fieldConfidences: FieldConfidence[]
  processingTimeMs: number
}

export type ScanStage = 'PREPROCESSING' | 'OCR_ANALYSIS' | 'ENTITY_EXTRACTION' | 'COMPLETED'

export interface ScanProgress {
  stage: ScanStage
  progressPercent: number
  message: string
}

// ── Validation ───────────────────────────────────────────────────────────────

/**
 * Validates file format and size before sending to the backend.
 * Mirrors backend validation: JPG / PNG / WEBP, max 15 MB.
 */
export function validateCinFile(file: File): { valid: boolean; error?: string } {
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf']
  const fileExt = file.name.split('.').pop()?.toLowerCase() || ''
  const isAllowedExt = allowedExtensions.includes(fileExt)
  const isAllowedMime = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)

  if (!isAllowedExt && !isAllowedMime) {
    return {
      valid: false,
      error: 'Format non supporté. Veuillez importer une image JPG, PNG, WEBP (ou PDF).',
    }
  }
  if (file.size > 15 * 1024 * 1024) {
    return {
      valid: false,
      error: `Le fichier est trop volumineux (${(file.size / (1024 * 1024)).toFixed(1)} Mo). La limite maximale est de 15 Mo.`,
    }
  }
  return { valid: true }
}

// ── Main OCR Function ────────────────────────────────────────────────────────

/**
 * Sends the CIN card image to the backend OCR endpoint.
 * Emits progress notifications at each pipeline stage for the UI.
 *
 * @param file     Image file selected/dropped by the agent.
 * @param onProgress  Optional callback to update a progress bar in the UI.
 */
export async function scanCinDocument(
  file: File,
  onProgress?: (progress: ScanProgress) => void,
): Promise<CinExtractionResult> {
  // Client-side validation (fast fail before any network call)
  const validation = validateCinFile(file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  // Stage 1: UI feedback — preparing upload
  onProgress?.({
    stage: 'PREPROCESSING',
    progressPercent: 20,
    message: 'Préparation et envoi du document (15 Mo max)…',
  })

  const formData = new FormData()
  formData.append('file', file)

  // Stage 2: Send to Spring Boot → Python OCR pipeline
  onProgress?.({
    stage: 'OCR_ANALYSIS',
    progressPercent: 55,
    message: 'Analyse neuronale bilingue (Arabe + Français) en cours…',
  })

  try {
    const response = await apiClient.post<CinExtractionResult>(
      API_ENDPOINTS.CLIENTS.OCR_CIN,
      formData,
      // Do NOT set Content-Type manually — Axios auto-sets multipart/form-data
      // with the correct boundary. Setting it manually would strip the Authorization header.
    )

    // Stage 3: Processing complete
    onProgress?.({
      stage: 'ENTITY_EXTRACTION',
      progressPercent: 90,
      message: 'Validation des identités tunisiennes et normalisation…',
    })

    // Brief delay for smooth UI transition
    await new Promise((r) => setTimeout(r, 250))

    onProgress?.({
      stage: 'COMPLETED',
      progressPercent: 100,
      message: 'Détection terminée !',
    })

    return response.data
  } catch (error: any) {
    const serverMessage =
      error.response?.data?.message ||
      error.response?.data?.detail ||
      error.response?.data?.error ||
      error.message ||
      'Échec de la communication avec le service OCR.'
    throw new Error(serverMessage)
  }
}
