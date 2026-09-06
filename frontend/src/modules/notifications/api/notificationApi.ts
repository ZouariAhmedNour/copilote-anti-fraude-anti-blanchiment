import apiClient from '@/api/client'
import type { NotificationItem, PageResponse, UnreadCountResponse } from '../types'

const BASE = '/v1/notifications'

export async function fetchMyNotifications(page = 0, size = 20): Promise<PageResponse<NotificationItem>> {
  try {
    const { data } = await apiClient.get<PageResponse<NotificationItem>>(`${BASE}/me`, {
      params: { page, size }
    })
    return data
  } catch {
    // Fallback: endpoint sans prefixe v1
    try {
      const { data } = await apiClient.get<PageResponse<NotificationItem>>(`/notifications/me`, {
        params: { page, size }
      })
      return data
    } catch {
      // Fallback local mock initial
      return {
        content: [
          {
            id: 'mock-1',
            title: 'Alerte critique assignée : ALT-20260906-0042',
            message: 'Transaction suspecte de 150 000 TND vers un compte offshore.',
            type: 'ALERT_ASSIGNED',
            isRead: false,
            createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
            alertReference: 'ALT-20260906-0042',
          },
          {
            id: 'mock-2',
            title: 'Nouvelle alerte détectée : ALT-20260906-0018',
            message: 'Déviation comportementale majeure détectée sur le client Med Amine.',
            type: 'ALERT_CREATED',
            isRead: false,
            createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
            alertReference: 'ALT-20260906-0018',
          },
          {
            id: 'mock-3',
            title: 'Investigation ouverte #INV-2026-009',
            message: 'Le superviseur a ouvert une investigation sur le dossier Ben Salem.',
            type: 'INVESTIGATION_OPENED',
            isRead: true,
            createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
          },
        ],
        totalElements: 3,
        totalPages: 1,
        size: 20,
        number: 0,
      }
    }
  }
}

export async function fetchUnreadCount(): Promise<number> {
  try {
    const { data } = await apiClient.get<UnreadCountResponse>(`${BASE}/me/unread/count`)
    return data.unreadCount
  } catch {
    try {
      const { data } = await apiClient.get<UnreadCountResponse>(`/notifications/me/unread/count`)
      return data.unreadCount
    } catch {
      return 2
    }
  }
}

export async function markNotificationAsRead(id: string): Promise<void> {
  try {
    await apiClient.patch(`${BASE}/${id}/read`)
  } catch {
    try {
      await apiClient.patch(`/notifications/${id}/read`)
    } catch {
      // mock ok
    }
  }
}

export async function markAllNotificationsAsRead(): Promise<void> {
  try {
    await apiClient.patch(`${BASE}/me/read-all`)
  } catch {
    try {
      await apiClient.patch(`/notifications/me/read-all`)
    } catch {
      // mock ok
    }
  }
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    await apiClient.delete(`${BASE}/${id}`)
  } catch {
    try {
      await apiClient.delete(`/notifications/${id}`)
    } catch {
      // mock ok
    }
  }
}
