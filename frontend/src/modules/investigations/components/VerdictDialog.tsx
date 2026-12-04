// src/modules/investigations/components/VerdictDialog.tsx
import { useState } from 'react'
import { AlertBanner, Button } from '@/components/ui'
import { colors, radius } from '@/theme/tokens'
import { apiMessage, fieldErrors } from '@/utils/httpError'
import { AlertVerdict, QUALIFIED_VERDICTS, type CaseAlertResponseDto } from '../types'
import { verdictLabel, verdictTone } from '../utils/investigationLabels'
import Modal from './Modal'

/** `@Size(max = 1000)` cote backend : au-dela c'est un 400 avec `fieldErrors`. */
const NOTE_MAX = 1000

interface Props {
  /**
   * L'alerte qualifiee. Non nullable, et pas de prop `open` : le parent monte ce
   * composant avec `key={alert.id}` quand une alerte est choisie, et le demonte
   * a la fermeture.
   *
   * Why: l'etat local devait etre reinitialise a chaque changement d'alerte,
   * sinon l'analyste qualifiait A avec une note, ouvrait B et retrouvait la note
   * de A pre-remplie — qu'il enverrait sans la relire. C'etait fait dans un
   * `useEffect` appelant `setState`, donc un rendu en cascade signale par React.
   * Le remontage par `key` obtient le meme resultat sans effet : l'etat initial
   * se lit directement dans `alert`.
   */
  alert: CaseAlertResponseDto
  isPending: boolean
  error: unknown
  onClose: () => void
  onSubmit: (verdict: AlertVerdict, note: string | null) => void
}

export default function VerdictDialog({ alert, isPending, error, onClose, onSubmit }: Props) {
  /**
   * Sur une alerte vierge on pre-selectionne « fraude confirmee » : c'est le
   * verdict qui demande une action derriere, donc celui qu'on ne veut pas voir
   * pose par defaut sans y penser. Sur une alerte deja qualifiee, on repart du
   * verdict en place plutot que d'en proposer un autre.
   */
  const [verdict, setVerdict] = useState<AlertVerdict>(() =>
    alert.verdict === AlertVerdict.PENDING ? AlertVerdict.CONFIRMED_FRAUD : alert.verdict,
  )
  const [note, setNote] = useState(() => alert.verdictNote ?? '')

  const serverFields = fieldErrors(error)
  const alreadyQualified = alert.verdict !== AlertVerdict.PENDING

  /**
   * On propose les trois verdicts qualifiants, plus « remettre a qualifier »
   * SEULEMENT si l'alerte est deja qualifiee. Offrir PENDING sur une alerte
   * vierge n'a aucun sens : ce serait un formulaire qui ne change rien.
   */
  const options: AlertVerdict[] = alreadyQualified
    ? [...QUALIFIED_VERDICTS, AlertVerdict.PENDING]
    : [...QUALIFIED_VERDICTS]

  return (
    <Modal
      open
      onClose={onClose}
      title="Qualifier l’alerte"
      subtitle={alert.transactionReference ?? `Transaction #${alert.transactionId}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Annuler
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={isPending}
            onClick={() => onSubmit(verdict, note.trim() === '' ? null : note.trim())}
          >
            Enregistrer le verdict
          </Button>
        </>
      }
    >
      {error !== null && error !== undefined && (
        <AlertBanner
          type="danger"
          title="Verdict refusé"
          message={apiMessage(error, "Le verdict n'a pas pu être enregistré.")}
        />
      )}

      <div className="flex flex-col gap-2">
        {options.map((value) => {
          const tone = verdictTone(value)
          const active = verdict === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => setVerdict(value)}
              className="flex items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors"
              style={{
                background: active ? tone.bg : colors.bgBase,
                color: active ? tone.fg : colors.textSecondary,
                border: `1px solid ${active ? tone.fg : colors.borderMedium}`,
                borderRadius: radius.md,
              }}
            >
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{
                  border: `2px solid ${active ? tone.fg : colors.borderStrong}`,
                  background: active ? tone.fg : 'transparent',
                }}
              />
              {verdictLabel(value)}
              {value === AlertVerdict.PENDING && (
                <span className="text-[11px]" style={{ color: colors.textFaint }}>
                  (annuler la qualification)
                </span>
              )}
            </button>
          )
        })}
      </div>

      <label className="flex flex-col gap-1.5 text-xs" style={{ color: colors.textMuted }}>
        <span className="flex items-center justify-between">
          <span>Justification (optionnelle)</span>
          <span style={{ color: note.length > NOTE_MAX ? colors.danger : colors.textFaint }}>
            {note.length} / {NOTE_MAX}
          </span>
        </span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          // maxLength bloque la saisie AVANT l'appel : plus fiable que de laisser
          // le backend renvoyer un 400 sur un texte que l'analyste a mis cinq
          // minutes a ecrire.
          maxLength={NOTE_MAX}
          rows={4}
          placeholder="Ce que tu as vérifié, et pourquoi tu concluds ainsi…"
          className="px-3 py-2 text-sm outline-none resize-y"
          style={{
            background: colors.bgBase,
            color: colors.textPrimary,
            border: `1px solid ${serverFields?.note ? colors.danger : colors.borderMedium}`,
            borderRadius: radius.md,
          }}
        />
        {serverFields?.note && <span style={{ color: colors.danger }}>{serverFields.note}</span>}
      </label>

      <p className="text-[11px]" style={{ color: colors.textFaint }}>
        Le verdict est horodaté et signé avec ton identifiant. Les compteurs du dossier sont
        recalculés par le serveur après enregistrement.
      </p>
    </Modal>
  )
}