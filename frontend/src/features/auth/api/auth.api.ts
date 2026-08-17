import apiClient from '@/api/client'
import type { LoginRequest, TokenResponse } from '../types'

export const authApi = {
  login: (credentials: LoginRequest) =>
    apiClient
      .post<TokenResponse>('/auth/login', credentials)
      .then((res) => res.data),

  refresh: (refreshToken: string) =>
    apiClient
      .post<TokenResponse>('/auth/refresh', { refreshToken })
      .then((res) => res.data),
}