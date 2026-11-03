import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { colors } from '@/theme/tokens'
import { useNotification } from '@/context/NotificationContext'
import type { NotificationItem, NotificationType } from '@/modules/notifications/types'

function formatRelativeTime(isoString: string): string {
  try {
    const diffMs = Date.now() - new Date(isoString).getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return "À l'instant"
    if (diffMins < 60) return `Il y a ${diffMins} min`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `Il y a ${diffHours} h`
    const diffDays = Math.floor(diffHours / 24)
    return `Il y a ${diffDays} j`
  } catch {
    return 'Récemment'
  }
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'ALERT_CREATED':
    case 'ALERT_ASSIGNED':
      return (
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: colors.dangerBg, color: colors.danger }}
        >
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </span>
      )
    case 'INVESTIGATION_OPENED':
    case 'INVESTIGATION_UPDATED':
      return (
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: colors.warningBg, color: colors.warning }}
        >
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
      )
    case 'SAR_SUBMITTED':
      return (
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: colors.purpleBg, color: colors.purple }}
        >
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <path d="M9 15l2 2 4-4" />
          </svg>
        </span>
      )
    default:
      return (
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: colors.infoBg, color: colors.info }}
        >
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        </span>
      )
  }
}

export default function NotificationPopover() {
  const [isOpen, setIsOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  // Consommation directe du contexte global partagé
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  } = useNotification()

  // Fermer au clic extérieur
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [isOpen])

  const handleToggle = () => {
    if (!isOpen) {
      refreshNotifications()
    }
    setIsOpen(!isOpen)
  }

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markAsRead(item.id)
    }
    setIsOpen(false)

    if (item.alertId) {
      // Ouvre directement le detail de l'alerte concernee
      navigate(`/alerts?alertId=${encodeURIComponent(item.alertId)}`)
    } else if (item.alertReference) {
      navigate(`/alerts`)
    } else if (item.type?.includes('INVESTIGATION')) {
      navigate('/investigations')
    }
  }

  const displayedNotifications =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications

  return (
    <div className="relative" ref={containerRef}>
      {/* Bouton cloche */}
      <button
        id="notifications-btn"
        onClick={handleToggle}
        className="relative btn-icon transition-colors"
        aria-label={`Notifications (${unreadCount} non lues)`}
        style={{
          background: isOpen ? colors.bgElevated : undefined,
          color: isOpen ? colors.accentTeal : colors.textSecondary,
        }}
      >
        <svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>

        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center animate-pulse"
            style={{
              background: colors.danger,
              color: '#FFFFFF',
              boxShadow: '0 0 8px rgba(248, 113, 113, 0.6)',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Menu */}
      {isOpen && (
        <div
          className="absolute right-0 mt-3 w-80 sm:w-96 rounded-xl border shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          style={{
            background: colors.bgElevated,
            borderColor: colors.borderMedium,
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
          }}
        >
          {/* Header */}
          <div
            className="p-3.5 border-b flex items-center justify-between"
            style={{ borderColor: colors.borderSubtle, background: colors.bgSurface }}
          >
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-semibold"
                  style={{ background: colors.tealBg, color: colors.accentTeal }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-xs font-medium transition-colors hover:underline"
                style={{ color: colors.accentTeal }}
              >
                Tout marquer lu
              </button>
            )}
          </div>

          {/* Onglets Filtres */}
          <div
            className="flex px-3 pt-2 gap-2 border-b"
            style={{ borderColor: colors.borderSubtle }}
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="pb-2 text-xs font-semibold relative transition-colors"
              style={{
                color: filter === 'all' ? colors.accentTeal : colors.textMuted,
                borderBottom: filter === 'all' ? `2px solid ${colors.accentTeal}` : '2px solid transparent',
              }}
            >
              Toutes ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className="pb-2 text-xs font-semibold relative transition-colors"
              style={{
                color: filter === 'unread' ? colors.accentTeal : colors.textMuted,
                borderBottom: filter === 'unread' ? `2px solid ${colors.accentTeal}` : '2px solid transparent',
              }}
            >
              Non lues ({unreadCount})
            </button>
          </div>

          {/* Liste des notifications */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-borderSubtle divide-opacity-30">
            {displayedNotifications.length === 0 ? (
              <div className="py-10 text-center px-4">
                <div
                  className="w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center opacity-40"
                  style={{ background: colors.borderSubtle }}
                >
                  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 01-3.46 0" />
                  </svg>
                </div>
                <p className="text-sm font-medium" style={{ color: colors.textPrimary }}>
                  Aucune notification
                </p>
                <p className="text-xs mt-1" style={{ color: colors.textMuted }}>
                  Vous êtes à jour sur l'ensemble de vos alertes.
                </p>
              </div>
            ) : (
              displayedNotifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className="p-3.5 flex items-start gap-3 cursor-pointer transition-colors hover:opacity-90"
                  style={{
                    background: item.isRead ? 'transparent' : colors.tealBg,
                  }}
                >
                  {getNotificationIcon(item.type)}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p
                        className="text-xs font-semibold truncate"
                        style={{
                          color: colors.textPrimary,
                          fontWeight: item.isRead ? 500 : 700,
                        }}
                      >
                        {item.title}
                      </p>
                      {!item.isRead && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ background: colors.accentTeal }}
                        />
                      )}
                    </div>

                    <p
                      className="text-xs mt-0.5 line-clamp-2"
                      style={{ color: item.isRead ? colors.textMuted : colors.textSecondary }}
                    >
                      {item.message}
                    </p>

                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-[10px]" style={{ color: colors.textMuted }}>
                        {formatRelativeTime(item.createdAt)}
                      </span>
                      {item.alertReference && (
                        <span
                          className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold"
                          style={{ background: colors.borderSubtle, color: colors.accentTeal }}
                        >
                          {item.alertReference}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div
            className="p-2.5 text-center border-t text-xs font-semibold"
            style={{ borderColor: colors.borderSubtle, background: colors.bgSurface }}
          >
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                navigate('/notifications')
              }}
              className="transition-colors hover:underline"
              style={{ color: colors.accentTeal }}
            >
              Voir toutes les notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
