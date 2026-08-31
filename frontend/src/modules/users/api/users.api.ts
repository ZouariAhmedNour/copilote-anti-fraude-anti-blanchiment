import apiClient from '@/api/client'
import { API_ENDPOINTS } from '@/app/config/endpoints'
import type { AppRole, UserStatus } from '@/theme/tokens'

export interface UserResponseDto {
  id: string
  firstName: string
  lastName: string
  email: string
  keycloakUserId?: string
  phone?: string
  role: AppRole
  status: UserStatus
  createdBy?: string
  updatedBy?: string
  createdAt?: string
  updatedAt?: string
  lastLogin?: string
}

export interface CreateUserRequestDto {
  firstName: string
  lastName: string
  email: string
  password: string
  phone?: string
  role: AppRole
}

export interface UpdateUserRequestDto {
  firstName: string
  lastName: string
  email: string
  phone?: string
  role: AppRole
  status: UserStatus
}

export const usersApi = {
  getAllUsers: async (): Promise<UserResponseDto[]> => {
    const response = await apiClient.get<UserResponseDto[]>(API_ENDPOINTS.USERS.BASE)
    return response.data
  },

  getUserById: async (id: string): Promise<UserResponseDto> => {
    const response = await apiClient.get<UserResponseDto>(API_ENDPOINTS.USERS.BY_ID(id))
    return response.data
  },

  createUser: async (data: CreateUserRequestDto): Promise<UserResponseDto> => {
    const response = await apiClient.post<UserResponseDto>(API_ENDPOINTS.USERS.BASE, data)
    return response.data
  },

  updateUser: async (id: string, data: UpdateUserRequestDto): Promise<UserResponseDto> => {
    const response = await apiClient.put<UserResponseDto>(API_ENDPOINTS.USERS.BY_ID(id), data)
    return response.data
  },

  deleteUser: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.USERS.BY_ID(id))
  },
}
