export type NotificationType =
  | 'ALERT_CREATED'
  | 'ALERT_ASSIGNED'
  | 'INVESTIGATION_OPENED'
  | 'INVESTIGATION_UPDATED'
  | 'SAR_SUBMITTED'
  | 'SYSTEM'
  | 'GENERAL'

export interface NotificationItem {
  id: string
  title: string
  message: string
  type: NotificationType
  isRead: boolean
  createdAt: string
  userId?: string
  alertId?: string
  alertReference?: string
}

export interface UnreadCountResponse {
  unreadCount: number
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}
