export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type AlertStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'UNDER_REVIEW'
  | 'RESOLVED'
  | 'FALSE_POSITIVE'
  | 'ESCALATED'

export interface AlertResponseDto {
  id: string
  reference: string
  title: string
  description?: string
  severity: AlertSeverity
  status: AlertStatus
  riskScore: number
  clientId?: number
  clientName?: string
  clientEmail?: string
  transactionId?: number
  transactionReference?: string
  transactionAmount?: number
  transactionCurrency?: string
  assignedToId?: string
  assignedToName?: string
  assignedToEmail?: string
  createdAt: string
  updatedAt?: string
}

export interface AlertAssignmentResponseDto {
  id: string
  alertId: string
  assignedToId: string
  assignedToName?: string
  assignedToEmail?: string
  assignedById?: string
  assignedByName?: string
  assignedAt: string
  unassignedAt?: string
  reason?: string
}

export interface AlertDetailResponseDto {
  id: string
  reference: string
  title: string
  description?: string
  severity: AlertSeverity
  status: AlertStatus
  riskScore: number
  createdAt: string
  updatedAt?: string

  // Client
  clientId?: number
  clientFirstName?: string
  clientLastName?: string
  clientEmail?: string
  clientPhone?: string
  clientIdentityNumber?: string
  clientRiskScore?: number

  // Transaction
  transactionId?: number
  transactionReference?: string
  transactionAmount?: number
  transactionCurrency?: string
  transactionMotif?: string
  transactionType?: string
  transactionStatus?: string
  transactionDate?: string
  sourceAccountNumber?: string
  beneficiaryName?: string
  beneficiaryBank?: string
  beneficiaryCountry?: string

  // Assignee
  assignedToId?: string
  assignedToName?: string
  assignedToEmail?: string
  assignedToRole?: string

  // Investigation / Dossier
  investigationCaseId?: number
  investigationCaseReference?: string

  // History
  assignments: AlertAssignmentResponseDto[]
}

export interface AlertStatsDto {
  totalAlerts: number
  newAlerts: number
  assignedAlerts: number
  underReviewAlerts: number
  resolvedAlerts: number
  falsePositiveAlerts: number
  escalatedAlerts: number
  criticalSeverityAlerts: number
  highSeverityAlerts: number
}

export interface AlertFilterParams {
  status?: AlertStatus
  severity?: AlertSeverity
  clientId?: number
  assignedToId?: string
  query?: string
  page?: number
  size?: number
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export interface AssignAlertRequestDto {
  assignedToId: string
  reason?: string
}

export interface UpdateAlertStatusDto {
  status: AlertStatus
  comment?: string
}

export interface CreateAlertRequestDto {
  title: string
  description?: string
  severity: AlertSeverity
  riskScore: number
  clientId?: number
  transactionId?: number
  assignedToId?: string
}
