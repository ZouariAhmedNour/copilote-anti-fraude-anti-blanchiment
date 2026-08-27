import { colors } from '@/theme/tokens'

interface PlaceholderPageProps {
  title: string
  subtitle?: string
  icon?: React.ReactNode
}

export default function PlaceholderPage({ title, subtitle = 'Cette page sera développée prochainement.' }: PlaceholderPageProps) {
  return (
    <div className="page-wrapper flex flex-col items-center justify-center min-h-[70vh] text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: colors.bgOverlay }}
      >
        <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={colors.teal} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      </div>
      <h1 className="text-xl font-semibold mb-2" style={{ color: colors.textPrimary }}>{title}</h1>
      <p className="text-sm" style={{ color: colors.textMuted }}>{subtitle}</p>
    </div>
  )
}
