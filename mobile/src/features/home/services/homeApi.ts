import { api } from "../../../common/services/api";

export interface Client {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface Account {
  id: number;
  accountNumber: string;
  balance: number;
  status: string;
}

export async function getCurrentClient(): Promise<Client> {
  const response = await api.get("/v1/clients/me");
  return response.data;
}

export async function getClientAccounts(clientId: number): Promise<{ content: Account[] }> {
  const response = await api.get(`/v1/accounts/client/${clientId}`, {
    params: { page: 0, size: 10 },
  });
  return response.data;
}