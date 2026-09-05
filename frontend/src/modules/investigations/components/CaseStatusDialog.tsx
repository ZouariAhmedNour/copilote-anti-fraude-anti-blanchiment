// src/modules/investigations/components/CaseStatusDialog.tsx
import { useMemo, useState } from 'react'
import { AlertBanner, Button } from '@/components/ui'
import { colors, radius } from '@/theme/tokens'
import { apiMessage, fieldErrors } from '@/utils/httpError'
import { type InvestigationStatus, isClosedCaseStatus, requiresResolution } from '../types'
import { caseStatusLabel, caseStatusTone, nextStatusOptions } from '../utils/investigationLabels'
import Modal from './Modal'

/** `@Size(max = 1000)` cote backend, comme la note de verdict. */
const RESOLUTION_MAX = 1000

interface Props {
  /**
   * Pas de prop `open` : le parent MONTE ce composant quand il l'ouvre et le
   * DEMONTE quand il le ferme, avec `key={kase.status}`.
   *
   * Why: l'etat local (`target`, `resolution`) devait etre resynchronise quand le
   * dossier changeait sous la modale — refetch, navigation — et c'etait fait dans
   * un `useEffect` qui appelait `setState`, donc un rendu de plus en cascade a
   * chaque changement. React le signale desormais comme une erreur. Le
   * remontage pilote par `key` donne exactement le meme resultat, sans effet et
   * sans risque d'oublier un champ dans la reinitialisation.
   */
  current: InvestigationStatus
  isPending: boolean
  error: unknown
  onClose: () => void
  onSubmit: (status: InvestigationStatus, resolution: string | null) => void
}

export default function CaseStatusDialog({ current, isPending, error, onClose, onSubmit }: Props) {
  const options = useMemo(() => nextStatusOptions(current), [current])
  // Initialiseur paresseux : `nextStatusOptions` ne tourne qu'au montage.
  const [target, setTarget] = useState<InvestigationStatus>(() => nextStatusOptions(current)[0])
  const [resolution, setResolution] = useState('')

  const needsResolution = requiresResolution(target)
  const missingResolution = needsResolution && resolution.trim().length === 0
  const serverFields = fieldErrors(error)

  return (
    <Modal
      open
      onClose={onClose}
      title="Changer le statut du dossier"
      subtitle={`Statut actuel : ${caseStatusLabel(current)}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Annuler
          </Button>
          <Button
            variant={isClosedCaseStatus(target) ? 'danger' : 'primary'}
            size="sm"
            loading={isPending}
            // On bloque ICI plutot que d'aller chercher le 400 : le backend leve
            // une BusinessRuleException quand `require-resolution-on-close` est
            // actif et que la resolution est vide.
            disabled={missingResolution}
            onClick={() => onSubmit(target, needsResolution ? resolution.trim() : null)}
          >
            {isClosedCaseStatus(target) ? 'Clôturer le dossier' : 'Appliquer'}
          </Button>
        </>
      }
    >
      {error !== null && error !== undefined && (
        <AlertBanner
          type="danger"
          title="Changement refusé"
          message={apiMessage(error, "Le statut n'a pas pu être modifié.")}
        />
      )}

      <div className="flex flex-col gap-2">
        {options.map((value) => {
          const tone = caseStatusTone(value)
          const active = target === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => setTarget(value)}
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
              {caseStatusLabel(value)}
            </button>
          )
        })}
      </div>

      {needsResolution && (
        <label className="flex flex-col gap-1.5 text-xs" style={{ color: colors.textMuted }}>
          <span className="flex items-center justify-between">
            <span>
              Conclusion de l’enquête <span style={{ color: colors.danger }}>*</span>
            </span>
            <span style={{ color: colors.textFaint }}>
              {resolution.length} / {RESOLUTION_MAX}
            </span>
          </span>
          <textarea
            value={resolution}
            onChange={(event) => setResolution(event.target.value)}
            maxLength={RESOLUTION_MAX}
            rows={4}
            placeholder="Ce qui a été vérifié, ce qui est conclu, et la suite donnée…"
            className="px-3 py-2 text-sm outline-none resize-y"
            style={{
              background: colors.bgBase,
              color: colors.textPrimary,
              border: `1px solid ${serverFields?.resolution ? colors.danger : colors.borderMedium}`,
              borderRadius: radius.md,
            }}
          />
          {serverFields?.resolution && <span style={{ color: colors.danger }}>{serverFields.resolution}</span>}
        </label>
      )}

      {isClosedCaseStatus(target) && (
        <AlertBanner
          type="warning"
          title="Clôturer libère le client"
          /*
            Consequence directe de l'index unique partiel
            `uq_investigation_case_open_client ... WHERE status IN ('OPEN','IN_REVIEW','ESCALATED')` :
            tant que le dossier est vivant, il capte toutes les alertes du client.
            Une fois clos, la prochaine alerte ouvre un dossier NEUF, et l'historique
            de celui-ci ne s'y rattache plus.
          */
          message="Tant que ce dossier est ouvert, les nouvelles alertes du client s’y rattachent. Après clôture, la prochaine alerte ouvrira un dossier distinct."
        />
      )}
    </Modal>
  )
}