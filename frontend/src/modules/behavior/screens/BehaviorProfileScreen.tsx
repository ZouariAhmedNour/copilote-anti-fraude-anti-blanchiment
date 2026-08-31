// src/modules/behavior/screens/BehaviorProfileScreen.tsx
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertBanner, Button, Card, EmptyState, PageHeader, SectionHeader } from '@/components/ui'
import { grid2, pageWrap } from '@/styles/layouts'
import { colors, radius } from '@/theme/tokens'
/**
 * On importe `useClient` depuis hooks/useClients.ts et NON depuis
 * hooks/useClient.ts : ce second fichier importe `fetchClientById`, une
 * fonction qui n'existe plus depuis que le collegue a regroupe son API dans
 * l'objet `clientsApi`. Il est casse — a lui de le supprimer.
 */
import { useClient } from '@/modules/clients/hooks/useClients'
import BehaviorStatusBadge from '../components/BehaviorStatusBadge'
import HabitList from '../components/HabitList'
import type { HabitRow } from '../components/HabitList'
import ProfileStatsGrid from '../components/ProfileStatsGrid'
import { useBehaviorProfile } from '../hooks/useBehaviorProfile'
import { useRebuildProfile } from '../hooks/useRebuildProfile'
import { formatAmount, formatDate, formatDateTime, formatHour, formatInt, formatShare } from '../utils/format'
import { httpMessage, httpStatus } from '../utils/httpError'

interface Props {
  name?: string
}

/**
 * Complement d'information d'une ligne d'habitude.
 *
 * On affiche les occurrences ET les jours distincts parce que c'est exactement
 * le couple sur lequel le backend decide : « 5 fois sur 1 jour » est une rafale,
 * « 5 fois sur 5 jours » est une habitude. Sans les jours distincts, l'analyste
 * ne peut pas comprendre pourquoi une valeur frequente n'est pas retenue.
 */
function habitHint(occurrenceCount: number, distinctDays: number, usual: boolean | null): string {
  const base = `${formatInt(occurrenceCount)} tx · ${formatInt(distinctDays)} j`
  return usual === false ? `${base} · en formation` : base
}

