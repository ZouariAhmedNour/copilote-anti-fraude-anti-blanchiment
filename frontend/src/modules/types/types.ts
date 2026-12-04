export interface LoginRequest {
  email: string
  password: string
}

// Reflète le JSON réel renvoyé par le backend (snake_case, mappé depuis Keycloak)
export interface TokenResponse {
  access_token: string
  refresh_token: string
  expires_in: number
  refresh_expires_in: number
  token_type: string
}

export interface ApiErrorResponse {
  timestamp: string
  status: number
  error: string
  message: string
  path: string
  fieldErrors?: Record<string, string> | null
}

export interface AuthUser {
  sub: string
  username: string
  email?: string
  firstName?: string
  lastName?: string
  roles: string[]
}

