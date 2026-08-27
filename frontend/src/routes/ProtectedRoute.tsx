/**
 * Step 3 — ProtectedRoute
 *
 * Enforces authentication + role check for every private route.
 *
 * Logic:
 *   isInitializing     → show spinner (token being restored from storage)
 *   !isAuthenticated   → redirect to /login (with return path)
 *   role not in route.roles → redirect to /access-denied
 *   otherwise          → render the page component
 */
import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { type IRoute } from '@/types/interfaces/route'
import { type RoleEnum } from '@/types/enums/roles'
import { colors } from '@/theme/tokens'

interface Props {
  route: IRoute
  roles: RoleEnum[]
}

function InitializingScreen() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-3"
      style={{ background: colors.bgBase }}
    >
      <svg
        className="animate-spin-slow"
        width={28}
        height={28}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors.teal}
        strokeWidth={2}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="10" strokeOpacity="0.15" />
        <path d="M12 2a10 10 0 0110 10" />
      </svg>
      <p className="text-xs font-mono" style={{ color: colors.textMuted }}>
        Vérification de session…
      </p>
    </div>
  )
}

const ProtectedRoute: React.FC<Props> = ({ route, roles }) => {
  const { isAuthenticated, isInitializing, user } = useAuth()
  const location = useLocation()

  // 1. Still restoring token from storage — wait
  if (isInitializing) return <InitializingScreen />

  // 2. Not logged in → back to login with return path
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  // 3. Logged in — check role
  const userRoles = user?.roles ?? []
  const hasPermission = roles.some((r) => userRoles.includes(r as string))

  if (!hasPermission) {
    return <Navigate to="/access-denied" replace />
  }

  // 4. Authorised — render the page
  return React.createElement(route.element, { name: route.name })
}

export default ProtectedRoute