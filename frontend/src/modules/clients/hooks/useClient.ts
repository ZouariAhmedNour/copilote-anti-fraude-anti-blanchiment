import { useQuery } from "@tanstack/react-query";
import { fetchClientById } from "../api/clients.api";

export function useClient(clientId: number | null) {
  return useQuery({
    queryKey: ["client", clientId],
    queryFn: () => fetchClientById(clientId as number),
    enabled: clientId !== null,
  });
}