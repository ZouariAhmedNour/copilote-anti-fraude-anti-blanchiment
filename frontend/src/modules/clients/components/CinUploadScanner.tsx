/**
 * CinUploadScanner — Enhanced AI Document Scanner & Drag-and-Drop Zone for Tunisian CIN Cards.
 */
import { useState, useRef, type ChangeEvent, type DragEvent, type MouseEvent } from 'react'
import { Button } from '@/components/ui'
import { colors, radius, shadows, transitions } from '@/theme/tokens'
import {
  scanCinDocument,
  type CinExtractionResult,
  type ScanProgress,
} from '../services/cinOcr.service'

interface CinUploadScannerProps {
  onScanComplete: (data: CinExtractionResult) => void
}

export function CinUploadScanner({ onScanComplete }: CinUploadScannerProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [progress, setProgress] = useState<ScanProgress | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [scanResult, setScanResult] = useState<CinExtractionResult | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [errorDetails, setErrorDetails] = useState<string | null>(null)
  const [lastFile, setLastFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  const processFile = async (file: File) => {
    setErrorMessage(null)
    setErrorDetails(null)
    setLastFile(file)

    // Preview creation for images
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    } else {
      setPreviewUrl(null)
    }

    setIsScanning(true)
    setProgress({
      stage: 'PREPROCESSING',
      progressPercent: 15,
      message: 'Chargement et préparation du document…',
    })

    try {
      const result = await scanCinDocument(file, (p) => setProgress(p))
      setScanResult(result)
      onScanComplete(result)
    } catch (err: any) {
      setErrorMessage(err.message || 'Échec de l’analyse du document.')
      setErrorDetails(
        'Vérifiez la lisibilité de la carte CIN, la netteté de la photo, ou que le microservice OCR est démarré.'
      )
    } finally {
      setIsScanning(false)
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const handleTriggerUpload = (e?: MouseEvent) => {
    e?.stopPropagation()
    fileInputRef.current?.click()
  }

  const handleTriggerCamera = (e?: MouseEvent) => {
    e?.stopPropagation()
    cameraInputRef.current?.click()
  }

  const handleRetry = (e?: MouseEvent) => {
    e?.stopPropagation()
    if (lastFile) {
      processFile(lastFile)
    } else {
      handleTriggerUpload()
    }
  }

  const handleReset = (e?: MouseEvent) => {
    e?.stopPropagation()
    setPreviewUrl(null)
    setScanResult(null)
    setProgress(null)
    setErrorMessage(null)
    setErrorDetails(null)
    setLastFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  // Determine quality of detection
  const detectedCount = scanResult
    ? [
        scanResult.identityNumber,
        scanResult.firstName,
        scanResult.lastName,
        scanResult.dateOfBirth,
        scanResult.address,
      ].filter(Boolean).length
    : 0

  const isZeroDetection = scanResult && detectedCount === 0
  const isPartialDetection = scanResult && detectedCount > 0 && detectedCount < 4
  const isOptimalDetection = scanResult && detectedCount >= 4

  return (
    <div
      style={{
        background: isDragging
          ? 'rgba(45, 212, 191, 0.14)'
          : scanResult && isZeroDetection
          ? 'rgba(251, 191, 36, 0.04)'
          : scanResult
          ? 'rgba(52, 211, 153, 0.04)'
          : `linear-gradient(180deg, ${colors.bgOverlay} 0%, ${colors.bgSurface} 100%)`,
        border: `2px dashed ${
          isDragging
            ? colors.teal
            : scanResult && isZeroDetection
            ? colors.warning
            : scanResult
            ? colors.success
            : colors.borderStrong
        }`,
        borderRadius: radius.xl,
        padding: '24px 20px',
        position: 'relative',
        transition: `all ${transitions.base}`,
        boxShadow: isDragging ? shadows.glowTeal : 'none',
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden file input for normal browsing */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg, image/webp, application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Hidden camera input for mobile / camera upload */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* ─── ERROR STATE BANNER ────────────────────────────────────────── */}
      {errorMessage && (
        <div
          className="mb-4 p-4 rounded-xl text-xs flex flex-col gap-2.5 animate-fade-in"
          style={{
            background: colors.dangerBg,
            color: colors.danger,
            border: `1px solid ${colors.danger}40`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="text-lg leading-none">⚠️</span>
              <div>
                <p className="font-bold text-sm" style={{ color: colors.danger }}>
                  {errorMessage}
                </p>
                {errorDetails && (
                  <p className="text-xs mt-1 text-red-200/90 leading-relaxed">
                    {errorDetails}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs font-bold px-2 py-1 rounded hover:bg-red-500/20 cursor-pointer"
              style={{ background: 'none', border: 'none', color: colors.danger }}
            >
              ✕
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-red-500/20">
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleRetry}
              className="text-xs py-1 px-3"
            >
              🔄 Réessayer l'analyse
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleReset}
              className="text-xs py-1 px-3"
            >
              Sélectionner une autre image
            </Button>
          </div>
        </div>
      )}

      {/* ─── STATE 1: SCANNING IN-PROGRESS (HUD Laser & Progress Bar) ──── */}
      {isScanning && (
        <div className="flex flex-col items-center justify-center py-6 gap-4">
          <div className="relative w-32 h-20 rounded-xl border-2 border-teal-400/70 bg-teal-950/60 flex items-center justify-center overflow-hidden shadow-[0_0_25px_rgba(45,212,191,0.25)]">
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold font-mono tracking-widest text-teal-300">
                CIN IA
              </span>
              <span className="text-[10px] font-mono text-teal-400/80 mt-0.5 tracking-wider">
                EXTRACTION
              </span>
            </div>
            {/* Animated Laser beam */}
            <div
              className="absolute inset-x-0 h-1 bg-teal-300 shadow-[0_0_16px_#2DD4BF]"
              style={{
                animation: 'scanLaser 1.2s ease-in-out infinite alternate',
              }}
            />
          </div>

          <div className="w-full max-w-lg flex flex-col items-center gap-2.5 text-center">
            <div className="flex items-center justify-between w-full text-xs px-1">
              <span className="font-semibold flex items-center gap-2" style={{ color: colors.teal }}>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-teal-400 animate-ping" />
                {progress?.message || 'Numérisation du document…'}
              </span>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-950 text-teal-300 border border-teal-500/30">
                {progress?.progressPercent ?? 30}%
              </span>
            </div>

            {/* Progress track */}
            <div
              className="w-full h-2.5 rounded-full overflow-hidden p-0.5"
              style={{ background: colors.bgBase, border: `1px solid ${colors.borderSubtle}` }}
            >
              <div
                className="h-full rounded-full transition-all duration-300 shadow-sm"
                style={{
                  width: `${progress?.progressPercent ?? 30}%`,
                  background: 'linear-gradient(90deg, #2DD4BF 0%, #0EA5E9 100%)',
                }}
              />
            </div>
            <p className="text-[11px]" style={{ color: colors.textMuted }}>
              Reconnaissance des caractères arabes et latins en cours…
            </p>
          </div>
        </div>
      )}

      {/* ─── STATE 2: ZERO DETECTION WARNING ──────────────────────────── */}
      {!isScanning && scanResult && isZeroDetection && (
        <div className="flex flex-col gap-4 animate-fade-in">
          <div
            className="p-4 rounded-xl flex items-start justify-between gap-3"
            style={{
              background: colors.warningBg,
              border: `1px solid ${colors.warning}40`,
              color: colors.warning,
            }}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl">⚠️</span>
              <div>
                <p className="font-bold text-sm" style={{ color: colors.warning }}>
                  Document non reconnu ou texte illisible
                </p>
                <p className="text-xs text-amber-200/90 mt-1 leading-relaxed">
                  L'IA n'a pas pu identifier clairement les données de la carte CIN sur cette image.
                  Assurez-vous que l'image est bien cadrée, nette et sans reflets.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 transition-colors cursor-pointer shrink-0"
              style={{ color: colors.warning }}
            >
              Recommencer ↺
            </button>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 text-xs" style={{ color: colors.textMuted }}>
            <span>💡 Vous pouvez continuer en remplissant manuellement le formulaire ci-dessous.</span>
            <Button type="button" variant="secondary" size="sm" onClick={handleTriggerUpload}>
              Importer une autre image
            </Button>
          </div>
        </div>
      )}

      {/* ─── STATE 3: DETECTION SUCCEEDED (Full or Partial) ────────────── */}
      {!isScanning && scanResult && !isZeroDetection && (
        <div className="flex flex-col gap-4 animate-fade-in">
          {/* Header Status Bar */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                style={{
                  background: isOptimalDetection ? colors.successBg : colors.warningBg,
                  color: isOptimalDetection ? colors.success : colors.warning,
                  padding: '4px 12px',
                  borderRadius: radius.full,
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  border: `1px solid ${isOptimalDetection ? colors.success : colors.warning}40`,
                }}
              >
                <span>{isOptimalDetection ? '✓' : 'ℹ'}</span>
                {isOptimalDetection
                  ? `Détection IA réussie : ${Math.round(scanResult.overallConfidence * 100)}% de certitude`
                  : `Détection partielle (${detectedCount}/5 champs) : ${Math.round(scanResult.overallConfidence * 100)}%`}
              </span>
              <span className="text-xs font-mono" style={{ color: colors.textMuted }}>
                ({scanResult.processingTimeMs} ms)
              </span>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer flex items-center gap-1.5"
              style={{
                color: colors.teal,
                background: 'rgba(45, 212, 191, 0.08)',
                border: `1px solid ${colors.teal}30`,
              }}
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M8 16H3v5" />
              </svg>
              Scanner une autre CIN
            </button>
          </div>

          {/* Extracted Card Snapshot */}
          <div
            className="p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            style={{
              background: colors.bgBase,
              border: `1px solid ${colors.borderMedium}`,
            }}
          >
            <div className="flex items-center gap-3.5">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Aperçu CIN"
                  className="w-20 h-14 rounded-lg object-cover border border-white/15 shrink-0 shadow-md"
                />
              ) : (
                <div
                  className="w-16 h-14 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-inner"
                  style={{ background: colors.tealBg, color: colors.teal }}
                >
                  CIN
                </div>
              )}
              <div>
                <p className="text-sm font-bold" style={{ color: colors.textPrimary, margin: 0 }}>
                  {scanResult.firstName || scanResult.lastName
                    ? `${scanResult.firstName || ''} ${scanResult.lastName || ''}`.trim()
                    : 'Identité détectée'}
                </p>
                <div className="font-mono text-xs mt-1 flex flex-wrap items-center gap-2" style={{ color: colors.teal }}>
                  <span>
                    CIN : <strong>{scanResult.identityNumber || 'Non détecté'}</strong>
                  </span>
                  {scanResult.dateOfBirth && (
                    <>
                      <span>•</span>
                      <span>Né(e) le {scanResult.dateOfBirth}</span>
                    </>
                  )}
                  {scanResult.address && (
                    <>
                      <span>•</span>
                      <span className="truncate max-w-[200px]" title={scanResult.address}>
                        {scanResult.address}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Field Pills */}
            <div className="flex flex-wrap gap-1.5 max-w-md justify-start md:justify-end">
              {scanResult.fieldConfidences.map((fc) => (
                <span
                  key={fc.field}
                  style={{
                    background: `${colors.teal}15`,
                    color: colors.teal,
                    border: `1px solid ${colors.teal}30`,
                    borderRadius: radius.md,
                    padding: '3px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                  title={`Valeur: ${fc.value} (Confiance: ${Math.round(fc.confidence * 100)}%)`}
                >
                  {fc.label} ✓ <small className="opacity-75">({Math.round(fc.confidence * 100)}%)</small>
                </span>
              ))}
            </div>
          </div>

          <p className="text-xs flex items-center justify-between" style={{ color: colors.textMuted, margin: 0 }}>
            <span>
              ✨ <em>Formulaire pré-rempli. Vous pouvez ajuster ou compléter les champs restants ci-dessous.</em>
            </span>
            {isPartialDetection && (
              <span className="text-amber-400 font-medium">
                ⚠️ Veuillez renseigner manuellement les champs non détectés.
              </span>
            )}
          </p>
        </div>
      )}

      {/* ─── STATE 4: DEFAULT SPACIOUS & INTUITIVE DROPZONE ────────────── */}
      {!isScanning && !scanResult && (
        <div className="flex flex-col items-center justify-center text-center gap-4 py-2">
          {/* Card & Upload Icon */}
          <div
            className="relative cursor-pointer"
            onClick={handleTriggerUpload}
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center transition-transform hover:scale-105"
              style={{
                background: isDragging
                  ? 'rgba(45, 212, 191, 0.25)'
                  : 'rgba(45, 212, 191, 0.10)',
                color: colors.teal,
                border: `1.5px solid ${isDragging ? colors.teal : 'rgba(45, 212, 191, 0.3)'}`,
                boxShadow: isDragging ? shadows.glowTeal : '0 4px 14px rgba(0,0,0,0.25)',
              }}
            >
              <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <line x1="7" y1="8" x2="17" y2="8" />
                <line x1="7" y1="12" x2="12" y2="12" />
                <circle cx="16" cy="14" r="2" />
              </svg>
            </div>

            {/* Floating upload badge */}
            <div
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center shadow-lg"
              style={{
                background: colors.teal,
                color: colors.bgBase,
              }}
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </div>
          </div>

          {/* Main Titles */}
          <div className="max-w-lg">
            <h4
              className="text-base font-bold tracking-tight"
              style={{ color: colors.textPrimary }}
            >
              Numérisation Intelligente de Carte CIN Tunisienne
            </h4>
            <p
              className="text-xs mt-1 leading-relaxed"
              style={{ color: colors.textSecondary }}
            >
              Glissez-déposez la photo de la carte d'identité ici, ou utilisez l'un des boutons ci-dessous.
            </p>
          </div>

          {/* Action Buttons Group */}
          <div className="flex items-center justify-center flex-wrap gap-3">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleTriggerUpload}
              className="shadow-md flex items-center gap-2 font-semibold px-4 py-2"
            >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>Parcourir mes fichiers</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleTriggerCamera}
              className="flex items-center gap-2 font-medium px-4 py-2"
            >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              <span>Prendre une photo</span>
            </Button>
          </div>

          {/* Helper Badges / Specs */}
          <div
            className="flex items-center justify-center gap-2 flex-wrap text-[11px] pt-1"
            style={{ color: colors.textMuted }}
          >
            <span className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 font-medium">
              JPG, PNG, WEBP, PDF
            </span>
            <span>•</span>
            <span className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 font-medium">
              Jusqu'à <strong>15 Mo</strong>
            </span>
            <span>•</span>
            <span className="px-2.5 py-0.5 rounded-md bg-teal-400/10 text-teal-300 border border-teal-400/20 font-medium">
              Extraction Bilingue (Arabe & Français)
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
