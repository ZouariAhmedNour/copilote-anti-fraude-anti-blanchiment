const STORAGE_KEY = 'auth_tokens'

export interface StoredTokens {
  accessToken: string
  refreshToken: string
  expiresAt: number        // epoch ms
  refreshExpiresAt: number // epoch ms
}

export function persistTokens(tokens: StoredTokens) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
}

function readRaw(): StoredTokens | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredTokens
  } catch {
    return null
  }
}

// Access token valide : présent et non expiré
export function readTokens(): StoredTokens | null {
  const tokens = readRaw()
  if (!tokens || tokens.expiresAt <= Date.now()) return null
  return tokens
}

export function getAccessToken(): string | null {
  return readTokens()?.accessToken ?? null
}

// Le refresh token a sa propre durée de vie (plus longue) : on ne le
// conditionne pas à l'expiration de l'access token.
export function getRefreshToken(): string | null {
  const tokens = readRaw()
  if (!tokens || tokens.refreshExpiresAt <= Date.now()) return null
  return tokens.refreshToken
}

export function clearTokens() {
  localStorage.removeItem(STORAGE_KEY)
}