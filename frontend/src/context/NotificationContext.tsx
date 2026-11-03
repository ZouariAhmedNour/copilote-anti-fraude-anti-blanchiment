/**
 * NotificationContext — Toast & AML Notification Provider
 *
 * Provides:
 * - Application-wide toast messages (success, danger, warning, info)
 * - Centralized AML / System notifications state (notifications list, unreadCount, markAsRead, markAllAsRead)
 * - Single source of truth across Navbar, NotificationsPage, and modals
 */
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import { colors, radius, shadows, zIndex } from '@/theme/tokens'
import type { NotificationItem } from '@/modules/notifications/types'
import {
  fetchMyNotifications,
  fetchUnreadCount,
  markNotificationAsRead as apiMarkAsRead,
  markAllNotificationsAsRead as apiMarkAllAsRead,
  deleteNotification as apiDeleteNotification,
} from '@/modules/notifications/api/notificationApi'

export type ToastType = 'success' | 'danger' | 'warning' | 'info'

export interface ToastMessage {
  id: string
  type: ToastType
  title: string
  message?: string
}

interface NotificationContextType {
  // Toast notifications
  notify: (type: ToastType, title: string, message?: string, duration?: number) => void
  success: (title: string, message?: string) => void
  error: (title: string, message?: string) => void
  warning: (title: string, message?: string) => void
  info: (title: string, message?: string) => void
  dismiss: (id: string) => void

  // AML / System Notifications state
  notifications: NotificationItem[]
  unreadCount: number
  loadingNotifications: boolean
  refreshNotifications: () => Promise<void>
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  removeNotification: (id: string) => Promise<void>
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

const TYPE_STYLES: Record<ToastType, { bg: string; border: string; text: string; icon: string }> = {
  success: {
    bg: colors.successBg,
    border: colors.success,
    text: colors.success,
    icon: '✓',
  },
  danger: {
    bg: colors.dangerBg,
    border: colors.danger,
    text: colors.danger,
    icon: '✕',
  },
  warning: {
    bg: colors.warningBg,
    border: colors.warning,
    text: colors.warning,
    icon: '⚠',
  },
  info: {
    bg: colors.infoBg,
    border: colors.info,
    text: colors.info,
    icon: 'ℹ',
  },
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  // --- Toasts State ---
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback(
    (type: ToastType, title: string, message?: string, duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const newToast: ToastMessage = { id, type, title, message }
      setToasts((prev) => [...prev, newToast])

      if (duration > 0) {
        setTimeout(() => {
          dismiss(id)
        }, duration)
      }
    },
    [dismiss]
  )

  const success = useCallback((title: string, message?: string) => notify('success', title, message), [notify])
  const error = useCallback((title: string, message?: string) => notify('danger', title, message), [notify])
  const warning = useCallback((title: string, message?: string) => notify('warning', title, message), [notify])
  const info = useCallback((title: string, message?: string) => notify('info', title, message), [notify])

  // --- AML / System Notifications State ---
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [loadingNotifications, setLoadingNotifications] = useState<boolean>(false)

  const refreshNotifications = useCallback(async () => {
    setLoadingNotifications(true)
    try {
      const [resPage, count] = await Promise.all([
        fetchMyNotifications(0, 30),
        fetchUnreadCount(),
      ])
      setNotifications(resPage.content || [])
      setUnreadCount(count)
    } catch {
      // ignore
    } finally {
      setLoadingNotifications(false)
    }
  }, [])

  const markAsRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))
    try {
      await apiMarkAsRead(id)
    } catch {
      // Echec serveur : on resynchronise avec l'etat reel plutot que de mentir
      void refreshNotifications()
    }
  }, [refreshNotifications])

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
    try {
      await apiMarkAllAsRead()
      success('Notifications mises à jour', 'Toutes les notifications ont été marquées comme lues.')
    } catch {
      void refreshNotifications()
    }
  }, [success, refreshNotifications])

  const removeNotification = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    try {
      await apiDeleteNotification(id)
      info('Notification supprimée')
    } catch {
      void refreshNotifications()
    }
  }, [info, refreshNotifications])

  // Polling doux des notifications toutes les 45 secondes
  useEffect(() => {
    refreshNotifications()
    const interval = setInterval(refreshNotifications, 45000)
    return () => clearInterval(interval)
  }, [refreshNotifications])

  return (
    <NotificationContext.Provider
      value={{
        notify,
        success,
        error,
        warning,
        info,
        dismiss,
        notifications,
        unreadCount,
        loadingNotifications,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        removeNotification,
      }}
    >
      {children}

      {/* Fixed Toast Container */}
      <div
        style={{
          position: 'fixed',
          top: 20,
          right: 20,
          zIndex: zIndex.toast,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxWidth: 420,
          width: 'calc(100vw - 40px)',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((toast) => {
          const style = TYPE_STYLES[toast.type]
          return (
            <div
              key={toast.id}
              style={{
                pointerEvents: 'auto',
                background: colors.bgElevated,
                border: `1px solid ${style.border}`,
                boxShadow: shadows.modal,
                borderRadius: radius.lg,
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                animation: 'fadeIn 200ms ease-out',
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: style.bg,
                  color: style.text,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 'bold',
                  flexShrink: 0,
                  marginTop: 2,
                }}
              >
                {style.icon}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: colors.textPrimary }}>
                  {toast.title}
                </p>
                {toast.message && (
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: colors.textMuted, lineHeight: 1.4 }}>
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                onClick={() => dismiss(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: colors.textFaint,
                  cursor: 'pointer',
                  fontSize: 14,
                  padding: 2,
                  lineHeight: 1,
                }}
                aria-label="Fermer"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider')
  }
  return context
}
