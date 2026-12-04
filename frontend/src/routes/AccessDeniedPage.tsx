import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { colors } from '@/theme/tokens'

export default function AccessDeniedPage() {
  const { user, logout, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const isClient = user?.roles?.includes('CLIENT')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'var(--bg-base)' }}
    >
      {/* Ambient background glow */}
      <div
        className="absolute w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{
          background: isClient ? 'var(--accent-teal)' : colors.danger,
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
        }}
      />

      <div
        className="relative max-w-lg w-full p-8 rounded-3xl border shadow-2xl text-center space-y-6 animate-scale-in"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
        }}
      >
        {/* Icon Header */}
        <div className="flex justify-center">
          {isClient ? (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center border shadow-lg"
              style={{
                background: 'rgba(13, 148, 136, 0.12)',
                borderColor: 'rgba(13, 148, 136, 0.3)',
                color: 'var(--accent-teal)',
              }}
            >
              {/* Smartphone Icon */}
              <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </div>
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center border shadow-lg"
              style={{
                background: 'rgba(239, 68, 68, 0.12)',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                color: colors.danger,
              }}
            >
              {/* Lock / Shield Icon */}
              <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {isClient ? 'Accès réservé à l’application mobile' : 'Accès Restreint'}
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {isClient
              ? 'Ce portail web est exclusivement destiné aux collaborateurs internes de la banque (Superviseurs, Analystes Fraude, Officiers de Conformité AML).'
              : "Vous ne possédez pas les autorisations nécessaires pour accéder à cette section. Veuillez contacter l'administrateur système."}
          </p>
        </div>

        {/* Mobile App Callout for Clients */}
        {isClient && (
          <div
            className="p-4 rounded-2xl border text-left space-y-3"
            style={{
              background: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-white shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-teal-dk))' }}
              >
                TG
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  Application Mobile TrustGuard
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Gérez vos comptes, RIB et opérations depuis votre smartphone
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div
                className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium cursor-default"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.88c.59-.72.99-1.72.88-2.73-.85.04-1.92.58-2.53 1.29-.53.61-.99 1.62-.87 2.6.96.07 1.95-.49 2.52-1.16z" />
                </svg>
                <span>App Store</span>
              </div>
              <div
                className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium cursor-default"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186c-.234-.237-.361-.564-.361-.919V2.733c0-.355.127-.682.36-.919zM15.207 13.415l2.427 2.427-11.9 6.87 9.473-9.297zm0-2.83L5.734 1.288l11.9 6.87-2.427 2.427zm1.414 1.415l3.864 2.231c.645.372.645.978 0 1.35l-3.864 2.23-1.414-1.414 1.414-1.414z" />
                </svg>
                <span>Google Play</span>
              </div>
            </div>
          </div>
        )}

        {/* User Identity Info */}
        {isAuthenticated && user && (
          <div
            className="px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between"
            style={{
              background: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span style={{ color: 'var(--text-faint)' }}>Compte connecté :</span>
            <span className="font-semibold font-mono" style={{ color: 'var(--text-primary)' }}>
              {user.email || user.username}
            </span>
          </div>
        )}

        {/* Action Button: Disconnect */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
            style={{
              background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-teal-dk))',
            }}
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Se déconnecter du portail web</span>
          </button>
        </div>
      </div>
    </div>
  )
}
