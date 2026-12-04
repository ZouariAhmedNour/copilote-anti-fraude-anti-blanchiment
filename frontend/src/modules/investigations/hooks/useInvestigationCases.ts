// src/modules/investigations/hooks/useInvestigationCases.ts
import { useQuery } from '@tanstack/react-query'
import { fetchCaseQueue, fetchClientCases, fetchMyCases } from '../api/investigationApi'
import type { InvestigationCaseSummaryDto } from '../types'

/**
 * Fabrique de cles de cache du module.
 *
 * Why passer par une fabrique : `useCaseQueue` et `useInvestigationCase`
 * manipulent le meme dossier sous deux formes (resume dans la liste, complet
 * dans le detail). Les mutations doivent invalider les deux, et une cle ecrite
 * a la main dans un `onSuccess` finit toujours par diverger d'un caractere —
 * l'invalidation devient alors silencieusement inoperante, ce qui est le pire
 * des bugs de cache : l'ecran affiche un etat perime sans aucune erreur.
 */
export const INVESTIGATION_KEYS = {
  all: ['investigation'] as const,
  lists: () => ['investigation', 'cases'] as const,
  queue: (limit: number) => ['investigation', 'cases', 'queue', limit] as const,
  mine: () => ['investigation', 'cases', 'mine'] as const,
  byClient: (clientId: number) => ['investigation', 'cases', 'client', clientId] as const,
  details: () => ['investigation', 'case'] as const,
  detail: (caseId: number) => ['investigation', 'case', caseId] as const,
  byReference: (reference: string) => ['investigation', 'case', 'reference', reference] as const,
  copilotMessages: (caseId: number) =>
    ['investigation', 'case', caseId, 'copilot', 'messages'] as const,
  copilotStatus: (caseId: number) =>
    ['investigation', 'case', caseId, 'copilot', 'status'] as const,
}

/**
 * Une file d'alertes bouge vite (le moteur de risque ouvre des dossiers en
 * continu) : 20 s de fraicheur, et un refetch au retour sur l'onglet.
 */
export const CASE_LIST_STALE_TIME = 20_000

/** Reference stable : `?? []` fabriquerait un tableau neuf a chaque rendu. */
export const NO_CASES: InvestigationCaseSummaryDto[] = []

export function useCaseQueue(limit = 50, options?: { enabled?: boolean }) {
  return useQuery<InvestigationCaseSummaryDto[]>({
    queryKey: INVESTIGATION_KEYS.queue(limit),
    queryFn: () => fetchCaseQueue(limit),
    staleTime: CASE_LIST_STALE_TIME,
    refetchOnWindowFocus: true,
    enabled: options?.enabled ?? true,
  })
}

export function useMyCases(options?: { enabled?: boolean }) {
  return useQuery<InvestigationCaseSummaryDto[]>({
    queryKey: INVESTIGATION_KEYS.mine(),
    queryFn: fetchMyCases,
    staleTime: CASE_LIST_STALE_TIME,
    refetchOnWindowFocus: true,
    enabled: options?.enabled ?? true,
  })
}

/**
 * Historique d'investigation d'un client (dossiers vivants ET clotures).
 * Sert la fiche client et le bandeau « ce client a deja eu 3 dossiers ».
 */
export function useClientCases(clientId: number | null) {
  return useQuery<InvestigationCaseSummaryDto[]>({
    queryKey: INVESTIGATION_KEYS.byClient(clientId ?? 0),
    queryFn: () => fetchClientCases(clientId as number),
    enabled: clientId !== null && clientId > 0,
    staleTime: CASE_LIST_STALE_TIME,
  })
}