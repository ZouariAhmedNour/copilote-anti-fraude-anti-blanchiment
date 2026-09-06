import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { colors } from '@/theme/tokens'
import { assignAlertSchema, type AssignAlertFormData } from '../schemas/alert.schema'
import { useNotification } from '@/context/NotificationContext'

interface AssignAlertModalProps {
  isOpen: boolean
  alertReference: string
  onClose: () => void
  onConfirm: (assignedToId: string, reason: string) => Promise<void>
}

const AVAILABLE_ANALYSTS = [
  { id: 'u-analyst-1', name: 'Yassine Ben Salem', role: 'Analyste Fraude & AML' },
  { id: 'u-analyst-2', name: 'Leila Trabelsi', role: 'Analyste Sénior Conformité' },
  { id: 'u-analyst-3', name: 'Amine Jaziri', role: 'Analyste AML / KYC' },
  { id: 'u-supervisor-1', name: 'Hichem Khelil', role: 'Superviseur des Investigations' },
]

export default function AssignAlertModal({
  isOpen,
  alertReference,
  onClose,
  onConfirm,
}: AssignAlertModalProps) {
  const { success, error } = useNotification()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AssignAlertFormData>({
    resolver: zodResolver(assignAlertSchema),
    defaultValues: {
      assignedToId: AVAILABLE_ANALYSTS[0].id,
      reason: '',
    },
  })

  useEffect(() => {
    if (isOpen) {
      reset({
        assignedToId: AVAILABLE_ANALYSTS[0].id,
        reason: '',
      })
    }
  }, [isOpen, reset])

  if (!isOpen) return null

  const onSubmit = async (data: AssignAlertFormData) => {
    try {
      await onConfirm(data.assignedToId, data.reason || '')
      success('Assignation confirmée', `L'alerte ${alertReference} a été assignée avec succès.`)
      onClose()
    } catch {
      error("Erreur d'assignation", "Impossible d'assigner l'alerte pour le moment.")
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div
        className="w-full max-w-md rounded-2xl border p-6 shadow-2xl relative"
        style={{
          background: colors.bgElevated,
          borderColor: colors.borderMedium,
        }}
      >
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: colors.borderSubtle }}>
          <div>
            <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
              Assigner l'alerte
            </h3>
            <p className="text-xs mt-0.5 font-mono font-bold" style={{ color: colors.accentTeal }}>
              {alertReference}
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

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
              Sélectionner l'analyste
            </label>
            <select
              {...register('assignedToId')}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors"
              style={{
                background: colors.bgSurface,
                borderColor: errors.assignedToId ? colors.danger : colors.borderMedium,
                color: colors.textPrimary,
              }}
            >
              {AVAILABLE_ANALYSTS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.role}
                </option>
              ))}
            </select>
            {errors.assignedToId && (
              <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                {errors.assignedToId.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
              Motif de l'assignation / Instructions
            </label>
            <textarea
              rows={3}
              {...register('reason')}
              placeholder="Ex: Analyse approfondie requise pour dépassement de seuil d'alerte..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors"
              style={{
                background: colors.bgSurface,
                borderColor: errors.reason ? colors.danger : colors.borderMedium,
                color: colors.textPrimary,
              }}
            />
            {errors.reason && (
              <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                {errors.reason.message}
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
              className="px-5 py-2 rounded-xl text-xs font-semibold transition-transform active:scale-95 flex items-center gap-2"
              style={{
                background: colors.accentTeal,
                color: '#0B1220',
              }}
            >
              {isSubmitting ? 'Assignation en cours...' : 'Confirmer l\'assignation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
