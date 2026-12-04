import { Suspense, lazy } from 'react'
import { colors } from '@/theme/tokens'

/**
 * Loadable — wraps a lazy-loaded page component in <Suspense>.
 * Drop-in replacement: Loadable(lazy(() => import('./MyPage')))
 */

function PageSpinner() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-3"
      style={{ background: colors.bgBase }}
    >
      {/* Rotating ring */}
      <svg
        className="animate-spin-slow"
        width={32}
        height={32}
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
        Chargement…
      </p>
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Loadable = (Component: any) =>
  function LoadableWrapper(props: any) {
    return (
      <Suspense fallback={<PageSpinner />}>
        <Component {...props} />
      </Suspense>
    )
  }

export default Loadable

// ─── Re-export lazy loader for convenience ─────────────────────────────────
export { lazy }
