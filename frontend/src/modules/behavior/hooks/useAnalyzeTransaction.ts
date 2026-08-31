// src/modules/behavior/hooks/useAnalyzeTransaction.ts
import { useQuery } from '@tanstack/react-query'
import { analyzeTransaction } from '../api/behaviorApi'
import type { BehaviorAnalysisResponseDto } from '../types'
import { BEHAVIOR_KEYS } from './useBehaviorProfile'

/** Une analyse depend de la baseline, qui bouge a chaque recalcul : 30 s de fraicheur. */
export const BEHAVIOR_ANALYSIS_STALE_TIME = 30_000

/**
 * Analyse d'ecart d'une transaction.
 *
 * C'est desormais une QUERY et non une mutation : l'endpoint est passe de
 * `POST /analyze/{id}` a `GET /analysis/transactions/{id}`. Une mutation sur un
 * GET fonctionnerait par accident, mais on perdrait tout ce qui fait l'interet
 * d'une lecture — cache, deduplication, `refetch()` — et on garderait une API
 * (`mutate`, `reset`, `isPending`) qui ne decrit plus ce qui se passe.
 *
 * Le declenchement reste EXPLICITE : `transactionId` vaut null jusqu'a ce que
 * l'analyste valide un identifiant, et `enabled` bloque la requete d'ici la.
 *
 * `retry: false` est volontaire : un identifiant inexistant est une erreur
 * definitive, la reessayer trois fois ne fait que retarder le message.
 */
export function useAnalyzeTransaction(transactionId: number | null) {
  return useQuery<BehaviorAnalysisResponseDto>({
    queryKey: BEHAVIOR_KEYS.analysis(transactionId ?? 0),
    queryFn: () => analyzeTransaction(transactionId as number),
    enabled: transactionId !== null && transactionId > 0,
    retry: false,
    staleTime: BEHAVIOR_ANALYSIS_STALE_TIME,
    // Sans cela, revenir sur l'onglet relancerait l'analyse a l'improviste.
    refetchOnWindowFocus: false,
  })
}

export default useAnalyzeTransaction
