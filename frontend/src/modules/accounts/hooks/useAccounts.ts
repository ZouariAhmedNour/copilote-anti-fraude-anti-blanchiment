import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { accountsApi, type AccountRequestDto, type AccountStatus } from '../api/accounts.api'

export const ACCOUNT_KEYS = {
  all: ['accounts'] as const,
  list: (page: number, size: number) => [...ACCOUNT_KEYS.all, 'list', page, size] as const,
  byClient: (clientId: number, page: number, size: number) => [...ACCOUNT_KEYS.all, 'client', clientId, page, size] as const,
  details: () => [...ACCOUNT_KEYS.all, 'detail'] as const,
  detail: (id: number) => [...ACCOUNT_KEYS.details(), id] as const,
}

interface UseAccountsOptions {
  refetchInterval?: number | false | ((query: any) => number | false | undefined)
  enabled?: boolean
}

export function useAccounts(page = 0, size = 10, options?: UseAccountsOptions) {
  return useQuery({
    queryKey: ACCOUNT_KEYS.list(page, size),
    queryFn: () => accountsApi.getAllAccounts(page, size),
    ...options,
  })
}

export function useAccount(id: number) {
  return useQuery({
    queryKey: ACCOUNT_KEYS.detail(id),
    queryFn: () => accountsApi.getAccountById(id),
    enabled: !!id,
  })
}

export function useAccountsByClient(clientId: number, page = 0, size = 10) {
  return useQuery({
    queryKey: ACCOUNT_KEYS.byClient(clientId, page, size),
    queryFn: () => accountsApi.getAccountsByClientId(clientId, page, size),
    enabled: !!clientId,
  })
}

export function useGenerateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (clientId: number) => accountsApi.generateAccount(clientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ACCOUNT_KEYS.all })
    },
  })
}

export function useCreateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: AccountRequestDto) => accountsApi.createAccount(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ACCOUNT_KEYS.all })
    },
  })
}

export function useUpdateAccountStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: AccountStatus }) =>
      accountsApi.updateAccountStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ACCOUNT_KEYS.all })
    },
  })
}

export function useDeleteAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => accountsApi.deleteAccount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ACCOUNT_KEYS.all })
    },
  })
}
