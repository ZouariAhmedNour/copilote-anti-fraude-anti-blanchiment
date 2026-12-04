import apiClient from '@/api/client'
import { API_ENDPOINTS } from '@/app/config/endpoints'

export interface ClientResponseDto {
  id: number
  keycloakId?: string
  firstName: string
  lastName: string
  email: string
  phoneNumber?: string
  identityNumber?: string
  dateOfBirth?: string
  nationality?: string
  address?: string
  riskScore?: number
  status?: string
  creationDate?: string
  createdAt?: string
}

export interface ClientRequestDto {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  identityNumber: string
  dateOfBirth: string
  nationality: string
  address: string
  password?: string
  riskScore?: number
  status?: string
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const clientsApi = {
  getAllClients: async (page = 0, size = 10): Promise<PageResponse<ClientResponseDto>> => {
    const response = await apiClient.get<PageResponse<ClientResponseDto>>(API_ENDPOINTS.CLIENTS.BASE, {
      params: { page, size },
    })
    return response.data
  },

  getClientById: async (id: number): Promise<ClientResponseDto> => {
    const response = await apiClient.get<ClientResponseDto>(API_ENDPOINTS.CLIENTS.BY_ID(id))
    return response.data
  },

  searchClients: async (lastName: string, page = 0, size = 10): Promise<PageResponse<ClientResponseDto>> => {
    const response = await apiClient.get<PageResponse<ClientResponseDto>>(API_ENDPOINTS.CLIENTS.SEARCH, {
      params: { lastName, page, size },
    })
    return response.data
  },

  createClient: async (data: ClientRequestDto): Promise<ClientResponseDto> => {
    const response = await apiClient.post<ClientResponseDto>(API_ENDPOINTS.CLIENTS.BASE, data)
    return response.data
  },

  updateClient: async (id: number, data: ClientRequestDto): Promise<ClientResponseDto> => {
    const response = await apiClient.put<ClientResponseDto>(API_ENDPOINTS.CLIENTS.BY_ID(id), data)
    return response.data
  },

  deleteClient: async (id: number): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.CLIENTS.BY_ID(id))
  },

  getMe: async (): Promise<ClientResponseDto> => {
    const response = await apiClient.get<ClientResponseDto>(API_ENDPOINTS.CLIENTS.ME)
    return response.data
  },
}

export const fetchClientById = (id: number) => clientsApi.getClientById(id)
