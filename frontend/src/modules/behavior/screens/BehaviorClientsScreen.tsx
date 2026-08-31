// src/modules/behavior/screens/BehaviorClientsScreen.tsx
import { useEffect, useMemo, useState } from 'react'
import { AlertBanner, Button, Card, EmptyState, PageHeader, SectionHeader } from '@/components/ui'
import { pageWrap } from '@/styles/layouts'
import { colors, radius } from '@/theme/tokens'
// Lecture seule du module du collegue : on consomme ses hooks, on n'y ecrit jamais.
import { useClients, useSearchClients } from '@/modules/clients/hooks/useClients'
import BehaviorClientsTable from '../components/BehaviorClientsTable'
import BehaviorStatusSummary from '../components/BehaviorStatusSummary'
import type { BehaviorProfileEntry } from '../hooks/useBehaviorProfiles'
import { useBehaviorProfiles } from '../hooks/useBehaviorProfiles'
import { useRebuildAllProfiles, useRebuildClientProfile } from '../hooks/useRebuildProfile'
import type { BehaviorClientRef } from '../types'
import { formatInt } from '../utils/format'
import { httpMessage, httpStatus } from '../utils/httpError'
import { BEHAVIOR_STATUS_RANK } from '../utils/severity'
import { useBehaviorFiltersStore } from '@/app/store/useBehaviorFiltersStore'

interface Props {
  name?: string
}

const PAGE_SIZE = 10

/** Reference stable : `?? []` creerait un tableau neuf a chaque rendu. */
const NO_CLIENTS: BehaviorClientRef[] = []

/** En dessous de 2 caracteres on ne lance pas de recherche serveur. */
const MIN_SEARCH_LENGTH = 2

