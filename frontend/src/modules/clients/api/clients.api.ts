import apiClient from '@/api/client'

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
    const response = await apiClient.get<PageResponse<ClientResponseDto>>('/v1/clients', {
      params: { page, size },
    })
    return response.data
  },

  getClientById: async (id: number): Promise<ClientResponseDto> => {
    const response = await apiClient.get<ClientResponseDto>(`/v1/clients/${id}`)
    return response.data
  },

  searchClients: async (lastName: string, page = 0, size = 10): Promise<PageResponse<ClientResponseDto>> => {
    const response = await apiClient.get<PageResponse<ClientResponseDto>>('/v1/clients/search', {
      params: { lastName, page, size },
    })
    return response.data
  },

  createClient: async (data: ClientRequestDto): Promise<ClientResponseDto> => {
    const response = await apiClient.post<ClientResponseDto>('/v1/clients', data)
    return response.data
  },

  updateClient: async (id: number, data: ClientRequestDto): Promise<ClientResponseDto> => {
    const response = await apiClient.put<ClientResponseDto>(`/v1/clients/${id}`, data)
    return response.data
  },

  deleteClient: async (id: number): Promise<void> => {
    await apiClient.delete(`/v1/clients/${id}`)
  },

  getMe: async (): Promise<ClientResponseDto> => {
    const response = await apiClient.get<ClientResponseDto>('/v1/clients/me')
    return response.data
  },
}
