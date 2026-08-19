import {
  useMutation,
} from '@tanstack/react-query';

import {
  TransactionRequest,
  TransactionResponse,
} from '../types/transaction.types';

import {
  transactionService,
} from '../api/transactionApi';

export function useCreateTransaction() {

  return useMutation<
    TransactionResponse,
    Error,
    TransactionRequest
  >({

    mutationFn:
      transactionService.createTransaction,

  });
}