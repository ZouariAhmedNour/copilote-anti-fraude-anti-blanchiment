import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rebuildBehaviorProfile, rebuildAllBehaviorProfiles } from "../api/behaviorApi";
import type { ProfileRebuildRequestDto } from "../types";

export function useRebuildProfile(clientId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body?: ProfileRebuildRequestDto) => rebuildBehaviorProfile(clientId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["behavior-profile", clientId] });
    },
  });
}

export function useRebuildAllProfiles() {
  return useMutation({
    mutationFn: (body?: ProfileRebuildRequestDto) => rebuildAllBehaviorProfiles(body),
  });
}