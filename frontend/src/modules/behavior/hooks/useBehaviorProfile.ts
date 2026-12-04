// src/modules/behavior/hooks/useBehaviorProfile.ts
import { useQuery } from '@tanstack/react-query'
import { fetchBehaviorProfile } from '../api/behaviorApi'
import type { BehaviorProfileResponseDto } from '../types'

/**
 * Fabrique de cles de cache du module.
 *
 * Why: meme convention que `CLIENT_KEYS` du module clients. Surtout, la liste
 * (`useBehaviorProfiles`) et le detail (`useBehaviorProfile`) DOIVENT produire
 * exactement la meme cle pour un client donne, sinon le clic sur une ligne
 * relance un appel reseau alors que la donnee est deja en cache. Passer par
 * cette fabrique au lieu d'ecrire les tableaux a la main garantit l'egalite.
 */
export const BEHAVIOR_KEYS = {
  all: ['behavior'] as const,
  profile: (clientId: number) => ['behavior', 'profile', clientId] as const,
  analysis: (transactionId: number) => ['behavior', 'analysis', transactionId] as const,
}

/** Un profil comportemental bouge lentement : 1 min de fraicheur suffit. */
export const BEHAVIOR_PROFILE_STALE_TIME = 60_000

export function useBehaviorProfile(clientId: number | null) {
  return useQuery<BehaviorProfileResponseDto>({
    queryKey: BEHAVIOR_KEYS.profile(clientId ?? 0),
    queryFn: () => fetchBehaviorProfile(clientId as number),
    enabled: clientId !== null && clientId > 0,
    // Un 404 signifie « profil pas encore calcule », pas une panne : reessayer
    // trois fois ne ferait que retarder l'affichage de l'etat vide.
    retry: false,
    staleTime: BEHAVIOR_PROFILE_STALE_TIME,
  })
}

export default useBehaviorProfile