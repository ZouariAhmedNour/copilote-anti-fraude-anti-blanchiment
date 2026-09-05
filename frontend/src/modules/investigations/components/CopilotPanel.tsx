// src/modules/investigations/components/CopilotPanel.tsx
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { AlertBanner, Button, Card, SectionHeader } from '@/components/ui'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { colors, radius } from '@/theme/tokens'
import { formatInt } from '@/utils/format'
import { apiMessage, httpStatus } from '@/utils/httpError'
import {
  NO_COPILOT_MESSAGES,
  useAskCopilot,
  useCopilotMessages,
  useCopilotStatus,
  useResetCopilot,
} from '../hooks/useCopilot'
import { COPILOT_QUESTION_FALLBACK_MAX, isTruncatedAnswer } from '../types'
import { COPILOT_SUGGESTIONS, copilotToolHint, copilotToolLabel } from '../utils/copilotTurns'
import CopilotThread from './CopilotThread'

interface Props {
  caseId: number
  /** `copilotMessageCount` du dossier : sert d'amorce avant le chargement du fil. */
  messageCount: number | null
}

/**
 * Le backend reserve `DELETE /copilot/messages` a ces roles. La liste est
 * DUPLIQUEE ici en connaissance de cause : le front ne peut pas deviner la regle
 * serveur, et masquer un bouton qui renverrait 403 vaut mieux que de laisser
 * l'analyste decouvrir son absence de droit en effacant une conversation.
 *
 * Le serveur reste seul juge : si cette liste divergeait, la pire consequence
 * serait un bouton visible qui repond 403 — jamais une suppression autorisee a
 * tort.
 */
const RESET_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SUPERVISOR', 'COMPLIANCE_OFFICER']

/**
 * Panneau copilote — branche sur `/api/v1/investigation/cases/{caseId}/copilot`.
 *
 * <h2>L'etat du service est lu AVANT d'ouvrir la saisie</h2>
 * <p>`GET /copilot/status` dit si une cle d'API est configuree. Sans ce controle
 * prealable, un backend deploye sans cle se manifesterait par une banniere rouge
 * a la premiere question de chaque analyste : indiscernable d'une panne, alors
 * qu'il s'agit d'une configuration absente. Ici la zone de saisie est
 * simplement desactivee, avec l'explication.</p>
 *
 * <h2>Ce qui part vers le modele</h2>
 * <p>Rien depuis cet ecran. Le front n'envoie qu'une question et un identifiant
 * de dossier ; c'est le serveur qui decide quelles donnees les outils exposent,
 * et la cle d'API ne quitte jamais le backend. C'est la raison pour laquelle ce
 * composant n'a aucune notion de Groq.</p>
 */
