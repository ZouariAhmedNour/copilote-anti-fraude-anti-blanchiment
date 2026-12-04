import { api } from '../../../common/services/api';
import {
  TransactionResponse,
  TransactionHistoryItem,
} from '../../transaction/types/transaction.types';

interface TransactionsPage {
  content: TransactionResponse[];
}

export async function getTransactionHistory(
  accountId: number,
): Promise<TransactionHistoryItem[]> {

  const [sentRes, receivedRes] = await Promise.all([
    api.get<TransactionsPage>(`/v1/transactions/account/${accountId}`, {
      params: { page: 0, size: 50 },
    }),
    api.get<TransactionsPage>(`/v1/transactions/account/${accountId}/received`, {
      params: { page: 0, size: 50 },
    }),
  ]);

  const sent: TransactionHistoryItem[] = sentRes.data.content.map(tx => ({
    ...tx,
    direction: 'OUT',
  }));

  const received: TransactionHistoryItem[] = receivedRes.data.content.map(tx => ({
    ...tx,
    direction: 'IN',
  }));

  return [...sent, ...received].sort(
    (a, b) =>
      new Date(b.transactionDate).getTime() -
      new Date(a.transactionDate).getTime(),
  );
}