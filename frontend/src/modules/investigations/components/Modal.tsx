// src/modules/investigations/components/Modal.tsx
import { useEffect, type ReactNode } from 'react'
import { colors, radius, shadows, zIndex } from '@/theme/tokens'

interface Props {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  /** Zone d'actions en bas a droite (boutons Annuler / Confirmer). */
  footer?: ReactNode
  children: ReactNode
  /** Largeur maximale de la boite, en pixels. */
  width?: number
}

/**
 * Modale minimale du module investigation.
 *
 * Why ici et pas dans `@/components/ui` : le design system partage n'expose pas
 * de modale, et ajouter un composant dans `components/ui/index.tsx` toucherait un
 * fichier commun a tous les modules. Elle est volontairement generique : si un
 * autre module en a besoin, elle demenage telle quelle.
 */
export default function Modal({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
  width = 520,
}: Props) {
  /**
   * Echap ferme la boite.
   *
   * Le `removeEventListener` du cleanup est indispensable : sans lui, chaque
   * ouverture empile un ecouteur de plus sur `document`, et `onClose` finirait
   * appele autant de fois qu'on a ouvert la modale dans la session.
   */
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: zIndex.modal, background: 'rgba(4, 8, 16, 0.72)' }}
      /**
       * Clic sur le fond = fermeture, mais SEULEMENT sur le fond.
       * Le test `event.target === event.currentTarget` evite le bug classique :
       * sans lui, un clic qui commence dans la boite (selection de texte dans le
       * textarea, par exemple) remonte jusqu'ici et ferme la modale en pleine
       * saisie, en perdant ce que l'analyste ecrivait.
       */
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full flex flex-col gap-4 p-5"
        style={{
          maxWidth: width,
          background: colors.bgSurface,
          border: `1px solid ${colors.borderMedium}`,
          borderRadius: radius.lg,
          boxShadow: shadows.modal,
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold" style={{ color: colors.textPrimary }}>
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="shrink-0 flex items-center justify-center w-7 h-7 transition-opacity opacity-60 hover:opacity-100"
            style={{
              background: colors.bgOverlay,
              color: colors.textSecondary,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: radius.sm,
            }}
          >
            <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-3">{children}</div>

        {footer && <div className="flex items-center justify-end gap-2 flex-wrap">{footer}</div>}
      </div>
    </div>
  )
}