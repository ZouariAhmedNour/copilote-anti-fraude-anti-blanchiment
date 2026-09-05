// src/modules/investigations/screens/InvestigationCaseScreen.tsx
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertBanner, Button, Card, EmptyState, PageHeader, SectionHeader } from '@/components/ui'
import { pageWrap } from '@/styles/layouts'
import { colors, radius } from '@/theme/tokens'
import { formatDateTime, formatInt } from '@/utils/format'
import { apiMessage, httpStatus } from '@/utils/httpError'
import { useAuth } from '@/modules/auth/context/AuthContext'
/**
 * `useClient` vient de hooks/useClients.ts (pluriel) et NON de hooks/useClient.ts :
 * ce second fichier importe `fetchClientById`, supprimee depuis que le collegue a
 * regroupe son API dans `clientsApi`. Il est casse — a lui de le supprimer.
 */
import { useClient } from '@/modules/clients/hooks/useClients'
import CaseAlertsTable from '../components/CaseAlertsTable'
import CaseStatusDialog from '../components/CaseStatusDialog'
import CaseSummaryGrid from '../components/CaseSummaryGrid'
import CopilotPanel from '../components/CopilotPanel'
import { CasePriorityBadge, CaseStatusBadge, UnassignedChip } from '../components/InvestigationBadges'
import VerdictDialog from '../components/VerdictDialog'
import { useAssignCase, useSetAlertVerdict, useUpdateCaseStatus } from '../hooks/useCaseActions'
import { useInvestigationCase } from '../hooks/useInvestigationCase'
import { AlertVerdict, type CaseAlertResponseDto, type InvestigationStatus } from '../types'

interface Props {
  name?: string
}

const WRITE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPERVISOR', 'COMPLIANCE_OFFICER']

