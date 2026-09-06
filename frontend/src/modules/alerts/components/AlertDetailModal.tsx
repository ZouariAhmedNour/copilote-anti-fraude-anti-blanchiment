import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { colors } from '@/theme/tokens'
import type { AlertDetailResponseDto, AlertSeverity, AlertStatus } from '../types'
import { updateAlertStatusSchema, type UpdateAlertStatusFormData } from '../schemas/alert.schema'
import { useNotification } from '@/context/NotificationContext'
import AssignAlertModal from './AssignAlertModal'

interface AlertDetailModalProps {
  alert: AlertDetailResponseDto | null
  isOpen: boolean
  onClose: () => void
  onStatusChange: (status: AlertStatus, comment?: string) => Promise<void>
  onAssign: (assignedToId: string, reason: string) => Promise<void>
}

function getSeverityBadge(severity: AlertSeverity) {
  switch (severity) {
    case 'CRITICAL':
      return { bg: colors.dangerBg, text: colors.danger, border: 'rgba(248, 113, 113, 0.3)', label: 'CRITIQUE' }
    case 'HIGH':
      return { bg: colors.orangeBg, text: colors.orange, border: 'rgba(251, 146, 60, 0.3)', label: 'ÉLEVÉE' }
    case 'MEDIUM':
      return { bg: colors.warningBg, text: colors.warning, border: 'rgba(251, 191, 36, 0.3)', label: 'MOYENNE' }
    default:
      return { bg: colors.infoBg, text: colors.info, border: 'rgba(96, 165, 250, 0.3)', label: 'FAIBLE' }
  }
}

function getStatusBadge(status: AlertStatus) {
  switch (status) {
    case 'NEW':
      return { bg: 'rgba(14, 165, 233, 0.15)', text: '#38BDF8', label: 'NOUVELLE' }
    case 'ASSIGNED':
      return { bg: 'rgba(168, 85, 247, 0.15)', text: '#C084FC', label: 'ASSIGNÉE' }
    case 'UNDER_REVIEW':
      return { bg: colors.warningBg, text: colors.warning, label: 'EN COURS' }
    case 'RESOLVED':
      return { bg: colors.successBg, text: colors.success, label: 'RÉSOLUE' }
    case 'FALSE_POSITIVE':
      return { bg: 'rgba(156, 163, 175, 0.15)', text: '#9CA3AF', label: 'FAUX POSITIF' }
    case 'ESCALATED':
      return { bg: colors.dangerBg, text: colors.danger, label: 'ESCALADÉE' }
  }
}

