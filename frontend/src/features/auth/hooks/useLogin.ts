import { useMutation } from '@tanstack/react-query'
import { authApi } from '../api/auth.api'
import { useAuth } from '../context/AuthContext'
import type { LoginRequest } from '../types'

export function useLogin() {
  const { login } = useAuth()

  return useMutation({
    mutationFn: (credentials: LoginRequest) => authApi.login(credentials),
    onSuccess: (data) => {
      login(data.accessToken)
    },
  })
}