export type AccountCurrency =
  | 'TND'
  | 'EUR'
  | 'USD'
  | 'GBP';

export type AccountStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'BLOCKED'
  | 'CLOSED';

export type AccountType =
  | 'COURANT'
  | 'EPARGNE';

export type ClientStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'BLOCKED'
  | 'SUSPENDED'; // ⚠️ à vérifier selon ton enum ClientStatus.java réel

export type TransactionType =
  | 'STANDARD'
  | 'URGENT'
  | 'INTERNATIONAL';

export type TransactionStatus =
  | 'PENDING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'FLAGGED';

export interface Client {
  id: number;
  lastName: string;
  firstName: string;
  dateOfBirth: string;
  nationality: string;
  identityNumber: string;
  address: string;
  phoneNumber: string;
  email: string;
  creationDate: string;
  status: ClientStatus;
  riskScore: number;
}

export interface Account {
  id: number;
  accountNumber: string;
  type: AccountType;
  balance: number;
  currency: AccountCurrency;
  creationDate: string;
  status: AccountStatus;
  clientId: number;
}

export interface AccountsPage {
  content: Account[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface TransactionRequest {
  sourceAccountId: number;

  beneficiaryRib: string;

  beneficiaryCountry: string;

  beneficiaryFullName?: string;

  beneficiaryBankName?: string;

  swiftCode?: string;

  amount: number;

  currency: AccountCurrency;

  motif: string;

  type: TransactionType;
}

export interface TransactionResponse {
  id: number;

  reference: string;

  sourceAccountId: number;

  sourceAccountNumber: string;

  beneficiaryId: number;

  beneficiaryRib: string;

  beneficiaryFullName: string;

  beneficiaryCountry: string;

  swiftCode?: string;

  amount: number;

  currency: AccountCurrency;

  motif: string;

  type: TransactionType;

  status: TransactionStatus;

  newBeneficiary: boolean;

  newCountry: boolean;

  transactionDate: string;

  creationDate: string;
}

export interface TransactionFormData {
  sourceAccountId: number | null;

  beneficiaryRib: string;

  beneficiaryCountry: string;

  beneficiaryFullName: string;

  beneficiaryBankName: string;

  swiftCode: string;

  amount: string;

  currency: AccountCurrency | null;

  motif: string;

  type: TransactionType;
}

export interface TransactionFormErrors {
  sourceAccountId?: string;

  beneficiaryRib?: string;

  beneficiaryCountry?: string;

  beneficiaryFullName?: string;

  beneficiaryBankName?: string;

  swiftCode?: string;

  amount?: string;

  currency?: string;

  motif?: string;

  type?: string;

  general?: string;
}

export type TransactionDirection = 'IN' | 'OUT';

export interface TransactionHistoryItem extends TransactionResponse {
  direction: TransactionDirection;
}