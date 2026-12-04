/**
 * LoginPage — Refactored with React Hook Form + Zod validation.
 */
import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLogin } from '@/hooks/useLogin'
import { useNotification } from '@/context/NotificationContext'
import { colors, radius } from '@/theme/tokens'
import { loginSchema, type LoginFormData } from '../schemas/auth.schema'

export default function LoginPage() {
  const [showPw, setShowPw] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { mutate: login, isPending, error } = useLogin()
  const { success } = useNotification()

  const from = (location.state as { from?: string })?.from || '/dashboard'

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = (data: LoginFormData) => {
    login(data, {
      onSuccess: () => {
        success('Connexion réussie', 'Bienvenue sur la plateforme TrustGuard.')
        navigate(from, { replace: true })
      },
    })
  }

  const errorMessage =
    error?.response?.data?.message ||
    (error ? 'Identifiants invalides ou serveur Keycloak indisponible.' : null)

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ background: colors.bgBase }}
    >
      {/* Grid background */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(${colors.textMuted} 1px, transparent 1px), linear-gradient(90deg, ${colors.textMuted} 1px, transparent 1px)`,
          backgroundSize: '36px 36px',
        }}
      />

      <div className="relative w-full max-w-md animate-fade-in space-y-6">
        {/* Brand Header */}
        <div className="text-center">
          <div
            className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3 shadow-sm"
            style={{ background: colors.accentTeal, color: '#FFFFFF' }}
          >
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
          </div>
          <p className="text-[11px] tracking-[0.2em] uppercase font-mono mb-1 font-semibold" style={{ color: colors.accentTeal }}>
            Accès sécurisé
          </p>
          <h1 className="text-2xl font-bold" style={{ color: colors.textPrimary }}>TrustGuard</h1>
          <p className="text-sm mt-1" style={{ color: colors.textMuted }}>
            Plateforme Administrative Anti-Fraude & AML
          </p>
        </div>

        {/* Card Form */}
        <div className="card" style={{ padding: '2rem' }}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Email Field */}
            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-xs font-medium" style={{ color: colors.textMuted }}>
                Adresse email
              </label>
              <input
                id="email"
                type="email"
                {...register('email')}
                autoComplete="username"
                placeholder="nom@organisation.io"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: colors.bgBase,
                  border: `1px solid ${errors.email ? colors.danger : colors.borderSubtle}`,
                  borderRadius: radius.md,
                  color: colors.textPrimary,
                  fontSize: 14,
                  outline: 'none',
                }}
              />
              {errors.email && (
                <p style={{ fontSize: 11, color: colors.danger, margin: 0 }}>
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-1">
              <label htmlFor="password" className="text-xs font-medium" style={{ color: colors.textMuted }}>
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  {...register('password')}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '8px 40px 8px 12px',
                    background: colors.bgBase,
                    border: `1px solid ${errors.password ? colors.danger : colors.borderSubtle}`,
                    borderRadius: radius.md,
                    color: colors.textPrimary,
                    fontSize: 14,
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="btn-icon absolute right-2 top-1/2 -translate-y-1/2"
                  aria-label={showPw ? 'Masquer' : 'Afficher'}
                >
                  {showPw ? (
                    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p style={{ fontSize: 11, color: colors.danger, margin: 0 }}>
                  {errors.password.message}
                </p>
              )}
            </div>

            {errorMessage && (
              <div className="alert-banner alert-banner-danger" role="alert">
                <span className="text-sm">{errorMessage}</span>
              </div>
            )}

            <button
              id="login-submit-btn"
              type="submit"
              disabled={isPending}
              className="btn btn-primary w-full"
              style={{ padding: '0.625rem 1rem', fontSize: '0.875rem' }}
            >
              {isPending ? 'Connexion en cours…' : 'Se connecter'}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px]" style={{ color: colors.textFaint }}>
          Authentification sécurisée Keycloak OAuth2 · TrustGuard © 2026
        </p>
      </div>
    </div>
  )
}
