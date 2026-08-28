import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rebuildBehaviorProfile, rebuildAllBehaviorProfiles } from "../api/behaviorApi";
import type { ProfileRebuildRequestDto } from "../types";

/** Recalcul du profil d'un client connu a la construction du hook (ecran de detail). */
export function useRebuildProfile(clientId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body?: ProfileRebuildRequestDto) => rebuildBehaviorProfile(clientId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["behavior-profile", clientId] });
    },
  });
}

export interface RebuildClientVariables {
  clientId: number;
  windowDays?: number;
}

/**
 * Variante pour les listes : le client cible est passe a mutate(), ce qui permet
 * de reutiliser une seule mutation pour toutes les lignes du tableau.
 */
export function useRebuildClientProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clientId, windowDays }: RebuildClientVariables) =>
      rebuildBehaviorProfile(clientId, windowDays ? { windowDays } : undefined),
    onSuccess: (_profile, variables) => {
      queryClient.invalidateQueries({ queryKey: ["behavior-profile", variables.clientId] });
    },
  });
}

export function useRebuildAllProfiles() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body?: ProfileRebuildRequestDto) => rebuildAllBehaviorProfiles(body),
    onSuccess: () => {
      // Tous les profils ont bouge : on invalide la famille entiere.
      queryClient.invalidateQueries({ queryKey: ["behavior-profile"] });
    },
  });
}