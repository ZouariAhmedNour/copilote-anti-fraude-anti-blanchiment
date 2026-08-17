import { useState, type FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useLogin } from '../hooks/useLogin'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { mutate: login, isPending, error } = useLogin()

  const from = (location.state as { from?: string })?.from || '/dashboard'

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    login(
      { email, password },
      { onSuccess: () => navigate(from, { replace: true }) }
    )
  }

  const errorMessage = error?.response?.data?.message
  const fieldErrors = error?.response?.data?.fieldErrors

  return (
    <div className="min-h-screen bg-[#0B1220] flex items-center justify-center px-4 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(#8B96AB 1px, transparent 1px), linear-gradient(90deg, #8B96AB 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#2DD4BF] font-mono mb-2">
            Accès sécurisé
          </p>
          <h1 className="text-2xl font-semibold text-[#E8ECF3]">
            TrustGuard
          </h1>
          <p className="text-sm text-[#8B96AB] mt-1">
            Copilote Anti-Fraude &amp; AML
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#121B2E] border border-[#24304a] p-8 space-y-5"
        >
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[#8B96AB] mb-1.5"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              className="w-full bg-[#0B1220] border border-[#24304a] text-[#E8ECF3] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2DD4BF] focus:border-transparent"
            />
            {fieldErrors?.email && (
              <p className="text-xs text-[#F87171] mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[#8B96AB] mb-1.5"
            >
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full bg-[#0B1220] border border-[#24304a] text-[#E8ECF3] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2DD4BF] focus:border-transparent"
            />
            {fieldErrors?.password && (
              <p className="text-xs text-[#F87171] mt-1">{fieldErrors.password}</p>
            )}
          </div>

          {errorMessage && !fieldErrors && (
            <p className="text-sm text-[#F87171]" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-[#2DD4BF] text-[#0B1220] font-medium text-sm py-2.5 hover:bg-[#25b8a5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  )
}