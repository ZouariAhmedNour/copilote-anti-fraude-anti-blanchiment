import { useMutation } from "@tanstack/react-query";
import { analyzeTransaction } from "../api/behaviorApi";

export function useAnalyzeTransaction() {
  return useMutation({
    mutationFn: (transactionId: number) => analyzeTransaction(transactionId),
  });
}