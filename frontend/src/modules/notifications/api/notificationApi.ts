import apiClient from '@/api/client'
import type { NotificationItem, PageResponse, UnreadCountResponse } from '../types'

/**
 * Appels REST du module notifications.
 *
 * Aucune donnee de secours (mock) : auparavant, la moindre erreur du backend
 * affichait trois fausses notifications et un compteur fige a 2. Cliquer dessus
 * echouait silencieusement, puis le rafraichissement suivant remplacait tout par
 * la vraie liste (vide) — d'ou l'impression que « tout se supprime ».
 * Desormais les erreurs remontent et le contexte les gere.
 */
const BASE = '/v1/notifications'

export async function fetchMyNotifications(page = 0, size = 20): Promise<PageResponse<NotificationItem>> {
  const { data } = await apiClient.get<PageResponse<NotificationItem>>(`${BASE}/me`, {
    params: { page, size },
  })
  return data
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await apiClient.get<UnreadCountResponse>(`${BASE}/me/unread/count`)
  return data.unreadCount
}

export async function markNotificationAsRead(id: string): Promise<void> {
  await apiClient.patch(`${BASE}/${id}/read`)
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await apiClient.patch(`${BASE}/me/read-all`)
}

export async function deleteNotification(id: string): Promise<void> {
  await apiClient.delete(`${BASE}/${id}`)
}