export default function AlertDetailModal({
  alert,
  isOpen,
  onClose,
  onStatusChange,
  onAssign,
}: AlertDetailModalProps) {
  const { success, error } = useNotification()
  const navigate = useNavigate()
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false)
  const [targetStatus, setTargetStatus] = useState<AlertStatus | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting: isSubmittingStatus },
  } = useForm<UpdateAlertStatusFormData>({
    resolver: zodResolver(updateAlertStatusSchema),
  })

  if (!isOpen || !alert) return null

  const sevBadge = getSeverityBadge(alert.severity)
  const statBadge = getStatusBadge(alert.status)

  const handleOpenStatusModal = (status: AlertStatus) => {
    setTargetStatus(status)
    setValue('status', status)
    reset({ status, comment: '' })
    setIsCommentModalOpen(true)
  }

  const onConfirmStatusChange = async (data: UpdateAlertStatusFormData) => {
    try {
      await onStatusChange(data.status, data.comment)
      success('Statut mis à jour', `Le statut de l'alerte a été passé à ${data.status}.`)
      setIsCommentModalOpen(false)
    } catch {
      error('Erreur', 'Impossible de mettre à jour le statut.')
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in">
        <div
          className="w-full max-w-4xl max-h-[90vh] rounded-2xl border flex flex-col shadow-2xl overflow-hidden"
          style={{
            background: colors.bgElevated,
            borderColor: colors.borderMedium,
          }}
        >
          {/* Header */}
          <div
            className="p-5 border-b flex items-start justify-between shrink-0"
            style={{ borderColor: colors.borderSubtle, background: colors.bgSurface }}
          >
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <span className="font-mono text-sm font-bold tracking-wider" style={{ color: colors.accentTeal }}>
                  {alert.reference}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-bold border"
                  style={{
                    background: sevBadge.bg,
                    color: sevBadge.text,
                    borderColor: sevBadge.border,
                  }}
                >
                  {sevBadge.label}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                  style={{ background: statBadge.bg, color: statBadge.text }}
                >
                  {statBadge.label}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold" style={{ color: colors.textPrimary }}>
                {alert.title}
              </h2>
              <p className="text-xs mt-1" style={{ color: colors.textMuted }}>
                Détectée le {new Date(alert.createdAt).toLocaleString('fr-FR')}
              </p>
            </div>

            {/* Score de risque */}
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs uppercase font-semibold" style={{ color: colors.textMuted }}>
                  Score de Risque
                </div>
                <div
                  className="text-2xl font-black"
                  style={{
                    color: alert.riskScore >= 80 ? colors.danger : alert.riskScore >= 50 ? colors.warning : colors.success,
                  }}
                >
                  {alert.riskScore.toFixed(1)} <span className="text-xs font-normal text-gray-400">/ 100</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                style={{ background: colors.borderSubtle }}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {/* Description & Motifs */}
            <div
              className="p-4 rounded-xl border"
              style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
            >
              <h4 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: colors.accentTeal }}>
                Description de l'alerte & Facteurs déclencheurs
              </h4>
              <p className="text-sm leading-relaxed" style={{ color: colors.textSecondary }}>
                {alert.description || "Aucune description détaillée n'a été fournie pour cette alerte."}
              </p>
            </div>

            {/* Dossier d'Investigation & Copilote IA (Si ESCALATED ou dossier associé) */}
            {(alert.status === 'ESCALATED' || alert.investigationCaseId || alert.investigationCaseReference) && (
              <div
                className="p-4 sm:p-5 rounded-xl border relative overflow-hidden transition-all shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(14, 165, 233, 0.10) 100%)',
                  borderColor: 'rgba(99, 102, 241, 0.4)',
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-inner"
                      style={{ background: 'rgba(99, 102, 241, 0.25)', color: '#818CF8' }}
                    >
                      <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path d="M12 2a10 10 0 1010 10H12V2z" />
                        <path d="M12 2a10 10 0 0110 10h-10V2z" />
                        <path d="M12 12L2.5 7.5" />
                        <path d="M12 12v9.5" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-wider text-indigo-400">
                          Dossier d'Investigation Actif
                        </span>
                        {alert.investigationCaseReference && (
                          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/40">
                            {alert.investigationCaseReference}
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Copilote IA Activé
                        </span>
                      </div>
                      <p className="text-xs mt-1.5 leading-relaxed" style={{ color: colors.textSecondary }}>
                        Cette alerte est rattachée à un dossier d'investigation. L'assistant <strong>Copilote IA</strong> est synchronisé pour analyser les flux financiers, identifier les réseaux de collusion et générer des synthèses d'investigation.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      if (alert.investigationCaseId) {
                        navigate(`/investigations/${alert.investigationCaseId}`)
                      } else {
                        navigate('/investigations')
                      }
                    }}
                    className="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all hover:brightness-125 active:scale-95"
                    style={{
                      background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                      color: '#FFFFFF',
                    }}
                  >
                    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    Ouvrir dans Copilote IA
                  </button>
                </div>
              </div>
            )}

            {/* Grille : Client & Transaction */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Carte Transaction */}
              <div
                className="p-4 rounded-xl border"
                style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.accentTeal }}>
                    Transaction Concernée
                  </h4>
                  {alert.transactionReference && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: colors.borderSubtle, color: colors.textSecondary }}>
                      {alert.transactionReference}
                    </span>
                  )}
                </div>

                {alert.transactionId ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Montant</span>
                      <span className="font-bold text-sm" style={{ color: colors.danger }}>
                        {alert.transactionAmount?.toLocaleString('fr-FR')} {alert.transactionCurrency || 'TND'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Motif</span>
                      <span className="font-medium text-right max-w-[220px] truncate" style={{ color: colors.textPrimary }}>
                        {alert.transactionMotif || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Bénéficiaire</span>
                      <span className="font-medium" style={{ color: colors.textPrimary }}>
                        {alert.beneficiaryName || '-'} ({alert.beneficiaryCountry || 'TN'})
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Compte Source</span>
                      <span className="font-mono text-[11px]" style={{ color: colors.textSecondary }}>
                        {alert.sourceAccountNumber || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span style={{ color: colors.textMuted }}>Type / Date</span>
                      <span style={{ color: colors.textSecondary }}>
                        {alert.transactionType || 'VIREMENT'} · {alert.transactionDate ? new Date(alert.transactionDate).toLocaleDateString('fr-FR') : '-'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs py-4 text-center" style={{ color: colors.textMuted }}>
                    Aucune transaction bancaire directe liée.
                  </p>
                )}
              </div>

              {/* Carte Client */}
              <div
                className="p-4 rounded-xl border"
                style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.accentTeal }}>
                    Client Associé
                  </h4>
                  {alert.clientIdentityNumber && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: colors.borderSubtle, color: colors.textSecondary }}>
                      CIN: {alert.clientIdentityNumber}
                    </span>
                  )}
                </div>

                {alert.clientId ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Identité</span>
                      <span className="font-bold" style={{ color: colors.textPrimary }}>
                        {alert.clientFirstName} {alert.clientLastName}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Email</span>
                      <span style={{ color: colors.textSecondary }}>
                        {alert.clientEmail || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span style={{ color: colors.textMuted }}>Téléphone</span>
                      <span style={{ color: colors.textSecondary }}>
                        {alert.clientPhone || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span style={{ color: colors.textMuted }}>Score Risque Client</span>
                      <span className="font-bold" style={{ color: colors.warning }}>
                        {alert.clientRiskScore ? `${alert.clientRiskScore.toFixed(1)} / 100` : 'Non calculé'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs py-4 text-center" style={{ color: colors.textMuted }}>
                    Aucun client spécifique attaché.
                  </p>
                )}
              </div>
            </div>

            {/* Assignation Actuelle & Historique */}
            <div
              className="p-4 rounded-xl border"
              style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.accentTeal }}>
                  Assignation & Piste d'Audit
                </h4>
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(true)}
                  className="px-3 py-1 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 hover:bg-white/5"
                  style={{ borderColor: colors.accentTeal, color: colors.accentTeal }}
                >
                  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <line x1="19" y1="8" x2="19" y2="14" />
                    <line x1="22" y1="11" x2="16" y2="11" />
                  </svg>
                  {alert.assignedToName ? 'Réassigner' : 'Assigner l\'alerte'}
                </button>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg mb-4" style={{ background: colors.bgElevated }}>
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                  style={{ background: colors.accentTeal, color: '#0B1220' }}
                >
                  {alert.assignedToName ? alert.assignedToName[0] : '?'}
                </div>
                <div>
                  <p className="text-xs font-bold" style={{ color: colors.textPrimary }}>
                    {alert.assignedToName ? alert.assignedToName : 'Non assignée pour le moment'}
                  </p>
                  <p className="text-[11px]" style={{ color: colors.textMuted }}>
                    {alert.assignedToEmail || 'Cliquez sur le bouton pour confier cette alerte à un analyste.'}
                  </p>
                </div>
              </div>

              {alert.assignments && alert.assignments.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: colors.textMuted }}>
                    Historique des assignations
                  </p>
                  <div className="divide-y divide-white/5">
                    {alert.assignments.map((as) => (
                      <div key={as.id} className="py-2 text-xs flex items-center justify-between">
                        <div>
                          <span className="font-semibold" style={{ color: colors.textPrimary }}>
                            {as.assignedToName}
                          </span>
                          {as.reason && (
                            <span className="ml-2 italic" style={{ color: colors.textMuted }}>
                              — « {as.reason} »
                            </span>
                          )}
                        </div>
                        <span className="text-[11px]" style={{ color: colors.textMuted }}>
                          {new Date(as.assignedAt).toLocaleString('fr-FR')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div
            className="p-4 border-t flex flex-wrap items-center justify-between gap-3 shrink-0"
            style={{ borderColor: colors.borderSubtle, background: colors.bgSurface }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                Actions rapides :
              </span>

              {alert.status !== 'UNDER_REVIEW' && (
                <button
                  type="button"
                  onClick={() => handleOpenStatusModal('UNDER_REVIEW')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:brightness-110"
                  style={{ borderColor: colors.warning, color: colors.warning, background: colors.warningBg }}
                >
                  Prendre en charge
                </button>
              )}

              {alert.status !== 'RESOLVED' && (
                <button
                  type="button"
                  onClick={() => handleOpenStatusModal('RESOLVED')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:brightness-110"
                  style={{ borderColor: colors.success, color: colors.success, background: colors.successBg }}
                >
                  Classer résolue
                </button>
              )}

              {alert.status !== 'FALSE_POSITIVE' && (
                <button
                  type="button"
                  onClick={() => handleOpenStatusModal('FALSE_POSITIVE')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:bg-white/5"
                  style={{ borderColor: colors.borderMedium, color: colors.textMuted }}
                >
                  Faux positif
                </button>
              )}

              {alert.status !== 'ESCALATED' && (
                <button
                  type="button"
                  onClick={() => handleOpenStatusModal('ESCALATED')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:brightness-110"
                  style={{ borderColor: colors.danger, color: colors.danger, background: colors.dangerBg }}
                >
                  Escalader en Investigation
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-semibold border transition-colors hover:bg-white/5"
              style={{ borderColor: colors.borderMedium, color: colors.textSecondary }}
            >
              Fermer
            </button>
          </div>
        </div>
      </div>

      {/* Modal Changement de Statut avec Commentaire (Zod + React Hook Form) */}
      {isCommentModalOpen && targetStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div
            className="w-full max-w-md rounded-2xl border p-6 shadow-2xl relative"
            style={{ background: colors.bgElevated, borderColor: colors.borderMedium }}
          >
            <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
              Confirmer le changement de statut vers : <span style={{ color: colors.accentTeal }}>{targetStatus}</span>
            </h3>
            <p className="text-xs mt-1" style={{ color: colors.textMuted }}>
              Veuillez ajouter une note explicative pour la piste d'audit de conformité.
            </p>

            <form onSubmit={handleSubmit(onConfirmStatusChange)} className="mt-4 space-y-4">
              <input type="hidden" {...register('status')} value={targetStatus} />

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
                  Note de justification / Commentaire
                </label>
                <textarea
                  rows={3}
                  {...register('comment')}
                  placeholder="Justification du traitement..."
                  className="w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none transition-colors"
                  style={{
                    background: colors.bgSurface,
                    borderColor: errors.comment ? colors.danger : colors.borderMedium,
                    color: colors.textPrimary,
                  }}
                />
                {errors.comment && (
                  <p className="text-xs mt-1 font-semibold" style={{ color: colors.danger }}>
                    {errors.comment.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t" style={{ borderColor: colors.borderSubtle }}>
                <button
                  type="button"
                  onClick={() => setIsCommentModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border"
                  style={{ borderColor: colors.borderMedium, color: colors.textSecondary }}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStatus}
                  className="px-5 py-2 rounded-xl text-xs font-semibold transition-transform active:scale-95"
                  style={{ background: colors.accentTeal, color: '#0B1220' }}
                >
                  {isSubmittingStatus ? 'Enregistrement...' : 'Valider'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AssignAlertModal
        isOpen={isAssignModalOpen}
        alertReference={alert.reference}
        onClose={() => setIsAssignModalOpen(false)}
        onConfirm={onAssign}
      />
    </>
  )
}