export default function CopilotPanel({ caseId, messageCount }: Props) {
  const { user } = useAuth()
  const canReset = (user?.roles ?? []).some((role) => RESET_ROLES.includes(role))

  const statusQuery = useCopilotStatus(caseId)
  const status = statusQuery.data
  const available = status?.available === true

  /*
   * Le fil ne se charge que si le copilote a deja servi sur ce dossier, ou si le
   * service est disponible. Sur les dossiers sans copilote — le cas de tous les
   * dossiers anterieurs a cette fonctionnalite — cela evite un appel reseau par
   * ouverture de dossier pour ramener un tableau vide.
   */
  const hasHistory = (status?.messageCount ?? messageCount ?? 0) > 0
  const messagesQuery = useCopilotMessages(caseId, {
    enabled: statusQuery.isSuccess && (available || hasHistory),
  })
  /*
   * `NO_COPILOT_MESSAGES` plutot que `?? []` : un tableau litteral fabriquerait
   * une reference neuve a chaque rendu, et l'effet de defilement ci-dessous
   * s'executerait a chaque fois — la vue sauterait sous les yeux de l'analyste
   * en train de lire une reponse longue.
   */
  const messages = messagesQuery.data ?? NO_COPILOT_MESSAGES

  const ask = useAskCopilot(caseId)
  const reset = useResetCopilot(caseId)

  const [draft, setDraft] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const maxLength = status?.maxQuestionLength ?? COPILOT_QUESTION_FALLBACK_MAX
  const trimmed = draft.trim()
  const tooLong = trimmed.length > maxLength
  const canSend = available && trimmed.length > 0 && !tooLong && !ask.isPending

  /*
   * Defilement vers la derniere reponse.
   *
   * `scrollTop` n'est pas un `setState` : cet effet ne declenche aucun rendu, il
   * ne peut donc pas produire la cascade que React signale desormais comme une
   * erreur. La dependance est la LONGUEUR du fil et non le tableau : une
   * reference neuve pour un contenu identique — ce que produit un refetch —
   * ne doit pas faire sauter la vue sous les yeux de l'analyste en train de lire.
   */
  const threadRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = threadRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages.length, ask.isPending])

  const handleSend = () => {
    if (!canSend) return
    ask.mutate(trimmed, {
      // On ne vide le champ qu'au SUCCES : sur un 503, effacer la question
      // obligerait a la retaper alors qu'elle etait valide.
      onSuccess: () => setDraft(''),
    })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Entree envoie, Maj+Entree passe a la ligne : la convention de tous les
    // fils de discussion. Sans ca, l'analyste cherche le bouton a chaque fois.
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  const statusForbidden = statusQuery.isError && httpStatus(statusQuery.error) === 403
  const lastAnswerTruncated = ask.isSuccess && isTruncatedAnswer(ask.data)
  const displayedCount = status?.messageCount ?? messageCount ?? 0

  return (
    <Card>
      <SectionHeader
        title="Copilote d’investigation"
        subtitle="Assistant conversationnel adossé aux données du dossier — chaque réponse est traçable"
        action={<CopilotStateBadge loading={statusQuery.isLoading} available={available} />}
      />

      <div className="flex flex-col gap-4">
        {statusForbidden && (
          <AlertBanner
            type="warning"
            title="Copilote non accessible"
            message="Ton rôle ne permet pas d’utiliser le copilote sur ce dossier."
          />
        )}

        {statusQuery.isError && !statusForbidden && (
          <AlertBanner
            type="warning"
            title="État du copilote inconnu"
            /* Volontairement en `warning` et non en `danger` : le dossier reste
               entierement exploitable sans copilote. */
            message={apiMessage(statusQuery.error, 'Le service copilote n’a pas répondu.')}
          />
        )}

        {statusQuery.isSuccess && !available && (
          <AlertBanner
            type="info"
            title="Copilote désactivé"
            message="Aucune clé d’API n’est configurée côté serveur (copilot.groq.enabled / copilot.groq.api-key). Le dossier reste consultable normalement."
          />
        )}

        {messagesQuery.isError && (
          <AlertBanner
            type="warning"
            title="Historique indisponible"
            message={apiMessage(messagesQuery.error, 'La conversation n’a pas pu être chargée.')}
          />
        )}

        {ask.isError && (
          <AlertBanner
            type={httpStatus(ask.error) === 503 ? 'warning' : 'danger'}
            /* 503 = le service d'IA est momentanement indisponible, le reste du
               dossier fonctionne. 500 = le backend a un vrai probleme. Les
               confondre enverrait l'analyste ouvrir un ticket pour une panne
               fournisseur passagere. */
            title={
              httpStatus(ask.error) === 503
                ? 'Service d’IA momentanément indisponible'
                : 'Question non traitée'
            }
            message={apiMessage(ask.error, 'Le copilote n’a pas pu répondre.')}
            onClose={() => ask.reset()}
          />
        )}

        {reset.isError && (
          <AlertBanner
            type="warning"
            title="Conversation non effacée"
            message={apiMessage(reset.error)}
            onClose={() => reset.reset()}
          />
        )}

        {lastAnswerTruncated && (
          <AlertBanner
            type="warning"
            title="Réponse tronquée"
            message="La réponse a atteint le plafond de tokens : elle peut être incomplète. Pose une question plus ciblée pour obtenir la fin."
          />
        )}

        {/* ── Le fil ─────────────────────────────────────────────────────── */}
        {messages.length === 0 && !ask.isPending ? (
          <CopilotIntro tools={status?.tools ?? []} />
        ) : (
          <div
            ref={threadRef}
            className="max-h-[28rem] overflow-y-auto px-3 py-3"
            style={{
              background: colors.bgBase,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: radius.md,
            }}
          >
            <CopilotThread
              messages={messages}
              pendingQuestion={ask.isPending ? (ask.variables ?? null) : null}
            />
          </div>
        )}

        {messagesQuery.isLoading && (
          <span className="text-[11px]" style={{ color: colors.textMuted }}>
            Chargement de la conversation…
          </span>
        )}

        {/* ── Amorces de question ────────────────────────────────────────── */}
        {available && messages.length === 0 && !ask.isPending && (
          <div className="flex flex-wrap gap-2">
            {COPILOT_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setDraft(suggestion)}
                className="px-2.5 py-1.5 text-[11px] text-left transition-colors"
                style={{
                  background: colors.bgOverlay,
                  color: colors.textSecondary,
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: radius.full,
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {/* ── La saisie ──────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-2">
          <textarea
            rows={3}
            value={draft}
            disabled={!available || ask.isPending}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              available
                ? 'Pose ta question sur ce dossier… (Entrée pour envoyer, Maj+Entrée pour un retour à la ligne)'
                : 'Copilote indisponible : aucune clé d’API configurée côté serveur.'
            }
            className="px-3 py-2 text-sm outline-none resize-y"
            style={{
              background: colors.bgBase,
              color: available ? colors.textPrimary : colors.textMuted,
              border: `1px ${available ? 'solid' : 'dashed'} ${tooLong ? colors.danger : colors.borderMedium}`,
              borderRadius: radius.md,
              cursor: available && !ask.isPending ? 'text' : 'not-allowed',
            }}
          />

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-[11px]" style={{ color: tooLong ? colors.danger : colors.textFaint }}>
              {tooLong
                ? `Question trop longue : ${formatInt(trimmed.length)} / ${formatInt(maxLength)} caractères.`
                : displayedCount === 0
                  ? 'Aucun échange enregistré sur ce dossier.'
                  : `${formatInt(displayedCount)} ligne(s) de conversation enregistrée(s).`}
            </span>

            <div className="flex items-center gap-2">
              {canReset && messages.length > 0 && !confirmReset && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={ask.isPending || reset.isPending}
                  onClick={() => setConfirmReset(true)}
                >
                  Effacer la conversation
                </Button>
              )}

              {canReset && confirmReset && (
                /*
                  Confirmation en deux temps, sans modale : l'effacement est
                  IRREVERSIBLE et supprime une trace d'audit. Un simple clic sur
                  un bouton discret serait trop facile a declencher par erreur.
                */
                <span className="flex items-center gap-2">
                  <span className="text-[11px]" style={{ color: colors.warning }}>
                    Effacer définitivement ?
                  </span>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={reset.isPending}
                    onClick={() =>
                      reset.mutate(undefined, { onSuccess: () => setConfirmReset(false) })
                    }
                  >
                    Confirmer
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    Annuler
                  </Button>
                </span>
              )}

              <Button
                variant="primary"
                size="sm"
                loading={ask.isPending}
                disabled={!canSend}
                onClick={handleSend}
              >
                Demander au copilote
              </Button>
            </div>
          </div>

          {available && (
            <p className="text-[11px] leading-relaxed" style={{ color: colors.textFaint }}>
              Les données transmises au modèle sont pseudonymisées — identifiants seulement, aucun
              nom, aucun RIB — et limitées à ce dossier. Le copilote recommande, il ne décide pas :
              le verdict reste ta signature.
            </p>
          )}
        </div>
      </div>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

function CopilotStateBadge({ loading, available }: { loading: boolean; available: boolean }) {
  const tone = loading
    ? { bg: colors.bgOverlay, fg: colors.textMuted, label: 'Vérification…' }
    : available
      ? { bg: colors.successBg, fg: colors.success, label: 'Opérationnel' }
      : { bg: colors.warningBg, fg: colors.warning, label: 'Indisponible' }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] whitespace-nowrap shrink-0"
      style={{ background: tone.bg, color: tone.fg, borderRadius: radius.full }}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${available && !loading ? 'animate-pulse' : ''}`}
        style={{ background: tone.fg }}
      />
      {tone.label}
    </span>
  )
}

/**
 * Presentation affichee sur un dossier vierge.
 *
 * La liste d'outils vient du SERVEUR (`status.tools`), elle n'est plus codee en
 * dur : c'est le backend qui sait ce que le modele peut appeler, et une liste
 * front figee finirait par annoncer des capacites disparues — ou taire les
 * nouvelles.
 */
function CopilotIntro({ tools }: { tools: string[] }) {
  return (
    <div
      className="flex flex-col gap-3 px-3 py-3"
      style={{
        background: colors.bgBase,
        border: `1px solid ${colors.borderSubtle}`,
        borderRadius: radius.md,
      }}
    >
      <p className="text-xs leading-relaxed" style={{ color: colors.textSecondary }}>
        Le copilote n’a pas accès à la base : il interroge ce dossier par des fonctions serveur, et
        ne voit que leurs réponses. Chaque consultation est enregistrée et consultable sous la
        réponse.
      </p>

      {tools.length === 0 ? (
        <span className="text-[11px]" style={{ color: colors.textFaint }}>
          Aucun outil déclaré par le serveur.
        </span>
      ) : (
        <div className="flex flex-col gap-2">
          {tools.map((tool) => (
            <div key={tool} className="flex flex-col gap-0.5">
              <span className="font-mono text-[11px]" style={{ color: colors.teal }}>
                {tool}
              </span>
              <span className="text-[11px]" style={{ color: colors.textMuted }}>
                {copilotToolHint(tool) ?? copilotToolLabel(tool)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
