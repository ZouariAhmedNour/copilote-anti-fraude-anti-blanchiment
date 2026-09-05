// src/modules/investigations/hooks/useInvestigationCase.ts
import { useQuery } from '@tanstack/react-query'
import { fetchCase, fetchCaseByReference } from '../api/investigationApi'
import type { InvestigationCaseResponseDto } from '../types'
import { INVESTIGATION_KEYS } from './useInvestigationCases'

/**
 * Le detail est plus volatil que la liste : un collegue peut poser un verdict
 * pendant qu'on lit le dossier. 15 s, et refetch au retour sur l'onglet.
 */
export const CASE_DETAIL_STALE_TIME = 15_000

export function useInvestigationCase(caseId: number | null) {
  return useQuery<InvestigationCaseResponseDto>({
    queryKey: INVESTIGATION_KEYS.detail(caseId ?? 0),
    queryFn: () => fetchCase(caseId as number),
    enabled: caseId !== null && caseId > 0,
    staleTime: CASE_DETAIL_STALE_TIME,
    refetchOnWindowFocus: true,
    /**
     * Un dossier introuvable remonte en vrai 404 : `ResourceNotFoundException`
     * a bien son handler dedie dans `GlobalExceptionHandler`. Contrairement au
     * module behavior — ou le profil manquant remontait en 500 faute de
     * handler — on peut donc distinguer « id invalide » de « panne serveur ».
     * On ne reessaie pas un 404, mais on reessaie une fois le reste.
     */
    retry: (failureCount, error) => {
      const status = (error as { response?: { status?: number } } | null)?.response?.status
      if (status === 404 || status === 403) return false
      return failureCount < 1
    },
  })
}

/**
 * Acces par reference (« INV-2026-000042 »), pour la recherche.
 *
 * `enabled` sur la longueur : sans lui, chaque frappe dans le champ declenche un
 * appel qui echoue en 404, ce qui pollue la console et le cache d'erreurs.
 */
export function useCaseByReference(reference: string | null, minLength = 8) {
  const trimmed = reference?.trim() ?? ''
  return useQuery<InvestigationCaseResponseDto>({
    queryKey: INVESTIGATION_KEYS.byReference(trimmed),
    queryFn: () => fetchCaseByReference(trimmed),
    enabled: trimmed.length >= minLength,
    staleTime: CASE_DETAIL_STALE_TIME,
    retry: false,
  })
}

export default useInvestigationCase