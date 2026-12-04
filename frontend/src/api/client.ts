import axios from 'axios'
import {
  getAccessToken,
  getRefreshToken,
  persistTokens,
  clearTokens,
} from '@/utils/tokenStorage'
import type { TokenResponse } from '@/modules/types/types'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
})

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Ne force 'application/json' que si ce n'est PAS un FormData
  // (upload de fichier), sinon Axios ne peut pas générer le bon
  // boundary pour multipart/form-data.
  if (!(config.data instanceof FormData) && !config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json'
  }

  return config
})

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return null

  try {
    // Instance axios brute (pas apiClient) pour éviter une boucle
    // d'interceptors si le refresh lui-même échoue en 401.
    const { data } = await axios.post<TokenResponse>(
      `${apiClient.defaults.baseURL}/auth/refresh`,
      { refreshToken }
    )
    const now = Date.now()
    persistTokens({
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: now + data.expires_in * 1000,
      refreshExpiresAt: now + data.refresh_expires_in * 1000,
    })
    return data.access_token
  } catch {
    clearTokens()
    window.dispatchEvent(new Event('auth:logout'))
    return null
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null
        })
      }

      const newToken = await refreshPromise
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return apiClient(originalRequest)
      }
    }
    return Promise.reject(error)
  }
)

export default apiClient