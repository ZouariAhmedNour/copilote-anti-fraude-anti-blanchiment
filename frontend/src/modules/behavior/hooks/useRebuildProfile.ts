// src/modules/behavior/hooks/useRebuildProfile.ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { rebuildAllBehaviorProfiles, rebuildBehaviorProfile } from '../api/behaviorApi'
import type { BehaviorProfileResponseDto, ProfileRebuildRequestDto } from '../types'
import { BEHAVIOR_KEYS } from './useBehaviorProfile'
import { CLIENT_KEYS } from '@/modules/clients/hooks/useClients'

/**
 * Le recalcul d'un profil re-evalue aussi les transactions recentes cote
 * backend : le score de risque du client (module clients) change, et des
 * alertes peuvent apparaitre. On invalide donc aussi ces caches.
 */
function invalidateRiskSideEffects(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: CLIENT_KEYS.all })
}

/**
 * FICHIER UNIQUE pour les trois mutations de recalcul.
 *
 * Why: il existait deux versions concurrentes de ce fichier dans le projet, et
 * l'ecran importait `useRebuildClientProfile` depuis un chemin inexistant
 * (`../hooks/useRebuildClientProfile`). Tout est consolide ici. Supprime tout
 * autre fichier `useRebuildAllProfiles.ts` / `useRebuildClientProfile.ts` qui
 * traine encore dans `hooks/`.
 */

export interface RebuildClientVariables {
  clientId: number
  body?: ProfileRebuildRequestDto
}

/**
 * Recalcul d'UN profil, quand on connait deja le client (ecran de detail).
 * On seede le cache avec la reponse : le profil frais s'affiche sans refetch.
 */
export function useRebuildProfile(clientId: number | null) {
  const queryClient = useQueryClient()

  return useMutation<BehaviorProfileResponseDto, unknown, ProfileRebuildRequestDto | undefined>({
    mutationFn: (body) => rebuildBehaviorProfile(clientId as number, body),
    onSuccess: (profile) => {
      if (clientId === null) return
      queryClient.setQueryData(BEHAVIOR_KEYS.profile(clientId), profile)
      invalidateRiskSideEffects(queryClient)
    },
  })
}

/**
 * Recalcul d'un profil depuis une LISTE : le client varie d'un appel a l'autre,
 * il fait donc partie des variables. `mutation.variables.clientId` permet a la
 * table de savoir quelle ligne est en cours de traitement.
 */
export function useRebuildClientProfile() {
  const queryClient = useQueryClient()

  return useMutation<BehaviorProfileResponseDto, unknown, RebuildClientVariables>({
    mutationFn: ({ clientId, body }) => rebuildBehaviorProfile(clientId, body),
    onSuccess: (profile, { clientId }) => {
      queryClient.setQueryData(BEHAVIOR_KEYS.profile(clientId), profile)
      invalidateRiskSideEffects(queryClient)
    },
  })
}

/**
 * Recalcul de TOUS les profils — reserve a ADMIN cote backend
 * (`@PreAuthorize("hasRole('ADMIN')")`), renvoie le nombre de profils traites.
 *
 * Ici on invalide toute la famille `['behavior', ...]` : n'importe quel profil
 * a pu changer, on ne peut pas seeder le cache client par client.
 */
export function useRebuildAllProfiles() {
  const queryClient = useQueryClient()

  return useMutation<number, unknown, ProfileRebuildRequestDto | undefined>({
    mutationFn: (body) => rebuildAllBehaviorProfiles(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BEHAVIOR_KEYS.all })
      invalidateRiskSideEffects(queryClient)
    },
  })
}