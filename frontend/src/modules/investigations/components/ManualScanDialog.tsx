// src/modules/investigations/components/ManualScanDialog.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertBanner, Button } from '@/components/ui'
import { colors, radius } from '@/theme/tokens'
import { formatInt } from '@/utils/format'
import { toScanState, useManualScan } from '../hooks/useManualScan'
import { RiskLevel } from '../types'
import type { ManualScanResponseDto, ScannedTransactionDto } from '../types'
import { RiskLevelBadge } from './InvestigationBadges'
import Modal from './Modal'

/**
 * Lancement d'un scan manuel et lecture de son compte rendu.
 *
 * <h2>Ce composant n'a PAS de prop `open`</h2>
 * Il se monte quand un scan est demande et se DEMONTE a la fermeture : le parent
 * ecrit `{scanClientId !== null && <ManualScanDialog key={scanClientId} ... />}`.
 *
 * Why: la version precedente restait montee et remettait tout a zero dans un
 * `useEffect([open, clientId])`. Deux problemes. D'abord `setState` appele dans
 * un effet declenche un second rendu en cascade — React le signale desormais
 * comme une erreur. Ensuite cet effet devait enumerer a la main tout ce qu'il
 * fallait reinitialiser, donc tout ce qu'un futur `useState` oublierait. Le
 * demontage, lui, n'oublie rien : il remet aussi la mutation a zero, sans
 * `mutation.reset()`.
 *
 * <h2>Un dialogue en deux temps, pas deux dialogues</h2>
 * Le formulaire et le compte rendu vivent dans le meme composant, avec le meme
 * `clientId`. Les separer obligerait a faire remonter le rapport a l'ecran
 * parent puis a le redescendre, alors qu'il n'interesse personne d'autre : c'est
 * le compte rendu d'une action, il meurt avec le dialogue.
 *
 * <h2>Pourquoi le motif est requis ici aussi</h2>
 * Le backend le refuse deja (`@NotBlank`), mais laisser partir une requete qu'on
 * sait invalide pour afficher son 400 est un mauvais service : l'analyste
 * attend, prend une erreur, et doit deviner ce qui manquait. Le bouton reste
 * donc desactive tant que le motif est vide.
 *
 * <h2>Le seuil par defaut n'est PAS recopie</h2>
 * L'option « seuil du serveur » envoie `undefined`, pas `HIGH`. Recopier la
 * valeur par defaut ici la figerait : le jour ou tu passes
 * `investigation.manual-scan-min-risk-level` a MEDIUM en production, le front
 * continuerait a envoyer HIGH et personne ne comprendrait pourquoi le reglage ne
 * fait rien.
 *
 * <h2>Styles</h2>
 * Tailwind pour le layout, `@/theme/tokens` pour les couleurs — comme le reste
 * du module. Les tokens n'exportent ni `spacing` ni `typography`, et `colors`
 * n'a ni `border`, ni `accent`, ni `surfaceRaised` : ce sont `borderMedium`,
 * `teal` et `bgBase`.
 */

/** `@Size(max = 300)` cote backend. */
const REASON_MAX = 300

/** Champs de saisie : le shell est sombre, un input non style rend du noir sur noir. */
const fieldStyle = {
  background: colors.bgBase,
  color: colors.textPrimary,
  border: `1px solid ${colors.borderMedium}`,
  borderRadius: radius.md,
} as const

const noticeStyle = {
  background: colors.bgBase,
  color: colors.textSecondary,
  border: `1px solid ${colors.borderSubtle}`,
  borderRadius: radius.md,
} as const

interface Props {
  /** Client examine. Le dialogue nait pour ce client et meurt avec lui. */
  clientId: number
  onClose: () => void
  /** Nom du client, si l'appelant le connait. Purement decoratif. */
  clientLabel?: string
}

