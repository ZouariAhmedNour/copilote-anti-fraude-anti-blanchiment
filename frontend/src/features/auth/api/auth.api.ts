import apiClient from '@/api/client'
import type { LoginRequest, LoginResponse } from '../types'

export const authApi = {
  login: (credentials: LoginRequest) =>
    apiClient
      .post<LoginResponse>('/auth/login', credentials)
      .then((res) => res.data),
}