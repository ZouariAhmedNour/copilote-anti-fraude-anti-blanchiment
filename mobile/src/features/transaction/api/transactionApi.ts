import { api } from '../../../common/services/api';

import {
  Account,
  AccountsPage,
  Client,
  TransactionRequest,
  TransactionResponse,
} from '../types/transaction.types';

export const transactionService = {

  async getCurrentClient(): Promise<Client> {
    console.log('➡️ [Transaction] GET /v1/clients/me');

    const response = await api.get<Client>('/v1/clients/me');

    console.log('CLIENT TRANSACTION :', response.data);

    return response.data;
  },

  async getMyAccounts(): Promise<Account[]> {

    const client = await transactionService.getCurrentClient(); // ✅ plus de "this"

    console.log(`➡️ [Transaction] GET /v1/accounts/client/${client.id}`);

    const response = await api.get<AccountsPage>(
      `/v1/accounts/client/${client.id}`,
      { params: { page: 0, size: 50 } },
    );

    console.log('COMPTES TRANSACTION :', response.data);

    return response.data.content ?? [];
  },

  async createTransaction(request: TransactionRequest): Promise<TransactionResponse> {
    console.log('➡️ [Transaction] POST /v1/transactions');
    console.log('PAYLOAD TRANSACTION :', request);

    const response = await api.post<TransactionResponse>('/v1/transactions', request);

    console.log('TRANSACTION CRÉÉE :', response.data);

    return response.data;
  },
};