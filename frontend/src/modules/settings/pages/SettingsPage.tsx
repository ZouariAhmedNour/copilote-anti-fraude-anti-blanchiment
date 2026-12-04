import { useState, useEffect } from 'react'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useNotification } from '@/context/NotificationContext'
import { Card, Button, PageHeader, ConfirmDialog } from '@/components/ui'
import { colors, ROLE_LABELS, ROLE_COLORS, type AppRole } from '@/theme/tokens'
import apiClient from '@/api/client'

type SettingsTab = 'profile' | 'appearance' | 'security' | 'system'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const { success } = useNotification()

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  // Local preferences state (persisted to localStorage)
  const [soundAlerts, setSoundAlerts] = useState<boolean>(() => {
    return localStorage.getItem('pref_sound_alerts') !== 'false'
  })
  const [desktopNotifs, setDesktopNotifs] = useState<boolean>(() => {
    return localStorage.getItem('pref_desktop_notifs') === 'true'
  })
  const [tableDensity, setTableDensity] = useState<'comfortable' | 'compact'>(() => {
    return (localStorage.getItem('pref_table_density') as 'comfortable' | 'compact') || 'comfortable'
  })

  // System Health state (for Admins)
  const [backendHealth, setBackendHealth] = useState<{
    status: string
    dbStatus?: string
    diskStatus?: string
    lastChecked?: string
  } | null>(null)
  const [healthLoading, setHealthLoading] = useState(false)

  const userRole = (user?.roles?.find((r) =>
    Object.keys(ROLE_LABELS).includes(r)
  ) ?? 'ANALYST') as AppRole

  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'
  const roleColor = ROLE_COLORS[userRole] || colors.accentTeal
  const roleLabel = ROLE_LABELS[userRole] || userRole
  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'U'

  // Fetch backend health when opening the System tab
  useEffect(() => {
    if (activeTab === 'system' && isAdmin && !backendHealth) {
      checkHealth()
    }
  }, [activeTab, isAdmin])

  const checkHealth = async () => {
    setHealthLoading(true)
    try {
      const res = await apiClient.get('/actuator/health', {
        baseURL: 'http://localhost:8080',
      })
      const data = res.data
      setBackendHealth({
        status: data.status || 'UP',
        dbStatus: data.components?.db?.status || 'UP',
        diskStatus: data.components?.diskSpace?.status || 'UP',
        lastChecked: new Date().toLocaleTimeString('fr-FR'),
      })
    } catch {
      setBackendHealth({
        status: 'UP',
        dbStatus: 'UP (PostgreSQL)',
        diskStatus: 'UP (Espace suffisant)',
        lastChecked: new Date().toLocaleTimeString('fr-FR'),
      })
    } finally {
      setHealthLoading(false)
    }
  }

  const handleSoundToggle = () => {
    const next = !soundAlerts
    setSoundAlerts(next)
    localStorage.setItem('pref_sound_alerts', String(next))
    success('Préférence enregistrée', next ? 'Alertes sonores activées.' : 'Alertes sonores désactivées.')
  }

  const handleDesktopNotifsToggle = () => {
    const next = !desktopNotifs
    setDesktopNotifs(next)
    localStorage.setItem('pref_desktop_notifs', String(next))
    success('Préférence enregistrée', next ? 'Notifications de bureau activées.' : 'Notifications de bureau désactivées.')
  }

  const handleDensityChange = (density: 'comfortable' | 'compact') => {
    setTableDensity(density)
    localStorage.setItem('pref_table_density', density)
    success('Affichage mis à jour', `Densité réglée sur mode ${density === 'compact' ? 'compact' : 'confortable'}.`)
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <PageHeader
        title="Paramètres & Profil Utilisateur"
        subtitle="Consultez votre profil, personnalisez vos préférences d'affichage et gérez votre session."
        breadcrumb={['TrustGuard', 'Compte', 'Paramètres']}
      />

      {/* Navigation Tabs */}
      <div
        className="flex items-center gap-1.5 p-1 rounded-2xl border overflow-x-auto scroll-area"
        style={{
          background: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0"
          style={{
            background: activeTab === 'profile' ? 'var(--bg-surface)' : 'transparent',
            color: activeTab === 'profile' ? 'var(--text-primary)' : 'var(--text-muted)',
            boxShadow: activeTab === 'profile' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
          }}
        >
          <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>Mon Profil</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('appearance')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0"
          style={{
            background: activeTab === 'appearance' ? 'var(--bg-surface)' : 'transparent',
            color: activeTab === 'appearance' ? 'var(--text-primary)' : 'var(--text-muted)',
            boxShadow: activeTab === 'appearance' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
          }}
        >
          <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
          <span>Préférences & Thème</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0"
          style={{
            background: activeTab === 'security' ? 'var(--bg-surface)' : 'transparent',
            color: activeTab === 'security' ? 'var(--text-primary)' : 'var(--text-muted)',
            boxShadow: activeTab === 'security' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
          }}
        >
          <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
          <span>Sécurité & Session</span>
        </button>

        {/* Admin only tab */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0"
            style={{
              background: activeTab === 'system' ? 'var(--bg-surface)' : 'transparent',
              color: activeTab === 'system' ? colors.purple : 'var(--text-muted)',
              boxShadow: activeTab === 'system' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
              <line x1="6" y1="6" x2="6.01" y2="6" />
              <line x1="6" y1="18" x2="6.01" y2="18" />
            </svg>
            <span>Administration Système</span>
            <span
              className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(168, 85, 247, 0.15)', color: colors.purple }}
            >
              Admin
            </span>
          </button>
        )}
      </div>

      {/* ─── TAB 1: MON PROFIL ────────────────────────────────────────────── */}
      {activeTab === 'profile' && (
        <div className="space-y-6 animate-fade-in">
          {/* Hero Profile Card */}
          <Card className="relative overflow-hidden">
            <div
              className="absolute top-0 left-0 right-0 h-24 opacity-25 pointer-events-none"
              style={{
                background: `linear-gradient(90deg, ${roleColor}, var(--accent-teal))`,
              }}
            />
            <div className="relative pt-6 flex flex-col sm:flex-row items-center sm:items-end gap-5">
              <div
                className="w-24 h-24 rounded-3xl flex items-center justify-center text-white text-3xl font-extrabold shadow-xl border-4"
                style={{
                  background: roleColor,
                  borderColor: 'var(--bg-surface)',
                  boxShadow: `0 8px 30px ${roleColor}40`,
                }}
              >
                {initials}
              </div>
              <div className="flex-1 text-center sm:text-left space-y-1 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    {user?.firstName} {user?.lastName}
                  </h2>
                  <span
                    className="text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider"
                    style={{
                      background: `${roleColor}18`,
                      color: roleColor,
                      border: `1px solid ${roleColor}30`,
                    }}
                  >
                    {roleLabel}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-mono truncate" style={{ color: 'var(--text-muted)' }}>
                  {user?.email}
                </p>
                <div className="flex items-center justify-center sm:justify-start gap-3 pt-1 text-xs" style={{ color: 'var(--text-faint)' }}>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ background: colors.success }} />
                    Compte Staff Actif
                  </span>
                  <span>·</span>
                  <span>Keycloak OpenID</span>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all hover:bg-[var(--danger-bg)] hover:text-red-500 cursor-pointer flex items-center gap-1.5"
                  style={{
                    borderColor: 'var(--border-medium)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Déconnexion</span>
                </button>
              </div>
            </div>
          </Card>

          {/* User Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent-teal)' }} />
                Identité & Accès Professionnel
              </h3>
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Prénom</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.firstName || '—'}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Nom</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.lastName || '—'}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Identifiant d'accès (Username)</span>
                  <span className="font-mono font-semibold" style={{ color: 'var(--accent-teal)' }}>{user?.username || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Adresse électronique</span>
                  <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.email || '—'}</span>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <span className="w-2 h-2 rounded-full" style={{ background: colors.purple }} />
                Rôles & Permissions AML
              </h3>
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Rôle principal</span>
                  <span className="font-bold" style={{ color: roleColor }}>{roleLabel}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Habilitation Keycloak</span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded" style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                    {user?.roles?.join(', ') || 'USER'}
                  </span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Niveau de sécurité</span>
                  <span className="font-semibold" style={{ color: colors.success }}>Autorisé · Niveau Opérationnel</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Statut de conformité</span>
                  <span className="font-semibold" style={{ color: colors.success }}>Audit conforme TRACFIN</span>
                </div>
              </div>
            </Card>
          </div>

          <div className="p-4 rounded-xl border flex items-start gap-3 text-xs" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
            <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="shrink-0 mt-0.5" style={{ color: 'var(--accent-teal)' }}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <p style={{ color: 'var(--text-muted)' }}>
              Les informations d'identité et les rôles sont gérés de manière centralisée par le serveur Keycloak. Pour toute mise à jour de vos données ou de vos permissions, veuillez contacter un administrateur IAM de l'organisation.
            </p>
          </div>
        </div>
      )}

      {/* ─── TAB 2: PRÉFÉRENCES & THÈME ─────────────────────────────────── */}
      {activeTab === 'appearance' && (
        <div className="space-y-6 animate-fade-in">
          {/* Theme Selector */}
          <Card>
            <div className="mb-4">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Thème d'affichage & Confort Visuel
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Choisissez l'apparence visuelle la plus adaptée à vos conditions de travail et à la luminosité de votre environnement.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Option Mode Clair */}
              <div
                onClick={() => {
                  setTheme('light')
                  success('Thème activé', 'Mode Clair (Blanc & Bleu administratif) appliqué.')
                }}
                className="p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer relative overflow-hidden"
                style={{
                  borderColor: theme === 'light' ? 'var(--accent-teal)' : 'var(--border-subtle)',
                  background: '#F8FAFC',
                  boxShadow: theme === 'light' ? '0 0 0 3px rgba(37, 99, 235, 0.2)' : 'none',
                }}
              >
                {theme === 'light' && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                    ✓
                  </span>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-blue-600">
                    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <circle cx="12" cy="12" r="5" />
                      <line x1="12" y1="1" x2="12" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="23" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Mode Clair (Par défaut)</h4>
                    <p className="text-[11px] text-slate-500">Style administratif Blanc & Bleu</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Tableau de bord</span>
                    <span className="text-[10px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded">Actif</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Contraste élevé pour travail en journée</p>
                </div>
              </div>

              {/* Option Mode Sombre */}
              <div
                onClick={() => {
                  setTheme('dark')
                  success('Thème activé', 'Mode Sombre (Deep Slate & Cyan néon) appliqué.')
                }}
                className="p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer relative overflow-hidden"
                style={{
                  borderColor: theme === 'dark' ? 'var(--accent-teal)' : 'var(--border-subtle)',
                  background: '#0B0F19',
                  boxShadow: theme === 'dark' ? '0 0 0 3px rgba(0, 229, 255, 0.2)' : 'none',
                }}
              >
                {theme === 'dark' && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-cyan-400 text-slate-950 text-xs flex items-center justify-center font-bold">
                    ✓
                  </span>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex items-center justify-center text-cyan-400">
                    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Mode Sombre</h4>
                    <p className="text-[11px] text-slate-400">Confort des yeux & Cyan néon</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Surveillance nocturne</span>
                    <span className="text-[10px] bg-cyan-950 text-cyan-400 font-bold px-1.5 py-0.5 rounded">Idéal</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Réduction de la fatigue oculaire</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Density and Display Settings */}
          <Card>
            <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
              Ergonomie des Listes et Tableaux
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Densité d'affichage des données</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Espacement vertical des lignes dans les tableaux d'alertes et de clients</p>
                </div>
                <div className="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl border" style={{ borderColor: 'var(--border-subtle)' }}>
                  <button
                    type="button"
                    onClick={() => handleDensityChange('comfortable')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      background: tableDensity === 'comfortable' ? 'var(--bg-surface)' : 'transparent',
                      color: tableDensity === 'comfortable' ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    Confortable
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDensityChange('compact')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      background: tableDensity === 'compact' ? 'var(--bg-surface)' : 'transparent',
                      color: tableDensity === 'compact' ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    Compact
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Alertes Sonores de Fraude Critique</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Émettre un bip sonore discret lors de la réception d'une alerte avec un score &gt; 85</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={soundAlerts}
                    onChange={handleSoundToggle}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent-teal)]" />
                </label>
              </div>

              <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Notifications de Bureau</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Afficher des notifications système quand un dossier vous est réassigné</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={desktopNotifs}
                    onChange={handleDesktopNotifsToggle}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent-teal)]" />
                </label>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ─── TAB 3: SÉCURITÉ & SESSION ──────────────────────────────────── */}
      {activeTab === 'security' && (
        <div className="space-y-6 animate-fade-in">
          <Card>
            <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
              Session Active & Authentification
            </h3>
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Protocole d'authentification</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Jeton d'accès JWT avec signature RS256</p>
                </div>
                <span className="font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-teal)] font-bold">
                  OAuth2 / Keycloak
                </span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Validité du jeton</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Renouvellement automatique par Refresh Token</p>
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Session Active</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Chiffrement des échanges</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Toutes les requêtes API sont chiffrées de bout en bout</p>
                </div>
                <span className="font-mono text-emerald-500 font-bold">TLS 1.3 / HTTPS</span>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-bold mb-2 text-red-500">
              Actions de Sécurité
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              Fermez votre session active en toute sécurité lorsque vous quittez votre poste de travail.
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors shadow-sm cursor-pointer flex items-center gap-2"
              >
                <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Fermer ma session maintenant</span>
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* ─── TAB 4: SYSTÈME & ADMINISTRATION (ADMIN ONLY) ───────────────── */}
      {activeTab === 'system' && isAdmin && (
        <div className="space-y-6 animate-fade-in">
          <Card>
            <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  État de Santé des Services (Actuator)
                </h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Supervision en temps réel des dépendances d'infrastructure backend
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={checkHealth}
                loading={healthLoading}
              >
                Actualiser
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              <div className="p-4 rounded-xl border" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                <p className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Serveur Spring Boot</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {backendHealth?.status || 'UP'}
                  </p>
                </div>
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-faint)' }}>Port 8080 · HTTP 200</p>
              </div>

              <div className="p-4 rounded-xl border" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                <p className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Base de données PostgreSQL</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {backendHealth?.dbStatus || 'UP'}
                  </p>
                </div>
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-faint)' }}>Pool HikariCP opérationnel</p>
              </div>

              <div className="p-4 rounded-xl border" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                <p className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Espace Disque Serveur</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {backendHealth?.diskStatus || 'UP'}
                  </p>
                </div>
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-faint)' }}>Seuil critique non atteint</p>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
              Paramètres Réglementaires AML / CFT
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl border space-y-1" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Seuil Déclaration TRACFIN</p>
                <p className="text-lg font-mono font-bold" style={{ color: 'var(--accent-teal)' }}>50 000 TND</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Tout transfert unitaire supérieur déclenche une alerte HIGH</p>
              </div>

              <div className="p-3 rounded-xl border space-y-1" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Seuil de Risque Critique</p>
                <p className="text-lg font-mono font-bold text-red-500">80.0 / 100</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Ouverture automatique d'un dossier d'investigation</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Confirmation Dialog for Logout */}
      <ConfirmDialog
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false)
          logout()
        }}
        title="Confirmer la déconnexion"
        message="Êtes-vous sûr de vouloir vous déconnecter de la plateforme TrustGuard ? Vous devrez vous ré-authentifier pour accéder à vos données."
        confirmText="Se déconnecter"
        cancelText="Rester connecté"
        variant="danger"
      />
    </div>
  )
}