export default function InvestigationCaseScreen({ name }: Props) {
  const { caseId: caseIdParam } = useParams<{ caseId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const canWrite = (user?.roles ?? []).some((role) => WRITE_ROLES.includes(role))

  // `Number('abc')` vaut NaN : on retombe sur null pour desactiver la requete
  // plutot que d'appeler /cases/NaN et de recolter un 400.
  const parsed = Number(caseIdParam)
  const caseId = Number.isInteger(parsed) && parsed > 0 ? parsed : null

  const caseQuery = useInvestigationCase(caseId)
  const kase = caseQuery.data

  /**
   * Le nom du client se resout ICI et nulle part ailleurs.
   *
   * Le dossier ne porte que `clientId` (barriere anti-PII cote backend). Faire
   * cette resolution dans la file d'attente coûterait une requete par ligne :
   * le N+1 deja subi ailleurs. Sur un ecran de detail il n'y a qu'un client.
   * `useClient` a `enabled: !!id`, donc passer 0 ne declenche rien.
   */
  const clientQuery = useClient(kase?.clientId ?? 0)
  const client = clientQuery.data
  const clientName = client ? `${client.firstName} ${client.lastName}` : null

  const assign = useAssignCase()
  const updateStatus = useUpdateCaseStatus()
  const setVerdict = useSetAlertVerdict()

  const [statusOpen, setStatusOpen] = useState(false)
  const [verdictTarget, setVerdictTarget] = useState<CaseAlertResponseDto | null>(null)

  const notFound = caseQuery.isError && httpStatus(caseQuery.error) === 404
  const forbidden = caseQuery.isError && httpStatus(caseQuery.error) === 403
  const isMine = Boolean(user?.username) && kase?.assignedTo === user?.username

  const handleAssign = () => {
    if (!caseId || !user?.username) return
    assign.mutate({ caseId, assignee: user.username })
  }

  const handleStatus = (status: InvestigationStatus, resolution: string | null) => {
    if (!caseId) return
    updateStatus.mutate(
      { caseId, status, resolution },
      // On ne ferme la modale qu'au SUCCES : sur un 400 (« resolution
      // obligatoire »), fermer effacerait le texte deja saisi.
      { onSuccess: () => setStatusOpen(false) },
    )
  }

  const handleVerdict = (verdict: AlertVerdict, note: string | null) => {
    if (!caseId || !verdictTarget) return
    setVerdict.mutate(
      { caseId, linkId: verdictTarget.id, verdict, note },
      { onSuccess: () => setVerdictTarget(null) },
    )
  }

  if (caseId === null) {
    return (
      <div className={pageWrap}>
        <EmptyState
          title="Identifiant de dossier invalide"
          desc="L’URL ne contient pas un identifiant de dossier exploitable."
          action={
            <Button variant="primary" size="sm" onClick={() => navigate('/investigations')}>
              Retour à la file d’attente
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className={pageWrap}>
      <PageHeader
        title={kase?.reference ?? `Dossier #${caseId}`}
        subtitle={kase?.title ?? name ?? 'Dossier d’investigation'}
        breadcrumb={['TrustGuard', 'Opérations', 'Investigations', kase?.reference ?? `#${caseId}`]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" size="sm" onClick={() => navigate('/investigations')}>
              Retour à la file
            </Button>

            {kase && (
              // Pont vers le module comportemental : les habitudes du client
              // expliquent pourquoi ces transactions ont declenche des alertes.
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/behavior/${kase.clientId}`)}
              >
                Profil du client
              </Button>
            )}

            {kase && canWrite && !kase.assignedTo && (
              <Button
                variant="primary"
                size="sm"
                loading={assign.isPending}
                disabled={!user?.username}
                onClick={handleAssign}
              >
                Prendre le dossier
              </Button>
            )}

            {kase && canWrite && (
              <Button variant="primary" size="sm" onClick={() => setStatusOpen(true)}>
                Changer le statut
              </Button>
            )}
          </div>
        }
      />

      {forbidden && (
        <AlertBanner
          type="warning"
          title="Accès refusé"
          message="Ton rôle ne permet pas de consulter les dossiers d’investigation."
        />
      )}

      {caseQuery.isError && !forbidden && !notFound && (
        <AlertBanner
          type="danger"
          title="Dossier indisponible"
          message={apiMessage(caseQuery.error, 'Le dossier n’a pas pu être chargé.')}
        />
      )}

      {assign.isError && (
        <AlertBanner
          type="danger"
          title="Attribution impossible"
          message={apiMessage(assign.error)}
          onClose={() => assign.reset()}
        />
      )}

      {updateStatus.isSuccess && (
        <AlertBanner
          type="success"
          title="Statut mis à jour"
          message="Le dossier reflète le nouveau statut ci-dessous."
          onClose={() => updateStatus.reset()}
        />
      )}

      {clientQuery.isError && (
        <AlertBanner
          type="warning"
          title="Client introuvable"
          /* Le dossier reste exploitable sans le nom : c'est un enrichissement,
             pas une dependance. */
          message="Le nom du client n’a pas pu être chargé. Le dossier reste consultable."
        />
      )}

      {notFound && (
        <Card>
          <EmptyState
            title="Dossier introuvable"
            desc={`Aucun dossier ne porte l’identifiant #${caseId}. Il a peut-être été supprimé.`}
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/investigations')}>
                Retour à la file d’attente
              </Button>
            }
          />
        </Card>
      )}

      {caseQuery.isLoading && (
        <Card>
          <div className="flex flex-col gap-3 py-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <span
                key={`skeleton-${index}`}
                className="block h-4 animate-pulse"
                style={{ background: colors.bgOverlay, borderRadius: radius.sm, width: `${90 - index * 15}%` }}
              />
            ))}
          </div>
        </Card>
      )}

      {kase && (
        <>
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-wider" style={{ color: colors.textMuted }}>
                  État du dossier
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <CaseStatusBadge status={kase.status} serverLabel={kase.statusLabel} />
                  <CasePriorityBadge priority={kase.priority} serverLabel={kase.priorityLabel} />
                </div>
              </div>

              <dl className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Client</dt>
                  <dd style={{ color: colors.textPrimary }}>
                    {/* Le dossier ne connait que l'id : le nom vient du module
                        clients, cote navigateur uniquement. */}
                    {clientName ?? `Client #${kase.clientId}`}
                    <span style={{ color: colors.textFaint }}> · #{kase.clientId}</span>
                  </dd>
                </div>

                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Assigné à</dt>
                  <dd>
                    {kase.assignedTo ? (
                      <span style={{ color: isMine ? colors.teal : colors.textPrimary }}>
                        {kase.assignedTo}
                        {isMine && ' · moi'}
                      </span>
                    ) : (
                      <UnassignedChip />
                    )}
                  </dd>
                </div>

                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Ouvert le</dt>
                  <dd style={{ color: colors.textPrimary }}>{formatDateTime(kase.openedAt)}</dd>
                </div>

                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Dernière mise à jour</dt>
                  <dd style={{ color: colors.textPrimary }}>{formatDateTime(kase.updatedAt)}</dd>
                </div>

                {kase.closedAt && (
                  <div className="flex flex-col gap-1">
                    <dt style={{ color: colors.textMuted }}>Clôturé le</dt>
                    <dd style={{ color: colors.textPrimary }}>{formatDateTime(kase.closedAt)}</dd>
                  </div>
                )}
              </dl>
            </div>

            {kase.resolution && (
              <div
                className="mt-4 px-3 py-2.5 text-xs leading-relaxed"
                style={{
                  background: colors.bgBase,
                  color: colors.textSecondary,
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: radius.md,
                }}
              >
                <span className="block font-medium mb-1" style={{ color: colors.textMuted }}>
                  Conclusion de l’enquête
                </span>
                {kase.resolution}
              </div>
            )}
          </Card>

          <CaseSummaryGrid kase={kase} />

          {setVerdict.isError && (
            <AlertBanner
              type="danger"
              title="Verdict non enregistré"
              message={apiMessage(setVerdict.error)}
              onClose={() => setVerdict.reset()}
            />
          )}

          <Card>
            <SectionHeader
              title="Alertes du dossier"
              subtitle={`${formatInt(kase.alerts.length)} alerte(s) rattachée(s) — chaque ligne attend un verdict`}
            />

            {kase.alerts.length === 0 ? (
              <EmptyState
                title="Aucune alerte rattachée"
                /* Cas theoriquement impossible : un dossier naît d'une alerte.
                   S'il arrive, c'est un signal, pas un etat normal. */
                desc="Ce dossier ne contient aucune alerte, ce qui est anormal : un dossier est ouvert par le déclenchement d’une alerte."
              />
            ) : (
              <CaseAlertsTable
                alerts={kase.alerts}
                canWrite={canWrite}
                pendingLinkId={setVerdict.isPending ? (setVerdict.variables?.linkId ?? null) : null}
                onQualify={(alert) => setVerdictTarget(alert)}
              />
            )}
          </Card>

          {/*
            `messageCount` reste passe alors que le panneau interroge lui-meme
            `/copilot/status`.

            Why: c'est une amorce d'affichage. Le compteur du dossier est deja
            charge quand l'ecran s'affiche, celui du statut arrive un aller-retour
            plus tard ; sans cette valeur initiale, le pied du panneau annoncerait
            « aucun echange » pendant une fraction de seconde sur un dossier qui
            en compte trente.
          */}
          <CopilotPanel caseId={caseId} messageCount={kase.copilotMessageCount} />

          {/*
            Les deux modales sont MONTEES a l'ouverture et DEMONTEES a la fermeture,
            au lieu de rester en place avec une prop `open`.

            Why: leur etat local (statut vise, resolution, verdict, note) doit
            repartir de zero a chaque ouverture, et surtout quand le dossier change
            sous elles — un refetch peut faire arriver un verdict pose par un
            collegue pendant la saisie. C'etait fait dans un `useEffect` qui
            appelait `setState`, ce que React signale desormais comme une erreur
            (rendus en cascade). Le `key` fait le meme travail : il change, le
            composant se remonte, l'etat est neuf. Et rien ne peut etre oublie dans
            la reinitialisation, contrairement a un effet ecrit a la main.
          */}
          {statusOpen && (
            <CaseStatusDialog
              key={kase.status}
              current={kase.status}
              isPending={updateStatus.isPending}
              error={updateStatus.isError ? updateStatus.error : null}
              onClose={() => {
                setStatusOpen(false)
                updateStatus.reset()
              }}
              onSubmit={handleStatus}
            />
          )}

          {verdictTarget && (
            <VerdictDialog
              key={verdictTarget.id}
              alert={verdictTarget}
              isPending={setVerdict.isPending}
              error={setVerdict.isError ? setVerdict.error : null}
              onClose={() => {
                setVerdictTarget(null)
                setVerdict.reset()
              }}
              onSubmit={handleVerdict}
            />
          )}
        </>
      )}
    </div>
  )
}