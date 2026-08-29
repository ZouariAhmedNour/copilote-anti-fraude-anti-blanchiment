import { useQuery } from "@tanstack/react-query";
import { fetchBehaviorProfile } from "../api/behaviorApi";

export function useBehaviorProfile(clientId: number | null) {
  return useQuery({
    queryKey: ["behavior-profile", clientId],
    queryFn: () => fetchBehaviorProfile(clientId as number),
    enabled: clientId !== null,
    retry: false, // 404 = pas de profil, inutile de réessayer
  });
}