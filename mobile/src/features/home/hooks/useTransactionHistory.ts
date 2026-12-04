import { useQuery } from '@tanstack/react-query';
import { getTransactionHistory } from '../api/transactionHistoryApi';

export function useTransactionHistory(accountId?: number) {

  const query = useQuery({
    queryKey: ['transactions', 'history', accountId],
    queryFn: () => getTransactionHistory(accountId as number),
    enabled: accountId !== undefined,
    staleTime: 30 * 1000,
  });

  return {
    transactions: query.data ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}