export default function ManualScanDialog({ clientId, onClose, clientLabel }: Props) {
  const navigate = useNavigate()
  const mutation = useManualScan()
  const state = toScanState(mutation)

  const [reason, setReason] = useState('')
  const [maxTransactions, setMaxTransactions] = useState<number | ''>('')
  const [minRiskLevel, setMinRiskLevel] = useState<RiskLevel | ''>('')
  const [showAll, setShowAll] = useState(false)

  const running = state.kind === 'running'
  const canSubmit = reason.trim().length > 0 && !running
  const report = state.kind === 'success' ? state.report : null

  const submit = () => {
    if (!canSubmit) return
    mutation.mutate({
      clientId,
      reason,
      // `undefined` et non `null` : on laisse le serveur appliquer SES defauts.
      maxTransactions: maxTransactions === '' ? undefined : maxTransactions,
      minRiskLevel: minRiskLevel === '' ? undefined : minRiskLevel,
    })
  }

  const openCase = () => {
    if (!report) return
    onClose()
    navigate(`/investigations/${report.caseId}`)
  }

  return (
    <Modal
      open
      onClose={onClose}
      width={720}
      title={
        clientLabel
          ? `Scanner les transactions de ${clientLabel}`
          : `Scanner les transactions du client #${clientId}`
      }
      subtitle={
        report
          ? 'Compte rendu du scan'
          : 'Les transactions les plus récentes sont repassées au moteur de risque'
      }
      footer={
        report ? (
          <>
            {/* `reset()` ramene au formulaire en gardant le motif deja saisi :
                relancer avec un seuil plus bas est le geste suivant le plus
                courant apres un scan trop strict. */}
            <Button variant="secondary" size="sm" onClick={() => mutation.reset()}>
              Relancer avec d’autres paramètres
            </Button>
            <Button variant="primary" size="sm" onClick={openCase}>
              Ouvrir le dossier {report.caseReference ?? `#${report.caseId}`}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" size="sm" onClick={onClose} disabled={running}>
              Annuler
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={running}
              disabled={!canSubmit}
              onClick={submit}
            >
              Lancer le scan
            </Button>
          </>
        )
      }
    >
      {report ? (
        <ScanReport report={report} showAll={showAll} onToggleAll={() => setShowAll((v) => !v)} />
      ) : (
        <>
          <p className="text-xs leading-relaxed" style={{ color: colors.textSecondary }}>
            Les transactions retenues sont celles qui déclenchent une alerte, ou qui atteignent la
            gravité minimale choisie. Elles sont rattachées au dossier du client — ouvert pour
            l’occasion s’il n’en a pas. Si rien n’est suspect, aucun dossier n’est créé.
          </p>

          <label className="flex flex-col gap-1.5 text-xs" style={{ color: colors.textMuted }}>
            <span className="flex items-center justify-between">
              <span>
                Motif de l’examen <span style={{ color: colors.danger }}>*</span>
              </span>
              <span style={{ color: colors.textFaint }}>
                {reason.length} / {REASON_MAX}
              </span>
            </span>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={REASON_MAX}
              disabled={running}
              rows={3}
              placeholder="Signalement interne, demande du superviseur, doute après consultation du profil…"
              className="px-3 py-2 text-sm outline-none resize-y"
              style={fieldStyle}
            />
            {/*
              Le motif n'est pas une formalite : le backend le recopie dans
              `alertReason`, prefixe « [SCAN MANUEL par ...] ». Il survit dans le
              dossier et c'est ce qui distinguera une detection automatique d'une
              recherche declenchee a la main.
            */}
            <span style={{ color: colors.textFaint }}>
              Conservé dans le dossier et visible en audit.
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-xs" style={{ color: colors.textMuted }}>
              <span>Transactions à examiner</span>
              <input
                type="number"
                min={1}
                value={maxTransactions}
                onChange={(event) => {
                  const raw = event.target.value
                  setMaxTransactions(raw === '' ? '' : Number(raw))
                }}
                disabled={running}
                placeholder="Plafond du serveur"
                className="px-3 py-2 text-sm outline-none"
                style={fieldStyle}
              />
              <span style={{ color: colors.textFaint }}>
                Vide = plafond du serveur. Une valeur au-dessus est ramenée à ce plafond, sans
                erreur. Compter 50 à 150 ms par transaction.
              </span>
            </label>

            <label className="flex flex-col gap-1.5 text-xs" style={{ color: colors.textMuted }}>
              <span>Gravité minimale retenue</span>
              <select
                value={minRiskLevel}
                onChange={(event) => setMinRiskLevel(event.target.value as RiskLevel | '')}
                disabled={running}
                className="px-3 py-2 text-sm outline-none cursor-pointer"
                style={fieldStyle}
              >
                <option value="">Seuil du serveur</option>
                <option value={RiskLevel.MEDIUM}>MEDIUM — large</option>
                <option value={RiskLevel.HIGH}>HIGH — équilibré</option>
                <option value={RiskLevel.CRITICAL}>CRITICAL — strict</option>
              </select>
              <span style={{ color: colors.textFaint }}>
                En plus des alertes déjà déclenchées par le moteur.
              </span>
            </label>
          </div>

          {/*
            Resultat negatif : encadre neutre, JAMAIS rouge. Le scan a fonctionne,
            il n'a simplement rien trouve — le cas le plus courant sur un client
            sain. Le peindre en erreur apprendrait a l'analyste a ignorer les
            bannieres rouges de l'application.
          */}
          {state.kind === 'empty' && (
            <div className="px-3 py-2.5 text-xs leading-relaxed" style={noticeStyle}>
              <span className="block font-medium mb-1" style={{ color: colors.textPrimary }}>
                Rien de suspect
              </span>
              {state.message}
            </div>
          )}

          {state.kind === 'error' && (
            <AlertBanner type="danger" title="Le scan a échoué" message={state.message} />
          )}

          {running && (
            <div className="px-3 py-2.5 text-xs leading-relaxed" style={noticeStyle}>
              Évaluation en cours. Chaque transaction est repassée au moteur de risque : cela peut
              prendre plusieurs secondes. Ne ferme pas cette fenêtre.
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

// ─── Compte rendu ─────────────────────────────────────────────────────────────

function ScanReport({
  report,
  showAll,
  onToggleAll,
}: {
  report: ManualScanResponseDto
  showAll: boolean
  onToggleAll: () => void
}) {
  const retained = report.transactions.filter((transaction) => transaction.retained)
  const visible = showAll ? report.transactions : retained

  return (
    <>
      <AlertBanner
        type="success"
        title={`${report.caseCreated ? 'Dossier ouvert' : 'Dossier alimenté'} — ${
          report.caseReference ?? `#${report.caseId}`
        }`}
        message={report.summary ?? 'Le scan est terminé.'}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        <Stat label="Examinées" value={formatInt(report.transactionsExamined ?? 0)} />
        <Stat
          label="Retenues"
          value={formatInt(report.transactionsRetained ?? 0)}
          color={colors.danger}
        />
        <Stat label="Nouvelles" value={formatInt(report.newlyLinked ?? 0)} color={colors.warning} />
        <Stat label="Déjà au dossier" value={formatInt(report.alreadyLinked ?? 0)} />
        <Stat label="Durée" value={`${((report.durationMs ?? 0) / 1000).toFixed(1)} s`} />
      </div>

      {/*
        Avertissement non negociable. Sans lui, un scan plafonne a 100 sur un
        client qui a 3000 transactions laisse croire a un examen exhaustif —
        exactement le silence qui se paie en reunion de conformite.
      */}
      {report.truncated && (
        <AlertBanner
          type="warning"
          title="Examen non exhaustif"
          message={`Le client compte ${formatInt(
            report.clientTransactionCount ?? 0,
          )} transactions, mais seules ${formatInt(
            report.transactionsExamined ?? 0,
          )} ont été examinées (plafond du serveur). Les plus anciennes n’ont pas été évaluées.`}
        />
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="text-xs" style={{ color: colors.textMuted }}>
          {showAll
            ? `${formatInt(report.transactions.length)} transaction(s) examinée(s)`
            : `${formatInt(retained.length)} transaction(s) retenue(s)`}
        </span>
        <button
          type="button"
          onClick={onToggleAll}
          className="text-xs font-medium"
          style={{ background: 'transparent', color: colors.teal, border: 'none' }}
        >
          {showAll ? 'Voir seulement les retenues' : 'Voir aussi les écartées'}
        </button>
      </div>

      <div
        className="overflow-auto scroll-area max-h-[280px]"
        style={{ border: `1px solid ${colors.borderSubtle}`, borderRadius: radius.md }}
      >
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              {['Transaction', 'Score', 'Niveau', 'Sort'].map((label) => (
                <th
                  key={label}
                  className="sticky top-0 px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap"
                  style={{
                    background: colors.bgSurface,
                    color: colors.textMuted,
                    borderBottom: `1px solid ${colors.borderMedium}`,
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((transaction) => (
              <ScanRow key={transaction.transactionId} transaction={transaction} />
            ))}
            {visible.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-3 py-4 text-center text-xs"
                  style={{ color: colors.textFaint }}
                >
                  Aucune ligne à afficher.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

function ScanRow({ transaction }: { transaction: ScannedTransactionDto }) {
  const retained = Boolean(transaction.retained)

  return (
    <tr
      style={{
        borderBottom: `1px solid ${colors.borderSubtle}`,
        // Les ecartees restent visibles mais en retrait : elles servent a decider
        // s'il faut relancer avec un seuil plus bas, pas a etre lues une par une.
        opacity: retained ? 1 : 0.55,
      }}
    >
      <td className="px-3 py-2 font-mono text-xs whitespace-nowrap" style={{ color: colors.textPrimary }}>
        {transaction.transactionReference ?? `TX #${transaction.transactionId}`}
      </td>

      <td className="px-3 py-2 text-xs tabular-nums" style={{ color: colors.textSecondary }}>
        {transaction.riskScore ?? '—'}
        {/*
          Un score non concluant n'est pas un quitus : le moteur n'a pas juge
          l'operation, il a constate qu'il ne POUVAIT pas la juger, faute de
          baseline comportementale. L'asterisque evite de lire un score bas comme
          une absence de risque.
        */}
        {transaction.conclusive === false && (
          <span
            title="Score non concluant : aucune référence comportementale n’existait pour ce client"
            style={{ color: colors.warning, marginLeft: 4 }}
          >
            *
          </span>
        )}
      </td>

      <td className="px-3 py-2">
        {transaction.riskLevel ? (
          <RiskLevelBadge level={transaction.riskLevel} />
        ) : (
          <span className="text-xs" style={{ color: colors.textFaint }}>
            —
          </span>
        )}
      </td>

      {/* `outcome` est une phrase produite par le serveur, affichable telle quelle. */}
      <td className="px-3 py-2 text-xs" style={{ color: colors.textSecondary }}>
        {transaction.outcome ?? '—'}
      </td>
    </tr>
  )
}

function Stat({
  label,
  value,
  color,
}: {
  label: string
  /** `string | number` : `formatInt` rend une chaine, la duree est calculee ici. */
  value: string | number
  color?: string
}) {
  return (
    <div
      className="flex flex-col gap-0.5 px-3 py-2"
      style={{
        background: colors.bgBase,
        border: `1px solid ${colors.borderSubtle}`,
        borderRadius: radius.md,
      }}
    >
      <span className="text-base font-semibold tabular-nums" style={{ color: color ?? colors.textPrimary }}>
        {value}
      </span>
      <span className="text-[10px] uppercase tracking-wider" style={{ color: colors.textMuted }}>
        {label}
      </span>
    </div>
  )
}