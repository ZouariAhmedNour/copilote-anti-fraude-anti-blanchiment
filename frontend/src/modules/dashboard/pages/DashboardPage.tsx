/**
 * DashboardPage — Role-aware dashboard orchestrator.
 *
 * ARCHITECTURE (Best Practices):
 * - Page is a lightweight controller (~60 lines) orchestrating role-based views.
 * - Sub-dashboards are decoupled into dedicated modules in `components/`.
 */
import { useState, useEffect } from 'react'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { pageWrap } from '@/styles/layouts'
import { PageHeader } from '@/components/ui'
import { colors, ROLE_LABELS, type AppRole } from '@/theme/tokens'
import {
  SuperAdminDashboard,
  AgentDashboard,
  AnalystDashboard,
} from '../components'

export default function DashboardPage() {
  const { user } = useAuth()
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const userRole = (user?.roles?.find((r) =>
    Object.keys(ROLE_LABELS).includes(r)
  ) ?? 'ANALYST') as AppRole

  const greeting = (() => {
    const h = currentTime.getHours()
    if (h < 12) return 'Bonjour'
    if (h < 18) return 'Bon après-midi'
    return 'Bonsoir'
  })()

  return (
    <div className={pageWrap}>
      <PageHeader
        title={`${greeting}, ${user?.firstName ?? 'Utilisateur'}`}
        subtitle={`${currentTime.toLocaleDateString('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })} · Vue spécifique ${ROLE_LABELS[userRole] ?? userRole}`}
        actions={
          <div className="flex items-center gap-2">
            <div
              className="hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full"
              style={{ background: colors.successBg, color: colors.success }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: colors.success }} />
              <span>Surveillance active</span>
            </div>
            <span
              className="text-xs font-mono px-2 py-1 rounded border"
              style={{
                background: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: colors.textMuted,
              }}
            >
              {currentTime.toLocaleTimeString('fr-FR')}
            </span>
          </div>
        }
      />

      {/* Render role-specific dashboard */}
      {userRole === 'SUPER_ADMIN' || userRole === 'ADMIN' ? (
        <SuperAdminDashboard />
      ) : userRole === 'AGENT' ? (
        <AgentDashboard />
      ) : (
        <AnalystDashboard />
      )}
    </div>
  )
}
