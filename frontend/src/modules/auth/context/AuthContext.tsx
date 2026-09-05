import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { TokenResponse, AuthUser } from '../../types/types'
import { decodeJwt } from '../../../utils/jwt'
import { persistTokens, readTokens, clearTokens } from '../../../utils/tokenStorage'

interface AuthContextType {
  user: AuthUser | null
  accessToken: string | null
  isAuthenticated: boolean
  isInitializing: boolean
  login: (tokens: TokenResponse) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function buildUser(accessToken: string): AuthUser | null {
  try {
    const claims = decodeJwt<any>(accessToken)
    return {
      sub: claims.sub,
      username: claims.preferred_username ?? claims.sub,
      email: claims.email,
      firstName: claims.given_name,
      lastName: claims.family_name,
      roles: claims.realm_access?.roles ?? [],
    }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  const logout = () => {
    clearTokens()
    setAccessToken(null)
    setUser(null)
  }

  const login = (tokens: TokenResponse) => {
    const now = Date.now()
    persistTokens({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: now + tokens.expires_in * 1000,
      refreshExpiresAt: now + tokens.refresh_expires_in * 1000,
    })
    setAccessToken(tokens.access_token)
    setUser(buildUser(tokens.access_token))
  }

  // Restauration de session au chargement (F5, nouvel onglet...)
  useEffect(() => {
    const stored = readTokens()
    if (stored) {
      setAccessToken(stored.accessToken)
      setUser(buildUser(stored.accessToken))
    }
    setIsInitializing(false)

    // Déclenché par l'interceptor axios quand le refresh échoue
    const handleForcedLogout = () => logout()
    window.addEventListener('auth:logout', handleForcedLogout)
    return () => window.removeEventListener('auth:logout', handleForcedLogout)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: !!accessToken,
        isInitializing,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}