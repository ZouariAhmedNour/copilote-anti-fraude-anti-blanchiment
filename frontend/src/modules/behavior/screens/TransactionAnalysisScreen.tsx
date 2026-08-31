// src/modules/behavior/screens/TransactionAnalysisScreen.tsx
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertBanner, Button, Card, EmptyState, PageHeader, SectionHeader, StatCard } from '@/components/ui'
import { grid3, pageWrap } from '@/styles/layouts'
import { colors, radius } from '@/theme/tokens'
import BehaviorStatusBadge from '../components/BehaviorStatusBadge'
import DeviationSignalCard from '../components/DeviationSignalCard'
import SeverityBadge from '../components/SeverityBadge'
import { useAnalyzeTransaction } from '../hooks/useAnalyzeTransaction'
import { formatDate, formatDateTime, formatInt, formatNumber } from '../utils/format'
import { httpMessage, httpStatus } from '../utils/httpError'
import { severityTone } from '../utils/severity'

interface Props {
  name?: string
}

/** Identifiant entier strictement positif, ou null. */
function parseId(raw: string | null): number | null {
  if (raw === null || raw.trim().length === 0) return null
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export default function TransactionAnalysisScreen({ name }: Props) {
  const navigate = useNavigate()

  /**
   * Pre-remplissage par l'URL : `/behavior/analysis?transactionId=42`.
   * C'est ce que produit le bouton « Analyser la plus déviante » de la fiche
   * client, qui connait deja `recentTopTransactionId`.
   */
  const [searchParams] = useSearchParams()
  const initialId = parseId(searchParams.get('transactionId'))

  const [rawId, setRawId] = useState(initialId !== null ? String(initialId) : '')

  /**
   * L'analyse est une QUERY (GET), plus une mutation : c'est donc une variable
   * d'etat — l'identifiant SOUMIS — qui declenche l'appel, et non un `mutate()`.
   * Tant que `submittedId` vaut null, `enabled` bloque la requete.
   */
  const [submittedId, setSubmittedId] = useState<number | null>(initialId)

  const analyze = useAnalyzeTransaction(submittedId)
  const transactionId = parseId(rawId)

  /**
   * Pas de <form> ici volontairement : le composant `Button` du design system
   * n'expose pas d'attribut `type`, et un bouton sans type dans un formulaire
   * vaut `submit` — on declencherait alors deux fois l'appel (submit + onClick).
   * On gere donc la touche Entree explicitement sur le champ.
   */
  const submit = () => {
    if (transactionId === null || analyze.isFetching) return
    // Re-soumettre le MEME identifiant ne changerait pas la cle de cache et ne
    // relancerait donc rien : on demande explicitement un rafraichissement.
    if (transactionId === submittedId) {
      void analyze.refetch()
      return
    }
    setSubmittedId(transactionId)
  }

  const clear = () => setSubmittedId(null)

  const analysis = analyze.data
  const notFound = analyze.isError && httpStatus(analyze.error) === 404

  /**
   * Baseline absente ou trop courte : le backend repond 200 avec
   * profileAvailable = false et une raison lisible. Ce n'est PAS une erreur, et
   * surtout il ne faut pas afficher le score : il vaut 0 par convention, ce qui
   * se lirait « transaction parfaitement normale » alors qu'on n'a simplement
   * rien pour la juger.
   */
  const unavailable = analysis !== undefined && !analysis.profileAvailable

  return (
    <div className={pageWrap}>
      <PageHeader
        title={name ?? "Analyse d'écart comportemental"}
        subtitle="Comparer une transaction au profil habituel de son client"
        breadcrumb={['TrustGuard', 'Opérations', 'Profil comportemental', 'Analyse']}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/behavior')}>
            Retour à la liste
          </Button>
        }
      />

      <Card>
        <SectionHeader
          title="Transaction à analyser"
          subtitle="Saisis l'identifiant de la transaction ; le backend la compare à la baseline déjà calculée pour son client"
        />

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={1}
            value={rawId}
            onChange={(event) => setRawId(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
            placeholder="Identifiant de la transaction"
            className="flex-1 min-w-[220px] px-3 py-2 text-sm outline-none"
            style={{
              background: colors.bgBase,
              color: colors.textPrimary,
              border: `1px solid ${colors.borderMedium}`,
              borderRadius: radius.md,
            }}
          />
          <Button
            variant="primary"
            size="sm"
            onClick={submit}
            disabled={transactionId === null || analyze.isFetching}
          >
            {analyze.isFetching ? 'Analyse…' : 'Analyser'}
          </Button>
        </div>

        {rawId.length > 0 && transactionId === null && (
          <p className="text-xs mt-2" style={{ color: colors.warning }}>
            Saisis un identifiant entier positif.
          </p>
        )}
      </Card>

      {notFound && (
        <AlertBanner
          type="warning"
          title="Transaction introuvable"
          message="Aucune transaction ne porte cet identifiant."
          onClose={clear}
        />
      )}

      {analyze.isError && !notFound && (
        <AlertBanner
          type="danger"
          title="Analyse impossible"
          message={httpMessage(analyze.error)}
          onClose={clear}
        />
      )}

      {unavailable && analysis && (
        <Card>
          <EmptyState
            title="Pas de référence exploitable"
            desc={
              analysis.unavailableReason ??
              "Le client de cette transaction n'a pas de baseline suffisante pour juger l'écart."
            }
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(`/behavior/${analysis.clientId}`)}
              >
                Ouvrir le profil du client #{analysis.clientId}
              </Button>
            }
          />
        </Card>
      )}

      {analysis && !unavailable && (
        <>
          <div className={grid3}>
            <StatCard
              label="Score d'écart"
              value={formatNumber(analysis.deviationScore, 1)}
              color={severityTone(analysis.severity).fg}
            />
            <StatCard label="Signaux détectés" value={analysis.signals.length} color={colors.info} />
            <StatCard
              label="Taille de la baseline"
              value={formatInt(analysis.baselineSampleSize)}
              color={colors.teal}
            />
          </div>

          {/*
            Une transaction datee d'AVANT la fin de la baseline fait partie de la
            reference : elle est comparee a un ensemble qui la contient, donc son
            ecart est mecaniquement tire vers le bas. A dire, sinon un score
            faible se lit a tort comme un blanc-seing.
          */}
          {analysis.transactionInBaseline && (
            <AlertBanner
              type="info"
              title="Transaction incluse dans la référence"
              message="Cette transaction appartient elle-même à la baseline du client : son écart est structurellement faible. Pour tester la détection, prends une transaction de la zone récente."
            />
          )}

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex flex-col gap-2">
                  <span className="text-xs uppercase tracking-wider" style={{ color: colors.textMuted }}>
                    Sévérité globale
                  </span>
                  <SeverityBadge severity={analysis.severity} />
                </div>
                {/* `behaviorStatus` est null quand aucun profil n'existe : on ne
                    passe donc jamais la valeur brute au badge. */}
                {analysis.behaviorStatus !== null && (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs uppercase tracking-wider" style={{ color: colors.textMuted }}>
                      Profil du client
                    </span>
                    <BehaviorStatusBadge status={analysis.behaviorStatus} />
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <span className="text-xs uppercase tracking-wider" style={{ color: colors.textMuted }}>
                    Baseline utilisée
                  </span>
                  <span className="text-sm" style={{ color: colors.textPrimary }}>
                    {formatDate(analysis.baselineStart)} → {formatDate(analysis.baselineEnd)}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-xs uppercase tracking-wider" style={{ color: colors.textMuted }}>
                    Analysée le
                  </span>
                  <span className="text-sm" style={{ color: colors.textPrimary }}>
                    {formatDateTime(analysis.analyzedAt)}
                  </span>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/behavior/${analysis.clientId}`)}
              >
                Voir le profil du client
              </Button>
            </div>
          </Card>

          <Card>
            <SectionHeader
              title="Écarts détectés"
              subtitle={`Transaction #${analysis.transactionId} — client #${analysis.clientId}`}
            />

            {analysis.signals.length === 0 ? (
              <EmptyState
                title="Aucun écart"
                desc="Cette transaction est conforme aux habitudes connues du client."
              />
            ) : (
              <div className="flex flex-col gap-3">
                {analysis.signals.map((signal, index) => (
                  // Le DTO ne porte pas d'identifiant de signal ; le couple
                  // type + index est stable pour une reponse donnee.
                  <DeviationSignalCard key={`${signal.type}-${index}`} signal={signal} />
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
