import apiClient from '@/api/client'
import type { PageResponse } from '@/modules/clients/api/clients.api'

export type AccountType = 'COURANT' | 'EPARGNE' | 'PROFESSIONNEL'
export type AccountCurrency = 'TND' | 'EUR' | 'USD'
export type AccountStatus = 'ACTIVE' | 'BLOCKED' | 'CLOSED'

export interface AccountResponseDto {
  id: number
  accountNumber: string
  type: AccountType
  balance: number
  currency: AccountCurrency
  creationDate: string
  status: AccountStatus
  clientId: number
}

export interface AccountRequestDto {
  clientId: number
  type?: AccountType
  initialBalance?: number
  currency?: AccountCurrency
}

export const accountsApi = {
  getAllAccounts: async (page = 0, size = 10): Promise<PageResponse<AccountResponseDto>> => {
    const response = await apiClient.get<PageResponse<AccountResponseDto>>('/v1/accounts', {
      params: { page, size },
    })
    return response.data
  },

  getAccountById: async (id: number): Promise<AccountResponseDto> => {
    const response = await apiClient.get<AccountResponseDto>(`/v1/accounts/${id}`)
    return response.data
  },

  getAccountByNumber: async (accountNumber: string): Promise<AccountResponseDto> => {
    const response = await apiClient.get<AccountResponseDto>(`/v1/accounts/number/${accountNumber}`)
    return response.data
  },

  getAccountsByClientId: async (clientId: number, page = 0, size = 10): Promise<PageResponse<AccountResponseDto>> => {
    const response = await apiClient.get<PageResponse<AccountResponseDto>>(`/v1/accounts/client/${clientId}`, {
      params: { page, size },
    })
    return response.data
  },

  generateAccount: async (clientId: number): Promise<AccountResponseDto> => {
    const response = await apiClient.post<AccountResponseDto>(`/v1/accounts/generate/${clientId}`)
    return response.data
  },

  createAccount: async (data: AccountRequestDto): Promise<AccountResponseDto> => {
    const response = await apiClient.post<AccountResponseDto>('/v1/accounts', data)
    return response.data
  },

  updateAccountStatus: async (id: number, status: AccountStatus): Promise<AccountResponseDto> => {
    const response = await apiClient.patch<AccountResponseDto>(`/v1/accounts/${id}/status`, null, {
      params: { status },
    })
    return response.data
  },

  deleteAccount: async (id: number): Promise<void> => {
    await apiClient.delete(`/v1/accounts/${id}`)
  },
}
