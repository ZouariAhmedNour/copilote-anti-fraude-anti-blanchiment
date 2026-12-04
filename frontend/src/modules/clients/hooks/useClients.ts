import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { clientsApi, type ClientRequestDto } from '../api/clients.api'

export const CLIENT_KEYS = {
  all: ['clients'] as const,
  list: (page: number, size: number) => [...CLIENT_KEYS.all, 'list', page, size] as const,
  search: (lastName: string, page: number, size: number) => [...CLIENT_KEYS.all, 'search', lastName, page, size] as const,
  details: () => [...CLIENT_KEYS.all, 'detail'] as const,
  detail: (id: number) => [...CLIENT_KEYS.details(), id] as const,
  me: () => [...CLIENT_KEYS.all, 'me'] as const,
}

interface UseClientsOptions {
  refetchInterval?: number | false | ((query: any) => number | false | undefined)
  enabled?: boolean
}

export function useClients(page = 0, size = 10, options?: UseClientsOptions) {
  return useQuery({
    queryKey: CLIENT_KEYS.list(page, size),
    queryFn: () => clientsApi.getAllClients(page, size),
    ...options,
  })
}

export function useSearchClients(lastName: string, page = 0, size = 10) {
  return useQuery({
    queryKey: CLIENT_KEYS.search(lastName, page, size),
    queryFn: () => clientsApi.searchClients(lastName, page, size),
    enabled: !!lastName,
  })
}

export function useClient(id: number) {
  return useQuery({
    queryKey: CLIENT_KEYS.detail(id),
    queryFn: () => clientsApi.getClientById(id),
    enabled: !!id,
  })
}

export function useClientMe() {
  return useQuery({
    queryKey: CLIENT_KEYS.me(),
    queryFn: () => clientsApi.getMe(),
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ClientRequestDto) => clientsApi.createClient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLIENT_KEYS.all })
    },
  })
}

export function useUpdateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ClientRequestDto }) =>
      clientsApi.updateClient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLIENT_KEYS.all })
    },
  })
}

export function useDeleteClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => clientsApi.deleteClient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLIENT_KEYS.all })
    },
  })
}
