import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { colors } from '@/theme/tokens'
import { useNotification } from '@/context/NotificationContext'
import type { NotificationItem } from '../types'

export default function NotificationsPage() {
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const navigate = useNavigate()

  // Consommation du contexte global
  const {
    notifications,
    loadingNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
    refreshNotifications,
  } = useNotification()

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markAsRead(item.id)
    }
    if (item.alertReference || item.alertId) {
      navigate('/alerts')
    } else if (item.type.includes('INVESTIGATION')) {
      navigate('/investigations')
    }
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    await removeNotification(id)
  }

  const filteredNotifications = notifications.filter((n) => {
    if (unreadOnly && n.isRead) return false
    if (typeFilter && !n.type.includes(typeFilter)) return false
    return true
  })

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary }}>
            Centre de Notifications
          </h1>
          <p className="text-sm mt-1" style={{ color: colors.textMuted }}>
            Historique complet des alertes, assignations et événements de supervision.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={markAllAsRead}
            className="px-4 py-2 rounded-xl text-xs font-semibold border transition-colors hover:bg-white/5"
            style={{ borderColor: colors.borderMedium, color: colors.textSecondary }}
          >
            Tout marquer comme lu
          </button>
          <button
            type="button"
            onClick={() => refreshNotifications()}
            className="btn-icon w-auto px-4 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2"
            style={{ borderColor: colors.borderMedium, background: colors.bgSurface, color: colors.textPrimary }}
          >
            Actualiser
          </button>
        </div>
      </div>

      {/* Filtres */}
      <div
        className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3"
        style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
            style={{
              borderColor: !typeFilter ? colors.accentTeal : colors.borderMedium,
              background: !typeFilter ? colors.tealBg : 'transparent',
              color: !typeFilter ? colors.accentTeal : colors.textMuted,
            }}
          >
            Toutes
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('ALERT')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
            style={{
              borderColor: typeFilter === 'ALERT' ? colors.danger : colors.borderMedium,
              background: typeFilter === 'ALERT' ? colors.dangerBg : 'transparent',
              color: typeFilter === 'ALERT' ? colors.danger : colors.textMuted,
            }}
          >
            Alertes
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('INVESTIGATION')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
            style={{
              borderColor: typeFilter === 'INVESTIGATION' ? colors.warning : colors.borderMedium,
              background: typeFilter === 'INVESTIGATION' ? colors.warningBg : 'transparent',
              color: typeFilter === 'INVESTIGATION' ? colors.warning : colors.textMuted,
            }}
          >
            Investigations
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('SYSTEM')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
            style={{
              borderColor: typeFilter === 'SYSTEM' ? colors.info : colors.borderMedium,
              background: typeFilter === 'SYSTEM' ? colors.infoBg : 'transparent',
              color: typeFilter === 'SYSTEM' ? colors.info : colors.textMuted,
            }}
          >
            Système
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: colors.textSecondary }}>
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="rounded border-gray-700 bg-gray-900 text-teal-400"
          />
          Afficher uniquement non lues
        </label>
      </div>

      {/* Liste */}
      <div
        className="rounded-2xl border divide-y divide-white/5 overflow-hidden shadow-sm"
        style={{ background: colors.bgSurface, borderColor: colors.borderSubtle }}
      >
        {loadingNotifications ? (
          <div className="p-12 text-center" style={{ color: colors.textMuted }}>
            Chargement de vos notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
              Aucune notification dans cette vue
            </p>
            <p className="text-xs mt-1" style={{ color: colors.textMuted }}>
              Toutes les notifications correspondant aux filtres sélectionnés ont été consultées.
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => (
            <div
              key={item.id}
              onClick={() => handleItemClick(item)}
              className="p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors hover:bg-white/[0.02]"
              style={{
                background: item.isRead ? 'transparent' : 'rgba(45, 212, 191, 0.04)',
              }}
            >
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <div
                  className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                  style={{
                    background: item.isRead ? 'transparent' : colors.accentTeal,
                  }}
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                      {item.title}
                    </p>
                    {item.alertReference && (
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded" style={{ background: colors.bgElevated, color: colors.accentTeal }}>
                        {item.alertReference}
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: colors.textMuted }}>
                    {item.message}
                  </p>
                  <p className="text-[10px]" style={{ color: colors.textFaint }}>
                    {new Date(item.createdAt).toLocaleString('fr-FR')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => handleDelete(e, item.id)}
                className="text-gray-500 hover:text-red-400 text-xs p-1.5 rounded-lg transition-colors"
                title="Supprimer la notification"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
