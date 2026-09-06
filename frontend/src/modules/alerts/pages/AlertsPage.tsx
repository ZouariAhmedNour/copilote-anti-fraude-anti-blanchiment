import { useState, useEffect, useCallback } from 'react'
import { colors } from '@/theme/tokens'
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
  const [selectedAlert, setSelectedAlert] = useState<AlertDetailResponseDto | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  // Filtres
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

      setAlerts(pageRes.content)
      setTotalElements(pageRes.totalElements)
      setStats(statsRes)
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

  const handleRowClick = async (alertId: string) => {
    try {
      const detail = await fetchAlertById(alertId)
      setSelectedAlert(detail)
      setIsDetailOpen(true)
    } catch {
      // ignore
    }
  }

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
    <div className="p-4 lg:p-8 max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary }}>
            Supervision des Alertes
          </h1>
          <p className="text-sm mt-1" style={{ color: colors.textMuted }}>
            File de traitement des alertes de blanchiment d'argent et détection de fraude.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-bold shadow-sm transition-all active:scale-95"
            style={{
              background: colors.accentTeal,
              color: '#0B1220',
            }}
          >
            + Nouvelle Alerte
          </button>
          <button
            type="button"
            onClick={() => loadAlerts()}
            className="btn-icon w-auto px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-semibold border transition-all"
            style={{
              borderColor: colors.borderMedium,
              background: colors.bgSurface,
              color: colors.textPrimary,
            }}
          >
            <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
            </svg>
            Actualiser
          </button>
        </div>
      </div>

      {/* KPI Cards Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total */}
        <div
          onClick={() => { setStatusFilter(''); setSeverityFilter(''); }}
          className="p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: colors.bgSurface,
            borderColor: !statusFilter && !severityFilter ? colors.accentTeal : colors.borderSubtle,
          }}
        >
          <div className="text-xs uppercase font-semibold tracking-wider" style={{ color: colors.textMuted }}>
            Total Alertes
          </div>
          <div className="text-2xl font-black mt-1" style={{ color: colors.textPrimary }}>
            {stats?.totalAlerts ?? alerts.length}
          </div>
        </div>

        {/* Nouvelles */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'NEW' ? '' : 'NEW')}
          className="p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: colors.bgSurface,
            borderColor: statusFilter === 'NEW' ? '#38BDF8' : colors.borderSubtle,
          }}
        >
          <div className="text-xs uppercase font-semibold tracking-wider text-sky-400">
            Nouvelles
          </div>
          <div className="text-2xl font-black mt-1 text-sky-400">
            {stats?.newAlerts ?? 0}
          </div>
        </div>

        {/* En cours */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'UNDER_REVIEW' ? '' : 'UNDER_REVIEW')}
          className="p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: colors.bgSurface,
            borderColor: statusFilter === 'UNDER_REVIEW' ? colors.warning : colors.borderSubtle,
          }}
        >
          <div className="text-xs uppercase font-semibold tracking-wider" style={{ color: colors.warning }}>
            En Analyse
          </div>
          <div className="text-2xl font-black mt-1" style={{ color: colors.warning }}>
            {stats?.underReviewAlerts ?? 0}
          </div>
        </div>

        {/* Critiques */}
        <div
          onClick={() => setSeverityFilter(severityFilter === 'CRITICAL' ? '' : 'CRITICAL')}
          className="p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: colors.bgSurface,
            borderColor: severityFilter === 'CRITICAL' ? colors.danger : colors.borderSubtle,
          }}
        >
          <div className="text-xs uppercase font-semibold tracking-wider" style={{ color: colors.danger }}>
            Critiques
          </div>
          <div className="text-2xl font-black mt-1" style={{ color: colors.danger }}>
            {stats?.criticalSeverityAlerts ?? 0}
          </div>
        </div>

        {/* Escaladées */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'ESCALATED' ? '' : 'ESCALATED')}
          className="p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: colors.bgSurface,
            borderColor: statusFilter === 'ESCALATED' ? colors.purple : colors.borderSubtle,
          }}
        >
          <div className="text-xs uppercase font-semibold tracking-wider" style={{ color: colors.purple }}>
            Escaladées
          </div>
          <div className="text-2xl font-black mt-1" style={{ color: colors.purple }}>
            {stats?.escalatedAlerts ?? 0}
          </div>
        </div>

        {/* Résolues */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'RESOLVED' ? '' : 'RESOLVED')}
          className="p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: colors.bgSurface,
            borderColor: statusFilter === 'RESOLVED' ? colors.success : colors.borderSubtle,
          }}
        >
          <div className="text-xs uppercase font-semibold tracking-wider" style={{ color: colors.success }}>
            Résolues
          </div>
          <div className="text-2xl font-black mt-1" style={{ color: colors.success }}>
            {stats?.resolvedAlerts ?? 0}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        className="p-4 rounded-xl border flex flex-col md:flex-row items-center gap-4"
        style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
      >
        {/* Search */}
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par référence, titre, client, transaction..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs border focus:outline-none transition-colors"
            style={{
              background: colors.bgElevated,
              borderColor: colors.borderMedium,
              color: colors.textPrimary,
            }}
          />
          <svg
            className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as AlertStatus)
              setPage(0)
            }}
            className="px-3 py-2 rounded-xl text-xs border font-medium focus:outline-none"
            style={{
              background: colors.bgElevated,
              borderColor: colors.borderMedium,
              color: colors.textPrimary,
            }}
          >
            <option value="">Tous les statuts</option>
            <option value="NEW">Nouvelle</option>
            <option value="ASSIGNED">Assignée</option>
            <option value="UNDER_REVIEW">En analyse</option>
            <option value="RESOLVED">Résolue</option>
            <option value="FALSE_POSITIVE">Faux positif</option>
            <option value="ESCALATED">Escaladée</option>
          </select>

          {/* Severity Filter */}
          <select
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value as AlertSeverity)
              setPage(0)
            }}
            className="px-3 py-2 rounded-xl text-xs border font-medium focus:outline-none"
            style={{
              background: colors.bgElevated,
              borderColor: colors.borderMedium,
              color: colors.textPrimary,
            }}
          >
            <option value="">Toutes sévérités</option>
            <option value="CRITICAL">Critique</option>
            <option value="HIGH">Élevée</option>
            <option value="MEDIUM">Moyenne</option>
            <option value="LOW">Faible</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div
        className="rounded-2xl border overflow-hidden shadow-sm"
        style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className="border-b uppercase font-bold text-[11px] tracking-wider"
                style={{ borderColor: colors.borderSubtle, background: colors.bgElevated, color: colors.textMuted }}
              >
                <th className="p-4">Réf & Sévérité</th>
                <th className="p-4">Titre de l'alerte</th>
                <th className="p-4">Score Risque</th>
                <th className="p-4">Client Concerné</th>
                <th className="p-4">Transaction</th>
                <th className="p-4">Assigné à</th>
                <th className="p-4">Statut</th>
                <th className="p-4">Date</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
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
                      className="cursor-pointer transition-colors hover:bg-white/[0.02]"
                    >
                      {/* Réf & Sévérité */}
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

                      {/* Titre & Description */}
                      <td className="p-4 max-w-xs">
                        <p className="font-semibold line-clamp-1" style={{ color: colors.textPrimary }}>
                          {item.title}
                        </p>
                        <p className="text-[11px] line-clamp-1 mt-0.5" style={{ color: colors.textMuted }}>
                          {item.description || 'Aucune description'}
                        </p>
                      </td>

                      {/* Score Risque */}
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

                      {/* Client */}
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

                      {/* Transaction */}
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

                      {/* Assigné */}
                      <td className="p-4">
                        {item.assignedToName ? (
                          <div className="flex items-center gap-2">
                            <span
                              className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px]"
                              style={{ background: colors.accentTeal, color: '#0B1220' }}
                            >
                              {item.assignedToName[0]}
                            </span>
                            <span className="font-medium" style={{ color: colors.textPrimary }}>
                              {item.assignedToName}
                            </span>
                          </div>
                        ) : (
                          <span className="italic" style={{ color: colors.textMuted }}>
                            Non assigné
                          </span>
                        )}
                      </td>

                      {/* Statut */}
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

                      {/* Date */}
                      <td className="p-4 text-[11px]" style={{ color: colors.textMuted }}>
                        {new Date(item.createdAt).toLocaleDateString('fr-FR')}
                      </td>

                      {/* Action */}
                      <td className="p-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRowClick(item.id)
                          }}
                          className="px-3 py-1 rounded-lg text-xs font-semibold border transition-all hover:bg-white/5"
                          style={{ borderColor: colors.accentTeal, color: colors.accentTeal }}
                        >
                          Détails
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer pagination */}
        <div
          className="p-4 border-t flex items-center justify-between text-xs"
          style={{ borderColor: colors.borderSubtle, background: colors.bgElevated }}
        >
          <span style={{ color: colors.textMuted }}>
            Affichage de {alerts.length} sur {totalElements} alertes
          </span>

          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-lg border font-semibold disabled:opacity-30"
              style={{ borderColor: colors.borderMedium, color: colors.textSecondary }}
            >
              Précédent
            </button>
            <span className="font-bold px-2" style={{ color: colors.textPrimary }}>
              Page {page + 1}
            </span>
            <button
              disabled={(page + 1) * pageSize >= totalElements}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border font-semibold disabled:opacity-30"
              style={{ borderColor: colors.borderMedium, color: colors.textSecondary }}
            >
              Suivant
            </button>
          </div>
        </div>
      </div>

      {/* Modal Détail Alerte */}
      <AlertDetailModal
        alert={selectedAlert}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onAssign={handleAssign}
        onStatusChange={handleStatusChange}
      />

      {/* Modal Création Alerte */}
      <CreateAlertModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleCreateAlert}
      />
    </div>
  )
}
