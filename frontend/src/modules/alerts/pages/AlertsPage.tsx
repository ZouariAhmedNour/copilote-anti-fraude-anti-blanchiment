import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { colors } from '@/theme/tokens'
import { apiMessage } from '@/utils/httpError'
import {
  fetchAlerts,
  fetchAlertById,
  fetchAlertStats,
  createAlert,
  assignAlert,
  updateAlertStatus,
} from '../api/alertApi'
import type {
  AlertDetailResponseDto,
  AlertResponseDto,
  AlertSeverity,
  AlertStatsDto,
  AlertStatus,
  CreateAlertRequestDto,
} from '../types'
import AlertDetailModal from '../components/AlertDetailModal'
import CreateAlertModal from '../components/CreateAlertModal'

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertResponseDto[]>([])
  const [stats, setStats] = useState<AlertStatsDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedAlert, setSelectedAlert] = useState<AlertDetailResponseDto | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<AlertStatus | ''>('')
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | ''>('')
  const [page, setPage] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  const loadAlerts = useCallback(async () => {
    setLoading(true)
    try {
      const [pageRes, statsRes] = await Promise.all([
        fetchAlerts({
          status: statusFilter || undefined,
          severity: severityFilter || undefined,
          query: searchQuery || undefined,
          page,
          size: pageSize,
        }),
        fetchAlertStats(),
      ])

      setAlerts(pageRes.content ?? [])
      setTotalElements(pageRes.totalElements ?? 0)
      setStats(statsRes)
      setLoadError(null)
    } catch (err) {
      setAlerts([])
      setTotalElements(0)
      setLoadError(apiMessage(err))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, severityFilter, searchQuery, page])

  useEffect(() => {
    let isCancelled = false
    void Promise.resolve().then(() => {
      if (!isCancelled) {
        void loadAlerts()
      }
    })
    return () => {
      isCancelled = true
    }
  }, [loadAlerts])

  const handleRowClick = useCallback(async (alertId: string) => {
    try {
      const detail = await fetchAlertById(alertId)
      setSelectedAlert(detail)
      setIsDetailOpen(true)
    } catch (err) {
      setLoadError(apiMessage(err))
    }
  }, [])

  // Ouverture directe depuis une notification : /alerts?alertId=<uuid>
  const alertIdParam = searchParams.get('alertId')
  useEffect(() => {
    if (!alertIdParam) return
    void handleRowClick(alertIdParam)
    const next = new URLSearchParams(searchParams)
    next.delete('alertId')
    setSearchParams(next, { replace: true })
  }, [alertIdParam, handleRowClick, searchParams, setSearchParams])

  const handleAssign = async (assignedToId: string, reason: string) => {
    if (!selectedAlert) return
    const updated = await assignAlert(selectedAlert.id, { assignedToId, reason })
    setSelectedAlert(updated)
    await loadAlerts()
  }

  const handleStatusChange = async (newStatus: AlertStatus, comment?: string) => {
    if (!selectedAlert) return
    const updated = await updateAlertStatus(selectedAlert.id, { status: newStatus, comment })
    setSelectedAlert(updated)
    await loadAlerts()
  }

  const handleCreateAlert = async (dto: CreateAlertRequestDto) => {
    await createAlert(dto)
    await loadAlerts()
  }

  return (
    <div className="page-wrapper space-y-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{ background: colors.dangerBg, borderColor: colors.danger, color: colors.danger }}
        >
          Impossible de charger les alertes : {loadError}
        </div>
      )}
      <div className="page-header animate-fade-in">
        <div>
          <h1 className="page-title">Supervision des Alertes</h1>
          <p className="page-subtitle">
            File de traitement des alertes AML et détection de fraude.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadAlerts()}
            className="btn btn-secondary text-xs px-3 py-2 gap-2 rounded-xl"
          >
            <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M23 4v6h-6" /><path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
            </svg>
            Actualiser
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="btn btn-primary text-xs px-4 py-2 gap-2 rounded-xl"
          >
            <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nouvelle Alerte
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Total', value: stats?.totalAlerts ?? alerts.length,
            color: colors.accentTeal, bg: colors.tealBg,
            active: !statusFilter && !severityFilter,
            onClick: () => { setStatusFilter(''); setSeverityFilter('') },
          },
          {
            label: 'Nouvelles', value: stats?.newAlerts ?? 0,
            color: colors.info, bg: colors.infoBg,
            active: statusFilter === 'NEW',
            onClick: () => setStatusFilter(statusFilter === 'NEW' ? '' : 'NEW'),
          },
          {
            label: 'En Analyse', value: stats?.underReviewAlerts ?? 0,
            color: colors.warning, bg: colors.warningBg,
            active: statusFilter === 'UNDER_REVIEW',
            onClick: () => setStatusFilter(statusFilter === 'UNDER_REVIEW' ? '' : 'UNDER_REVIEW'),
          },
          {
            label: 'Critiques', value: stats?.criticalSeverityAlerts ?? 0,
            color: colors.danger, bg: colors.dangerBg,
            active: severityFilter === 'CRITICAL',
            onClick: () => setSeverityFilter(severityFilter === 'CRITICAL' ? '' : 'CRITICAL'),
          },
          {
            label: 'Escaladées', value: stats?.escalatedAlerts ?? 0,
            color: colors.purple, bg: colors.purpleBg,
            active: statusFilter === 'ESCALATED',
            onClick: () => setStatusFilter(statusFilter === 'ESCALATED' ? '' : 'ESCALATED'),
          },
          {
            label: 'Résolues', value: stats?.resolvedAlerts ?? 0,
            color: colors.success, bg: colors.successBg,
            active: statusFilter === 'RESOLVED',
            onClick: () => setStatusFilter(statusFilter === 'RESOLVED' ? '' : 'RESOLVED'),
          },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="card p-4 text-left transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            style={{
              borderColor: kpi.active ? kpi.color : 'var(--border-subtle)',
              boxShadow: kpi.active ? `0 0 0 1px ${kpi.color}40, var(--shadow-card)` : 'var(--shadow-card)',
            }}
          >
            <div
              className="text-[10px] font-bold uppercase tracking-[0.12em] mb-1.5"
              style={{ color: kpi.color }}
            >
              {kpi.label}
            </div>
            <div
              className="text-2xl font-black tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {kpi.value}
            </div>
          </button>
        ))}
      </div>

      <div
        className="card p-4 flex flex-col md:flex-row items-center gap-3"
      >
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par référence, titre, client, transaction..."
            className="input pl-10 pr-4 py-2 text-xs rounded-xl"
          />
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5"
            style={{ color: 'var(--text-faint)' }}
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as AlertStatus); setPage(0) }}
            className="input py-2 text-xs rounded-xl"
            style={{ width: 'auto', paddingRight: '2rem' }}
          >
            <option value="">Tous les statuts</option>
            <option value="NEW">Nouvelle</option>
            <option value="ASSIGNED">Assignée</option>
            <option value="UNDER_REVIEW">En analyse</option>
            <option value="RESOLVED">Résolue</option>
            <option value="FALSE_POSITIVE">Faux positif</option>
            <option value="ESCALATED">Escaladée</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => { setSeverityFilter(e.target.value as AlertSeverity); setPage(0) }}
            className="input py-2 text-xs rounded-xl"
            style={{ width: 'auto', paddingRight: '2rem' }}
          >
            <option value="">Toutes sévérités</option>
            <option value="CRITICAL">Critique</option>
            <option value="HIGH">Élevée</option>
            <option value="MEDIUM">Moyenne</option>
            <option value="LOW">Faible</option>
          </select>
        </div>
      </div>

      <div className="table-wrapper">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Réf & Sévérité</th>
                <th>Titre</th>
                <th>Score</th>
                <th>Client</th>
                <th>Transaction</th>
                <th>Assigné à</th>
                <th>Statut</th>
                <th>Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center" style={{ color: colors.textMuted }}>
                    Chargement des alertes...
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center">
                    <p className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                      Aucune alerte trouvée
                    </p>
                    <p className="text-xs mt-1" style={{ color: colors.textMuted }}>
                      Modifiez vos filtres ou effectuez une nouvelle recherche.
                    </p>
                  </td>
                </tr>
              ) : (
                alerts.map((item) => {
                  const isCrit = item.severity === 'CRITICAL'
                  const isHigh = item.severity === 'HIGH'
                  const isMed = item.severity === 'MEDIUM'

                  const sevColor = isCrit
                    ? colors.danger
                    : isHigh
                    ? colors.orange
                    : isMed
                    ? colors.warning
                    : colors.info

                  const sevBg = isCrit
                    ? colors.dangerBg
                    : isHigh
                    ? colors.orangeBg
                    : isMed
                    ? colors.warningBg
                    : colors.infoBg

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleRowClick(item.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-500/5 dark:hover:bg-white/[0.02]"
                    >
                      <td className="p-4">
                        <div className="font-mono font-bold" style={{ color: colors.textPrimary }}>
                          {item.reference}
                        </div>
                        <span
                          className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold"
                          style={{ background: sevBg, color: sevColor }}
                        >
                          {item.severity}
                        </span>
                      </td>

                      <td className="p-4 max-w-xs">
                        <p className="font-semibold line-clamp-1" style={{ color: colors.textPrimary }}>
                          {item.title}
                        </p>
                        <p className="text-[11px] line-clamp-1 mt-0.5" style={{ color: colors.textMuted }}>
                          {item.description || 'Aucune description'}
                        </p>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-bold text-sm"
                            style={{
                              color: item.riskScore >= 80 ? colors.danger : item.riskScore >= 50 ? colors.warning : colors.success,
                            }}
                          >
                            {item.riskScore.toFixed(1)}
                          </span>
                          <div className="w-14 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, item.riskScore)}%`,
                                background: item.riskScore >= 80 ? colors.danger : item.riskScore >= 50 ? colors.warning : colors.success,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="font-semibold" style={{ color: colors.textPrimary }}>
                          {item.clientName || 'Non rattaché'}
                        </div>
                        {item.clientEmail && (
                          <div className="text-[11px]" style={{ color: colors.textMuted }}>
                            {item.clientEmail}
                          </div>
                        )}
                      </td>

                      <td className="p-4">
                        {item.transactionReference ? (
                          <>
                            <div className="font-bold" style={{ color: colors.danger }}>
                              {item.transactionAmount?.toLocaleString('fr-FR')} {item.transactionCurrency || 'TND'}
                            </div>
                            <div className="font-mono text-[10px]" style={{ color: colors.textMuted }}>
                              {item.transactionReference}
                            </div>
                          </>
                        ) : (
                          <span style={{ color: colors.textMuted }}>-</span>
                        )}
                      </td>

                      <td className="p-4">
                        {item.assignedToName ? (
                          <div className="flex items-center gap-2">
                            <span
                              className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] text-white"
                              style={{ background: 'var(--accent-teal)' }}
                            >
                              {item.assignedToName[0]}
                            </span>
                            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                              {item.assignedToName}
                            </span>
                          </div>
                        ) : (
                          <span className="italic text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            Non assigné
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        <span
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-block"
                          style={{
                            background:
                              item.status === 'NEW'
                                ? 'rgba(14, 165, 233, 0.15)'
                                : item.status === 'UNDER_REVIEW'
                                ? colors.warningBg
                                : item.status === 'RESOLVED'
                                ? colors.successBg
                                : item.status === 'ESCALATED'
                                ? colors.dangerBg
                                : 'rgba(156, 163, 175, 0.15)',
                            color:
                              item.status === 'NEW'
                                ? '#38BDF8'
                                : item.status === 'UNDER_REVIEW'
                                ? colors.warning
                                : item.status === 'RESOLVED'
                                ? colors.success
                                : item.status === 'ESCALATED'
                                ? colors.danger
                                : '#9CA3AF',
                          }}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="p-4 text-[11px]" style={{ color: colors.textMuted }}>
                        {new Date(item.createdAt).toLocaleDateString('fr-FR')}
                      </td>

                      <td className="p-4 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRowClick(item.id) }}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all duration-150"
                          style={{
                            borderColor: 'var(--accent-teal)',
                            color: 'var(--accent-teal)',
                            background: 'transparent',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-teal-bg)' }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                        >
                          Détails →
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          className="px-4 py-3 flex items-center justify-between text-xs"
          style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)' }}
        >
          <span style={{ color: 'var(--text-muted)' }}>
            {alerts.length} sur <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{totalElements}</span> alertes
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="btn btn-secondary text-xs px-3 py-1.5 rounded-lg disabled:opacity-30"
            >
              ← Précédent
            </button>
            <span
              className="px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{ background: 'var(--accent-teal-bg)', color: 'var(--accent-teal)' }}
            >
              {page + 1}
            </span>
            <button
              disabled={(page + 1) * pageSize >= totalElements}
              onClick={() => setPage((p) => p + 1)}
              className="btn btn-secondary text-xs px-3 py-1.5 rounded-lg disabled:opacity-30"
            >
              Suivant →
            </button>
          </div>
        </div>
      </div>

      <AlertDetailModal
        alert={selectedAlert}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onAssign={handleAssign}
        onStatusChange={handleStatusChange}
      />

      <CreateAlertModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleCreateAlert}
      />
    </div>
  )
}
