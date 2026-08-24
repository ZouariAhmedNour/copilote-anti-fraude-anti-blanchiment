import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  TransactionRequest,
  TransactionResponse,
} from '../types/transaction.types';

import { transactionService } from '../api/transactionApi';

export function useCreateTransaction() {

  const queryClient = useQueryClient();

  return useMutation<TransactionResponse, Error, TransactionRequest>({

    // Fonction fléchée : évite toute perte de contexte sur l'objet service
    mutationFn: (request) => transactionService.createTransaction(request),

    onSuccess: () => {
      // Le solde et l'historique sont devenus périmés
      queryClient.invalidateQueries({ queryKey: ['transaction', 'my-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions', 'history'] });
    },
  });
}