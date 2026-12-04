// src/modules/behavior/hooks/useBehaviorProfiles.ts
import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { fetchBehaviorProfile } from '../api/behaviorApi'
import type { BehaviorProfileResponseDto } from '../types'
import { BEHAVIOR_KEYS, BEHAVIOR_PROFILE_STALE_TIME } from './useBehaviorProfile'

export interface BehaviorProfileEntry {
  clientId: number
  profile: BehaviorProfileResponseDto | null
  isLoading: boolean
  /** true = le backend a repondu 404 : le client n'a pas encore de profil. */
  isMissing: boolean
}

/**
 * Recupere en parallele le profil de chaque client de la page courante.
 *
 * N+1 ASSUME : le backend n'expose aucun endpoint agrege, chaque lecture est
 * par client. Pour une page de 10 clients cela fait 10 requetes. Le jour ou
 * `GET /v1/behavior/profiles?clientIds=1,2,3` existera, on remplace ce hook
 * par un seul useQuery sans toucher aux composants.
 *
 * Les cles et le staleTime sont ceux de `useBehaviorProfile`, donc ouvrir la
 * fiche d'un client de la liste est instantane : la donnee est deja en cache.
 */
export function useBehaviorProfiles(clientIds: number[]) {
  const results = useQueries({
    queries: clientIds.map((clientId) => ({
      queryKey: BEHAVIOR_KEYS.profile(clientId),
      queryFn: () => fetchBehaviorProfile(clientId),
      retry: false,
      staleTime: BEHAVIOR_PROFILE_STALE_TIME,
    })),
  })

  /**
   * `useQueries` renvoie un NOUVEAU tableau a chaque rendu : le mettre en
   * dependance d'un useMemo ne memoise rien. On construit donc une signature
   * scalaire (id + statut de requete) qui, elle, ne change que si l'etat reel
   * a change. C'est ce qui evite de reconstruire la Map — et donc de refaire
   * le tri de la liste — a chaque frappe au clavier dans la recherche.
   */
  const signature = clientIds
    .map((clientId, index) => `${clientId}:${results[index]?.status ?? 'idle'}`)
    .join('|')

  const byClientId = useMemo(() => {
    const map = new Map<number, BehaviorProfileEntry>()
    clientIds.forEach((clientId, index) => {
      const result = results[index]
      map.set(clientId, {
        clientId,
        profile: result?.data ?? null,
        isLoading: Boolean(result?.isLoading),
        isMissing: Boolean(result?.isError) && !result?.data,
      })
    })
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  const isLoading = results.some((r) => r.isLoading)

  return { byClientId, isLoading, results }
}

export default useBehaviorProfiles