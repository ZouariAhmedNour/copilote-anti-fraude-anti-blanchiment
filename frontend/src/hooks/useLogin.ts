import { useMutation } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import { authApi } from '@/modules/auth/api/auth.api'
import { useAuth } from '@/modules/auth/context/AuthContext'
import type { LoginRequest, ApiErrorResponse } from '@/modules/types/types'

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