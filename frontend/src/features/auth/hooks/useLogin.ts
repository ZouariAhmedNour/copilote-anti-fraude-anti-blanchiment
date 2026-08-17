import { useMutation } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import { authApi } from '../api/auth.api'
import { useAuth } from '../context/AuthContext'
import type { LoginRequest, ApiErrorResponse } from '../types'

export function useLogin() {
  const { login } = useAuth()

  return useMutation<
    Awaited<ReturnType<typeof authApi.login>>,
    AxiosError<ApiErrorResponse>,
    LoginRequest
  >({
    mutationFn: (credentials) => authApi.login(credentials),
    onSuccess: (data) => login(data),
  })
}