export default function BehaviorClientsScreen({ name }: Props) {
  const {
    page,
    search,
    sortByUrgency,
    rebuildAllForbidden,
    setSearch,
    setSortByUrgency,
    nextPage,
    prevPage,
    markRebuildAllForbidden,
  } = useBehaviorFiltersStore()

  /**
   * Debounce de la recherche.
   * Le `clearTimeout` du cleanup est indispensable : sans lui, chaque frappe
   * programme une requete de plus au lieu de remplacer la precedente.
   */
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(timer)
  }, [search])

  const isSearching = debouncedSearch.length >= MIN_SEARCH_LENGTH

  // Une seule des deux requetes est active a la fois : `enabled` evite de
  // charger la page complete pendant qu'on filtre.
  const listQuery = useClients(page, PAGE_SIZE, { enabled: !isSearching })
  const searchQuery = useSearchClients(debouncedSearch, page, PAGE_SIZE)
  const activeQuery = isSearching ? searchQuery : listQuery

  const clients: BehaviorClientRef[] = activeQuery.data?.content ?? NO_CLIENTS
  const totalPages = activeQuery.data?.totalPages ?? 0
  const totalElements = activeQuery.data?.totalElements ?? 0

  const clientIds = useMemo(() => clients.map((client) => client.id), [clients])
  const { byClientId, isLoading: profilesLoading } = useBehaviorProfiles(clientIds)

  const entries = useMemo(
    () =>
      clientIds
        .map((clientId) => byClientId.get(clientId))
        .filter((entry): entry is BehaviorProfileEntry => Boolean(entry)),
    [clientIds, byClientId],
  )

  /**
   * Tri « urgents d'abord », cote client seulement.
   * Le backend sait compter les statuts (`/profiles/stats/status`) mais pas
   * TRIER les clients par statut comportemental : ce tri ne porte donc que sur
   * la PAGE affichee. C'est assume et annonce dans le libelle de la case a cocher.
   */
  const orderedClients = useMemo(() => {
    if (!sortByUrgency) return clients
    const rank = (client: BehaviorClientRef) => {
      const profile = byClientId.get(client.id)?.profile
      return profile ? (BEHAVIOR_STATUS_RANK[profile.behaviorStatus] ?? -1) : -1
    }
    return [...clients].sort((a, b) => rank(b) - rank(a))
  }, [clients, sortByUrgency, byClientId])

  const rebuildClient = useRebuildClientProfile()
  const rebuildAll = useRebuildAllProfiles()

  const rebuildingClientId = rebuildClient.isPending
    ? (rebuildClient.variables?.clientId ?? null)
    : null

  const handleRebuildAll = () => {
    rebuildAll.mutate(undefined, {
      onError: (error) => {
        // L'endpoint n'accepte que SUPER_ADMIN et ADMIN : un ANALYST, un
        // SUPERVISOR ou un COMPLIANCE_OFFICER recoit un 403 alors qu'il a le
        // droit de recalculer client par client. On memorise le refus pour ne
        // plus proposer l'action.
        if (httpStatus(error) === 403) markRebuildAllForbidden()
      },
    })
  }

  const isEmpty = !activeQuery.isLoading && orderedClients.length === 0

  return (
    <div className={pageWrap}>
      <PageHeader
        title={name ?? 'Profil comportemental'}
        subtitle="Habitudes de paiement des clients et écarts détectés"
        breadcrumb={['TrustGuard', 'Opérations', 'Profil comportemental']}
        actions={
          rebuildAllForbidden ? null : (
            <Button variant="secondary" size="sm" onClick={handleRebuildAll} disabled={rebuildAll.isPending}>
              {rebuildAll.isPending ? 'Recalcul en cours…' : 'Recalculer tous les profils'}
            </Button>
          )
        }
      />

      {activeQuery.isError && (
        <AlertBanner
          type="danger"
          title="Chargement impossible"
          message={httpMessage(activeQuery.error, 'La liste des clients est indisponible.')}
        />
      )}

      {rebuildAll.isError && (
        <AlertBanner
          type={httpStatus(rebuildAll.error) === 403 ? 'warning' : 'danger'}
          title={
            httpStatus(rebuildAll.error) === 403
              ? 'Action réservée aux administrateurs'
              : 'Recalcul global impossible'
          }
          message={
            httpStatus(rebuildAll.error) === 403
              ? "Le recalcul de tous les profils exige le rôle ADMIN ou SUPER_ADMIN. Tu peux en revanche recalculer les profils un par un depuis le tableau."
              : httpMessage(rebuildAll.error)
          }
          onClose={() => rebuildAll.reset()}
        />
      )}

      {rebuildAll.isSuccess && (
        <AlertBanner
          type="success"
          title="Recalcul terminé"
          message={`${formatInt(rebuildAll.data)} profil(s) recalculé(s).`}
          onClose={() => rebuildAll.reset()}
        />
      )}

      {rebuildClient.isError && (
        <AlertBanner
          type="danger"
          title="Recalcul du profil impossible"
          message={httpMessage(rebuildClient.error)}
          onClose={() => rebuildClient.reset()}
        />
      )}

      <BehaviorStatusSummary entries={entries} isLoading={profilesLoading} />

      <Card>
        <SectionHeader
          title="Clients surveillés"
          subtitle={
            isSearching
              ? `Résultats pour « ${debouncedSearch} » — ${formatInt(totalElements)} client(s)`
              : `${formatInt(totalElements)} client(s) au total — les compteurs ci-dessus portent sur la page affichée`
          }
        />

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher par nom de famille…"
            className="flex-1 min-w-[220px] px-3 py-2 text-sm outline-none"
            style={{
              background: colors.bgBase,
              color: colors.textPrimary,
              border: `1px solid ${colors.borderMedium}`,
              borderRadius: radius.md,
            }}
          />

          <label
            className="flex items-center gap-2 text-xs cursor-pointer select-none"
            style={{ color: colors.textSecondary }}
          >
            <input
              type="checkbox"
              checked={sortByUrgency}
              onChange={(event) => setSortByUrgency(event.target.checked)}
              className="w-4 h-4 cursor-pointer"
              style={{ accentColor: colors.teal }}
            />
            Trier par urgence (page courante)
          </label>
        </div>

        {isEmpty ? (
          <EmptyState
            title={isSearching ? 'Aucun client trouvé' : 'Aucun client à surveiller'}
            desc={
              isSearching
                ? `Aucun résultat pour « ${debouncedSearch} ». Vérifie l’orthographe du nom de famille.`
                : "Aucun client n'est enregistré pour l'instant."
            }
          />
        ) : (
          <BehaviorClientsTable
            clients={orderedClients}
            byClientId={byClientId}
            isLoading={activeQuery.isLoading}
            rebuildingClientId={rebuildingClientId}
            onRebuild={(clientId) => rebuildClient.mutate({ clientId })}
          />
        )}

        {totalPages > 1 && (
          <div
            className="flex items-center justify-between gap-3 pt-4 mt-4"
            style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
          >
            <span className="text-xs" style={{ color: colors.textMuted }}>
              Page {page + 1} sur {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => prevPage()} disabled={page === 0}>
                Précédent
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => nextPage(totalPages)}
                disabled={page >= totalPages - 1}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}