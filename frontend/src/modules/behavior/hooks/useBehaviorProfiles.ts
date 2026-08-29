import { useQueries } from "@tanstack/react-query";
import { fetchBehaviorProfile } from "../api/behaviorApi";
import type { BehaviorProfileResponseDto } from "../types";

export interface BehaviorProfileEntry {
  clientId: number;
  /** null = le backend a repondu 404 : le profil n'a jamais ete construit. */
  profile: BehaviorProfileResponseDto | null;
  isLoading: boolean;
  isMissing: boolean;
}

/**
 * Charge en parallele le profil comportemental de chaque client affiche.
 *
 * Meme queryKey que useBehaviorProfile(["behavior-profile", clientId]) : le cache
 * est donc partage avec l'ecran de detail, et un recalcul qui invalide cette cle
 * rafraichit aussi la ligne du tableau.
 *
 * NOTE : c'est un N+1 assume (une requete par ligne, donc 10 pour une page de 10).
 * Le jour ou le backend exposera GET /v1/behavior/profiles?clientIds=1,2,3 il
 * suffira de remplacer ce hook par un seul useQuery.
 */
export function useBehaviorProfiles(clientIds: number[]) {
  const results = useQueries({
    queries: clientIds.map((clientId) => ({
      queryKey: ["behavior-profile", clientId],
      queryFn: () => fetchBehaviorProfile(clientId),
      retry: false, // 404 = pas de profil, inutile de reessayer
      staleTime: 60_000,
    })),
  });

  const byClientId = new Map<number, BehaviorProfileEntry>();

  clientIds.forEach((clientId, index) => {
    const result = results[index];
    byClientId.set(clientId, {
      clientId,
      profile: result?.data ?? null,
      isLoading: result?.isLoading ?? false,
      isMissing: (result?.isError ?? false) && !result?.data,
    });
  });

  return {
    byClientId,
    isLoading: results.some((result) => result.isLoading),
    withProfileCount: results.filter((result) => Boolean(result.data)).length,
  };
}