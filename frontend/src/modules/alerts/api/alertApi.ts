import apiClient from '@/api/client'
import type {
  AlertDetailResponseDto,
  AlertFilterParams,
  AlertResponseDto,
  AlertStatsDto,
  AssignAlertRequestDto,
  CreateAlertRequestDto,
  PageResponse,
  UpdateAlertStatusDto,
} from '../types'

const BASE = '/v1/alerts'

/**
 * Aucune donnee de secours (mock) : en cas d'erreur backend, l'ecran affichait
 * cinq alertes inventees (« Karim Mansour »...) qui masquaient le vrai probleme.
 * Les erreurs remontent maintenant a la page, qui affiche un message.
 */
export async function fetchAlerts(params: AlertFilterParams = {}): Promise<PageResponse<AlertResponseDto>> {
  const { data } = await apiClient.get<PageResponse<AlertResponseDto>>(BASE, { params })
  return data
}

export async function fetchAlertById(id: string): Promise<AlertDetailResponseDto> {
  const { data } = await apiClient.get<AlertDetailResponseDto>(`${BASE}/${id}`)
  return data
}

export async function createAlert(dto: CreateAlertRequestDto): Promise<AlertResponseDto> {
  const { data } = await apiClient.post<AlertResponseDto>(BASE, dto)
  return data
}

export async function assignAlert(id: string, dto: AssignAlertRequestDto): Promise<AlertDetailResponseDto> {
  const { data } = await apiClient.post<AlertDetailResponseDto>(`${BASE}/${id}/assign`, dto)
  return data
}

export async function updateAlertStatus(id: string, dto: UpdateAlertStatusDto): Promise<AlertDetailResponseDto> {
  const { data } = await apiClient.patch<AlertDetailResponseDto>(`${BASE}/${id}/status`, dto)
  return data
}

export async function fetchAlertStats(): Promise<AlertStatsDto> {
  const { data } = await apiClient.get<AlertStatsDto>(`${BASE}/stats`)
  return data
}

export interface AssignableUser {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
}

/** Vrais utilisateurs assignables (remplace la liste d'analystes inventee). */
export async function fetchAssignableUsers(): Promise<AssignableUser[]> {
  const { data } = await apiClient.get<AssignableUser[]>(`${BASE}/assignable-users`)
  return data
}
