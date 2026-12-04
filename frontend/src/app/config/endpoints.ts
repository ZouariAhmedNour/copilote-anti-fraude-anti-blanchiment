/**
 * endpoints.ts — Strongly-typed central registry of backend REST API endpoints.
 */
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  CLIENTS: {
    BASE: '/v1/clients',
    BY_ID: (id: number | string) => `/v1/clients/${id}`,
    SEARCH: '/v1/clients/search',
    ME: '/v1/clients/me',
    OCR_CIN: '/v1/clients/ocr-cin',
  },
  USERS: {
    BASE: '/users',
    BY_ID: (id: string) => `/users/${id}`,
  },
  ACCOUNTS: {
    BASE: '/v1/accounts',
    BY_ID: (id: number | string) => `/v1/accounts/${id}`,
    BY_NUMBER: (accountNumber: string) => `/v1/accounts/number/${accountNumber}`,
    BY_CLIENT: (clientId: number | string) => `/v1/accounts/client/${clientId}`,
    GENERATE: (clientId: number | string) => `/v1/accounts/generate/${clientId}`,
    STATUS: (id: number | string) => `/v1/accounts/${id}/status`,
  },
  TRANSACTIONS: {
    BASE: '/v1/transactions',
  },
  ALERTS: {
    BASE: '/v1/alerts',
  },
} as const
