// src/modules/behavior/components/HabitList.tsx
import { colors, radius } from '@/theme/tokens'
import { formatShare } from '../utils/format'

export interface HabitRow {
  key: string
  label: string
  /** Précision secondaire : nombre de transactions, montant cumulé… */
  hint?: string
  /** Valeur principale alignée à droite, déjà formatée par l'appelant. */
  value: string
  /** Part 0..1 ; dessine la barre de proportion. */
  share?: number | null
}

interface Props {
  title: string
  subtitle?: string
  rows: HabitRow[]
  emptyLabel?: string
}

/**
 * Liste « habitudes » : pays usuels, bénéficiaires usuels, heures usuelles.
 *
 * Le composant reste generique (il recoit des lignes deja formatees) pour que
 * les trois usages partagent la meme presentation. La barre de proportion
 * utilise `formatShare`, qui convertit les 0..1 du backend en pourcentages.
 */
export default function HabitList({ title, subtitle, rows, emptyLabel = 'Aucune donnée' }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>
            {subtitle}
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-xs py-3" style={{ color: colors.textFaint }}>
          {emptyLabel}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.key} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm truncate" style={{ color: colors.textSecondary }}>
                  {row.label}
                  {row.hint && (
                    <span className="ml-2 text-xs" style={{ color: colors.textFaint }}>
                      {row.hint}
                    </span>
                  )}
                </span>
                <span
                  className="text-sm font-medium tabular-nums whitespace-nowrap"
                  style={{ color: colors.textPrimary }}
                >
                  {row.value}
                </span>
              </div>

              {row.share !== null && row.share !== undefined && (
                <div
                  className="w-full h-1.5 overflow-hidden"
                  style={{ background: colors.bgOverlay, borderRadius: radius.full }}
                  title={formatShare(row.share, 1)}
                >
                  <div
                    className="h-full"
                    style={{
                      // clamp : une part > 1 (donnee incoherente) ne doit pas
                      // faire deborder la barre hors de son conteneur.
                      width: `${Math.min(100, Math.max(0, row.share * 100))}%`,
                      background: colors.teal,
                      borderRadius: radius.full,
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}