export default function BehaviorProfileScreen({ name }: Props) {
  const { clientId: clientIdParam } = useParams<{ clientId: string }>()
  const navigate = useNavigate()

  // `Number('abc')` vaut NaN : on retombe sur null pour desactiver les requetes
  // plutot que d'appeler /profiles/NaN.
  const parsed = Number(clientIdParam)
  const clientId = Number.isInteger(parsed) && parsed > 0 ? parsed : null

  const clientQuery = useClient(clientId ?? 0)
  const profileQuery = useBehaviorProfile(clientId)
  const rebuild = useRebuildProfile(clientId)

  const client = clientQuery.data
  const profile = profileQuery.data

  const fullName = client ? `${client.firstName} ${client.lastName}` : `Client #${clientId ?? '?'}`

  /**
   * Un 404 signifie « profil pas encore calcule » : c'est un etat vide normal,
   * pas une panne. Tout autre code est une vraie erreur.
   *
   * Prerequis backend : `ProfileNotAvailableException` porte bien
   * `@ResponseStatus(NOT_FOUND)`, mais le `@ExceptionHandler(Exception.class)`
   * du GlobalExceptionHandler l'intercepte avant et renvoie un 500. Sans le
   * handler dedie cote backend, ce cas tombe dans la banniere rouge ci-dessous
   * au lieu de l'etat vide.
   */
  const profileMissing = profileQuery.isError && httpStatus(profileQuery.error) === 404
  const profileFailed = profileQuery.isError && !profileMissing

  const countryRows: HabitRow[] = useMemo(
    () =>
      (profile?.usualCountries ?? []).map((country) => ({
        key: country.country,
        label: country.country,
        hint: habitHint(country.occurrenceCount, country.distinctDays, country.usual),
        value: formatShare(country.share, 1),
        share: country.share,
      })),
    [profile],
  )

  const beneficiaryRows: HabitRow[] = useMemo(
    () =>
      (profile?.usualBeneficiaries ?? []).map((beneficiary) => ({
        key: String(beneficiary.beneficiaryId),
        label: beneficiary.beneficiaryName ?? `Bénéficiaire #${beneficiary.beneficiaryId}`,
        hint: habitHint(beneficiary.occurrenceCount, beneficiary.distinctDays, beneficiary.usual),
        value: formatAmount(beneficiary.totalAmount),
        // Le DTO porte maintenant un vrai `share` : la barre est proportionnelle
        // au total de la baseline, plus au plus gros beneficiaire de la liste.
        share: beneficiary.share,
      })),
    [profile],
  )

  const hourRows: HabitRow[] = useMemo(
    () =>
      (profile?.usualHours ?? []).map((hour) => ({
        key: String(hour.hour),
        label: formatHour(hour.hour),
        hint: habitHint(hour.occurrenceCount, hour.distinctDays, hour.usual),
        value: formatShare(hour.share, 1),
        share: hour.share,
      })),
    [profile],
  )

  if (clientId === null) {
    return (
      <div className={pageWrap}>
        <EmptyState
          title="Identifiant client invalide"
          desc="L'URL ne contient pas un identifiant de client exploitable."
          action={
            <Button variant="primary" size="sm" onClick={() => navigate('/behavior')}>
              Retour à la surveillance
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className={pageWrap}>
      <PageHeader
        title={fullName}
        subtitle={name ?? 'Profil comportemental du client'}
        breadcrumb={['TrustGuard', 'Opérations', 'Profil comportemental', fullName]}
        actions={
          <div className="flex items-center gap-2">
            {/* Retour vers /behavior et non /clients : l'analyste vient de la
                liste comportementale, et le volet Clients ne lui est pas destine. */}
            <Button variant="secondary" size="sm" onClick={() => navigate('/behavior')}>
              Retour à la liste
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => rebuild.mutate(undefined)}
              disabled={rebuild.isPending}
            >
              {rebuild.isPending ? 'Recalcul…' : 'Recalculer le profil'}
            </Button>
          </div>
        }
      />

      {clientQuery.isError && (
        <AlertBanner
          type="warning"
          title="Client introuvable"
          message={httpMessage(clientQuery.error, "Les informations du client n'ont pas pu être chargées. Le profil comportemental reste consultable.")}
        />
      )}

      {profileFailed && (
        <AlertBanner
          type="danger"
          title="Profil indisponible"
          message={httpMessage(profileQuery.error)}
        />
      )}

      {rebuild.isError && (
        <AlertBanner
          type="danger"
          title="Recalcul impossible"
          message={httpMessage(rebuild.error)}
          onClose={() => rebuild.reset()}
        />
      )}

      {rebuild.isSuccess && (
        <AlertBanner
          type="success"
          title="Profil recalculé"
          message="Les statistiques ci-dessous reflètent le dernier calcul."
          onClose={() => rebuild.reset()}
        />
      )}

      {profileQuery.isLoading && (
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

      {profileMissing && (
        <Card>
          <EmptyState
            title="Aucun profil comportemental"
            desc="Ce client n'a pas encore de profil calculé, faute d'historique suffisant ou parce que le calcul n'a jamais été lancé."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => rebuild.mutate(undefined)}
                disabled={rebuild.isPending}
              >
                {rebuild.isPending ? 'Calcul en cours…' : 'Calculer maintenant'}
              </Button>
            }
          />
        </Card>
      )}

      {profile && (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-wider" style={{ color: colors.textMuted }}>
                  Statut comportemental
                </span>
                <BehaviorStatusBadge status={profile.behaviorStatus} />
              </div>

              <dl className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Fenêtre lue</dt>
                  <dd style={{ color: colors.textPrimary }}>
                    {formatDate(profile.windowStart)} → {formatDate(profile.windowEnd)}
                  </dd>
                </div>
                {/*
                  La baseline s'arrete AVANT la fenetre : les `maturityDays`
                  derniers jours sont volontairement exclus de la reference.
                  C'est ce decalage qui empeche une rafale recente de se
                  declarer elle-meme habituelle. L'afficher evite la question
                  « pourquoi mes 5 dernieres transactions ne comptent pas ? ».
                */}
                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Baseline de référence</dt>
                  <dd style={{ color: colors.textPrimary }}>
                    {formatDate(profile.baselineStart)} → {formatDate(profile.baselineEnd)}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Maturité</dt>
                  <dd style={{ color: profile.baselineMature ? colors.success : colors.warning }}>
                    {profile.baselineMature ? 'Baseline mature' : 'Baseline en formation'}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt style={{ color: colors.textMuted }}>Dernier calcul</dt>
                  <dd style={{ color: colors.textPrimary }}>{formatDateTime(profile.lastUpdated)}</dd>
                </div>
              </dl>
            </div>
          </Card>

          {/*
            Resume de la zone recente : les transactions exclues de la baseline,
            donc exactement celles qui sont JUGEES contre elle. C'est ici que
            l'attaque apparait, pas dans les statistiques ci-dessous.
          */}
          {(profile.recentTransactionCount ?? 0) > 0 && (
            <AlertBanner
              type={(profile.recentMaxDeviationScore ?? 0) >= 70 ? 'danger' : 'info'}
              title={`Activité récente : ${formatInt(profile.recentTransactionCount)} opération(s) hors baseline`}
              message={
                `Écart maximum observé : ${formatInt(profile.recentMaxDeviationScore)}/100` +
                (profile.recentTopTransactionId !== null
                  ? ` — transaction #${profile.recentTopTransactionId}.`
                  : '.')
              }
            />
          )}

          <ProfileStatsGrid profile={profile} />

          <div className={grid2}>
            <Card>
              <HabitList
                title="Pays habituels"
                subtitle="Répartition des transactions de la baseline par pays de destination"
                rows={countryRows}
                emptyLabel="Aucun pays enregistré sur la baseline."
              />
            </Card>

            <Card>
              <HabitList
                title="Heures habituelles"
                subtitle="Créneaux horaires les plus fréquents"
                rows={hourRows}
                emptyLabel="Aucun créneau horaire dominant."
              />
            </Card>
          </div>

          <Card>
            <HabitList
              title="Bénéficiaires habituels"
              subtitle="Part de chaque bénéficiaire dans les transactions de référence"
              rows={beneficiaryRows}
              emptyLabel="Aucun bénéficiaire récurrent."
            />
          </Card>

          <Card>
            <SectionHeader
              title="Analyser une transaction"
              subtitle="Comparer une transaction précise à ce profil pour en mesurer l'écart"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => navigate('/behavior/analysis')}>
                Ouvrir l’analyse d’écart
              </Button>
              {/* Raccourci vers la transaction la plus deviante de la zone
                  recente : c'est celle que l'analyste veut voir en premier. */}
              {profile.recentTopTransactionId !== null && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`/behavior/analysis?transactionId=${profile.recentTopTransactionId}`)}
                >
                  Analyser la plus déviante (#{profile.recentTopTransactionId})
                </Button>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
