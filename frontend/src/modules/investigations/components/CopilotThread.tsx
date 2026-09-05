// src/modules/investigations/components/CopilotThread.tsx
import { useState } from 'react'
import { colors, radius } from '@/theme/tokens'
import { formatDateTime, formatInt } from '@/utils/format'
import { isTruncatedAnswer, type CopilotMessageDto } from '../types'
import {
  copilotToolLabel,
  groupCopilotTurns,
  isFailedToolResult,
  type CopilotTurnGroup,
} from '../utils/copilotTurns'

interface Props {
  messages: CopilotMessageDto[]
  /** Question en cours d'envoi : affichee en bas du fil, en attente de reponse. */
  pendingQuestion?: string | null
}

/**
 * Fil de conversation du copilote, avec la trace repliable des outils.
 *
 * <h2>La trace n'est pas un gadget de debug</h2>
 * <p>Un analyste qui doute d'un chiffre avance par le modele doit pouvoir voir la
 * donnee exacte que le copilote avait sous les yeux. C'est ce qui distingue un
 * assistant verifiable d'un oracle : sans la trace, la seule facon de controler
 * une affirmation serait de refaire le travail a la main, et le copilote
 * n'apporterait plus rien. Elle est repliee par defaut pour ne pas noyer la
 * reponse, jamais absente.</p>
 */
