import {
  useQuery,
} from '@tanstack/react-query';

import {
  transactionService,
} from '../api/transactionApi';

export function useTransactionAccounts() {

  const query =
    useQuery({
      queryKey: [
        'transaction',
        'my-accounts',
      ],

      queryFn:
        transactionService.getMyAccounts,

      staleTime: 30 * 1000,
    });

  return {

    accounts:
      query.data ?? [],

    loading:
      query.isLoading,

    error:
      query.error,

    refetch:
      query.refetch,
  };
}