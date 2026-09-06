import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { colors } from '@/theme/tokens'
import { createAlertSchema, type CreateAlertFormData } from '../schemas/alert.schema'
import { useNotification } from '@/context/NotificationContext'
import { ConfirmDialog } from '@/components/ui'
import type { CreateAlertRequestDto } from '../types'

interface CreateAlertModalProps {
  isOpen: boolean
  onClose: () => void
  onCreated: (data: CreateAlertRequestDto) => Promise<void>
}

export default function CreateAlertModal({ isOpen, onClose, onCreated }: CreateAlertModalProps) {
  const { success, error } = useNotification()
  const [pendingData, setPendingData] = useState<CreateAlertFormData | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateAlertFormData>({
    resolver: zodResolver(createAlertSchema),
    defaultValues: {
      title: '',
      description: '',
      severity: 'HIGH',
      riskScore: 75.0,
    },
  })

  useEffect(() => {
    if (isOpen) {
      setShowConfirm(false)
      setPendingData(null)
      reset({
        title: '',
        description: '',
        severity: 'HIGH',
        riskScore: 75.0,
      })
    }
  }, [isOpen, reset])

  if (!isOpen) return null

  const handleFormSubmit = (data: CreateAlertFormData) => {
    setPendingData(data)
    setShowConfirm(true)
  }

  const handleConfirmedSubmit = async () => {
    if (!pendingData) return
    try {
      await onCreated({
        title: pendingData.title,
        description: pendingData.description,
        severity: pendingData.severity,
        riskScore: pendingData.riskScore,
        clientId: pendingData.clientId,
        transactionId: pendingData.transactionId,
        assignedToId: pendingData.assignedToId,
      })
      success('Alerte créée', `L'alerte "${pendingData.title}" a été enregistrée avec succès.`)
      setShowConfirm(false)
      setPendingData(null)
      onClose()
    } catch {
      error('Erreur', "Impossible de créer l'alerte pour le moment.")
      setShowConfirm(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div
        className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl relative"
        style={{ background: colors.bgElevated, borderColor: colors.borderMedium }}
      >
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: colors.borderSubtle }}>
          <div>
            <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
              Créer manuellement une alerte
            </h3>
            <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>
              Formulaire AML/CFT pour enregistrement d'un soupçon de fraude.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:opacity-80 text-lg p-1 rounded-lg transition-opacity"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: colors.textMuted }}>
              Titre du motif de l'alerte *
            </label>
            <input
              type="text"
              {...register('title')}
              placeholder="Ex: Soupçon de blanchiment d'argent sur compte professionnel"
              className="w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none transition-colors"
              style={{
                background: colors.bgSurface,
                borderColor: errors.title ? colors.danger : colors.borderMedium,
                color: colors.textPrimary,
              }}
            />
            {errors.title && (
              <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: colors.textMuted }}>
                Sévérité *
              </label>
              <select
                {...register('severity')}
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-medium focus:outline-none transition-colors"
                style={{
                  background: colors.bgSurface,
                  borderColor: errors.severity ? colors.danger : colors.borderMedium,
                  color: colors.textPrimary,
                }}
              >
                <option value="CRITICAL">CRITIQUE</option>
                <option value="HIGH">ÉLEVÉE</option>
                <option value="MEDIUM">MOYENNE</option>
                <option value="LOW">FAIBLE</option>
              </select>
              {errors.severity && (
                <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                  {errors.severity.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: colors.textMuted }}>
                Score de risque (0 - 100) *
              </label>
              <input
                type="number"
                step="0.1"
                {...register('riskScore', { valueAsNumber: true })}
                placeholder="75.0"
                className="w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none transition-colors"
                style={{
                  background: colors.bgSurface,
                  borderColor: errors.riskScore ? colors.danger : colors.borderMedium,
                  color: colors.textPrimary,
                }}
              />
              {errors.riskScore && (
                <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                  {errors.riskScore.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: colors.textMuted }}>
              Description détaillée des anomalies
            </label>
            <textarea
              rows={3}
              {...register('description')}
              placeholder="Précisez les mouvements constatés, les documents manquants, etc."
              className="w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none transition-colors"
              style={{
                background: colors.bgSurface,
                borderColor: errors.description ? colors.danger : colors.borderMedium,
                color: colors.textPrimary,
              }}
            />
            {errors.description && (
              <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t" style={{ borderColor: colors.borderSubtle }}>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border transition-colors hover:bg-white/5"
              style={{ borderColor: colors.borderMedium, color: colors.textSecondary }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-semibold transition-transform active:scale-95"
              style={{ background: colors.accentTeal, color: '#0B1220' }}
            >
              Créer l'alerte
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmedSubmit}
        loading={isSubmitting}
        variant="info"
        title="Confirmer la création de l'alerte"
        confirmText="Confirmer et créer"
        cancelText="Retour au formulaire"
        message={
          <span>
            Êtes-vous sûr de vouloir enregistrer cette alerte avec le motif :{' '}
            <strong style={{ color: colors.textPrimary }}>{pendingData?.title}</strong> et un score de risque de{' '}
            <strong style={{ color: colors.warning }}>{pendingData?.riskScore}</strong> ?
          </span>
        }
      />
    </div>
  )
}