export default function CopilotThread({ messages, pendingQuestion }: Props) {
  const groups = groupCopilotTurns(messages)

  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <CopilotTurnBlock key={group.key} group={group} />
      ))}

      {pendingQuestion && (
        <div className="flex flex-col gap-2">
          <QuestionBubble text={pendingQuestion} author={null} at={null} />
          <ThinkingLine />
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

function CopilotTurnBlock({ group }: { group: CopilotTurnGroup }) {
  const [traceOpen, setTraceOpen] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      {group.question ? (
        <QuestionBubble
          text={group.question.content ?? ''}
          author={group.question.author}
          at={group.question.createdAt}
        />
      ) : (
        /* Reponse sans question : on le DIT plutot que de laisser croire a un
           monologue du copilote. */
        <span className="text-[11px] italic" style={{ color: colors.textFaint }}>
          Question absente de l’historique.
        </span>
      )}

      {group.tools.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setTraceOpen((open) => !open)}
            className="self-start inline-flex items-center gap-1.5 px-2 py-1 text-[11px] transition-colors"
            style={{
              background: traceOpen ? colors.tealBg : 'transparent',
              color: traceOpen ? colors.teal : colors.textMuted,
              border: `1px solid ${traceOpen ? colors.teal : colors.borderSubtle}`,
              borderRadius: radius.full,
            }}
            aria-expanded={traceOpen}
          >
            <span style={{ transform: traceOpen ? 'rotate(90deg)' : 'none', display: 'inline-block' }}>
              ▸
            </span>
            {formatInt(group.tools.length)} consultation(s) de données
            <span style={{ color: colors.textFaint }}>
              · {group.tools.map((tool) => copilotToolLabel(tool.toolName)).join(', ')}
            </span>
          </button>

          {traceOpen && (
            <div className="flex flex-col gap-2 pl-3" style={{ borderLeft: `1px solid ${colors.borderSubtle}` }}>
              {group.tools.map((tool) => (
                <ToolTraceRow key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </div>
      )}

      {group.answers.map((answer) => (
        <AnswerBubble key={answer.id} answer={answer} />
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

function QuestionBubble({
  text,
  author,
  at,
}: {
  text: string
  author: string | null
  at: string | null
}) {
  return (
    <div className="flex flex-col gap-1 items-end">
      <div
        className="max-w-[85%] px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap"
        style={{
          background: colors.bgOverlay,
          color: colors.textPrimary,
          border: `1px solid ${colors.borderMedium}`,
          borderRadius: radius.md,
        }}
      >
        {text}
      </div>
      <span className="text-[10px]" style={{ color: colors.textFaint }}>
        {author ?? 'moi'}
        {at && ` · ${formatDateTime(at)}`}
      </span>
    </div>
  )
}

function AnswerBubble({ answer }: { answer: CopilotMessageDto }) {
  const truncated = isTruncatedAnswer(answer)

  return (
    <div className="flex flex-col gap-1 items-start">
      <div
        className="max-w-[92%] px-3 py-2.5 text-xs leading-relaxed whitespace-pre-wrap"
        style={{
          background: colors.bgBase,
          color: colors.textSecondary,
          border: `1px solid ${truncated ? colors.warning : colors.borderSubtle}`,
          borderRadius: radius.md,
        }}
      >
        {answer.content ?? '—'}
      </div>

      {/*
        Le pied de reponse porte le modele, la latence et les tokens.

        Why: ces trois chiffres sont la seule facon, pour l'analyste comme pour
        celui qui paie la facture, de constater ce qu'un echange a coûte. Les
        cacher rendrait la consommation invisible jusqu'a la fin du mois.
      */}
      <span className="flex items-center gap-2 flex-wrap text-[10px]" style={{ color: colors.textFaint }}>
        <span>Copilote</span>
        {answer.model && <span>· {answer.model}</span>}
        {answer.latencyMs !== null && <span>· {(answer.latencyMs / 1000).toFixed(1)} s</span>}
        {(answer.promptTokens !== null || answer.completionTokens !== null) && (
          <span>
            · {formatInt((answer.promptTokens ?? 0) + (answer.completionTokens ?? 0))} tokens
          </span>
        )}
        {answer.createdAt && <span>· {formatDateTime(answer.createdAt)}</span>}
        {truncated && (
          <span
            className="px-1.5 py-0.5"
            style={{ background: colors.warningBg, color: colors.warning, borderRadius: radius.full }}
          >
            réponse tronquée
          </span>
        )}
      </span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

function ToolTraceRow({ tool }: { tool: CopilotMessageDto }) {
  const [open, setOpen] = useState(false)
  const failed = isFailedToolResult(tool.content)
  const accent = failed ? colors.orange : colors.teal

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 text-left text-[11px]"
        aria-expanded={open}
      >
        <span className="font-mono" style={{ color: accent }}>
          {tool.toolName ?? '?'}
        </span>
        <span style={{ color: colors.textMuted }}>{copilotToolLabel(tool.toolName)}</span>
        {failed && (
          <span
            className="px-1.5 py-0.5 text-[10px]"
            style={{ background: colors.orangeBg, color: colors.orange, borderRadius: radius.full }}
          >
            échec
          </span>
        )}
        <span style={{ color: colors.textFaint }}>{open ? 'masquer' : 'voir la donnée'}</span>
      </button>

      {open && (
        <div className="flex flex-col gap-1.5">
          {/* Les arguments viennent du MODELE : c'est la seule facon de constater
              qu'il a demande la bonne transaction, et pas une autre. */}
          {tool.toolArguments && tool.toolArguments !== '{}' && (
            <pre
              className="px-2.5 py-1.5 text-[10px] font-mono overflow-x-auto"
              style={{
                background: colors.bgBase,
                color: colors.textMuted,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: radius.sm,
              }}
            >
              {tool.toolArguments}
            </pre>
          )}
          <pre
            className="px-2.5 py-1.5 text-[10px] font-mono whitespace-pre-wrap max-h-64 overflow-y-auto"
            style={{
              background: colors.bgBase,
              color: failed ? colors.orange : colors.textSecondary,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: radius.sm,
            }}
          >
            {tool.content ?? '(vide)'}
          </pre>
        </div>
      )}
    </div>
  )
}

function ThinkingLine() {
  return (
    <div className="flex items-center gap-2 text-[11px]" style={{ color: colors.textMuted }}>
      <span className="flex gap-1">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: colors.teal, animationDelay: `${index * 150}ms` }}
          />
        ))}
      </span>
      Le copilote consulte le dossier…
    </div>
  )
}
