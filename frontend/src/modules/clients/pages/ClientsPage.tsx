/**
 * ClientsPage — Container page orchestrating Client module state, React Query hooks, and UI components.
 *
 * ARCHITECTURE (Best Practices):
 * - UI is split into dedicated, reusable presentational components.
 * - Form validation is handled via React Hook Form + Zod.
 * - Toast notifications are dispatched through NotificationContext (Provider).
 * - Server state is managed via React Query hooks with automatic cache invalidation.
 */
import { useState, useMemo, useEffect } from 'react'
import axios from 'axios'
import { PageHeader, Button } from '@/components/ui'
import { pageWrap } from '@/styles/layouts'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useNotification } from '@/context/NotificationContext'
import {
  useClients,
  useSearchClients,
  useCreateClient,
  useUpdateClient,
  useDeleteClient,
} from '../hooks/useClients'
import type { ClientResponseDto, ClientRequestDto } from '../api/clients.api'
import {
  ClientStats,
  ClientTable,
  ClientFormModal,
  ClientDetailModal,
  ClientDeleteModal,
} from '../components'

const PAGE_SIZE = 10

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === 'string') return data
    if (data?.message) return data.message
    if (data?.error) return data.error
    return `Erreur serveur (${err.response?.status ?? 'réseau'})`
  }
  if (err instanceof Error) return err.message
  return 'Une erreur inattendue est survenue.'
}

export default function ClientsPage() {
  const { user } = useAuth()
  const { success, error } = useNotification()

  // RBAC: Check if user has AGENT, ADMIN, or SUPER_ADMIN role in Keycloak token
  const canManage = useMemo(() => {
    if (!user?.roles) return false
    return user.roles.some((r) => ['AGENT', 'ADMIN', 'SUPER_ADMIN'].includes(r))
  }, [user])

  // Pagination & Filtering state
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // Modals state
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean
    mode: 'create' | 'edit'
    client?: ClientResponseDto | null
  }>({ isOpen: false, mode: 'create' })

  const [detailClient, setDetailClient] = useState<ClientResponseDto | null>(null)
  const [clientToDelete, setClientToDelete] = useState<ClientResponseDto | null>(null)
  const [apiFormError, setApiFormError] = useState<string | null>(null)

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  // Queries
  const isSearching = debouncedSearch.length > 0
  const listQuery = useClients(page, PAGE_SIZE, { enabled: !isSearching })
  const searchQuery = useSearchClients(debouncedSearch, page, PAGE_SIZE)
  const activeQuery = isSearching ? searchQuery : listQuery

  const rawClients: ClientResponseDto[] = activeQuery.data?.content ?? []
  const totalPages = activeQuery.data?.totalPages ?? 0
  const totalElements = activeQuery.data?.totalElements ?? 0

  // Filter by status locally on current page
  const displayedClients = useMemo(() => {
    if (statusFilter === 'ALL') return rawClients
    return rawClients.filter((c) => c.status === statusFilter)
  }, [rawClients, statusFilter])

  // Mutations
  const createMutation = useCreateClient()
  const updateMutation = useUpdateClient()
  const deleteMutation = useDeleteClient()

  // KPI Calculations
  const activeCount = rawClients.filter((c) => c.status === 'ACTIVE').length
  const pendingCount = rawClients.filter((c) => c.status === 'PENDING').length
  const highRiskCount = rawClients.filter((c) => (c.riskScore ?? 0) >= 70).length

  // Handlers
  const handleOpenCreate = () => {
    setApiFormError(null)
    setFormModalState({ isOpen: true, mode: 'create' })
  }

  const handleOpenEdit = (client: ClientResponseDto) => {
    setDetailClient(null)
    setApiFormError(null)
    setFormModalState({ isOpen: true, mode: 'edit', client })
  }

  const handleFormSubmit = async (data: ClientRequestDto) => {
    setApiFormError(null)
    try {
      if (formModalState.mode === 'create') {
        await createMutation.mutateAsync(data)
        success('Client créé avec succès', `${data.firstName} ${data.lastName} a été enregistré dans le système.`)
      } else if (formModalState.client) {
        await updateMutation.mutateAsync({ id: formModalState.client.id, data })
        success('Client mis à jour', `Le dossier de ${data.firstName} ${data.lastName} a été actualisé.`)
      }
      setFormModalState({ isOpen: false, mode: 'create' })
    } catch (err) {
      setApiFormError(extractErrorMessage(err))
    }
  }

  const handleConfirmDelete = async () => {
    if (!clientToDelete) return
    try {
      await deleteMutation.mutateAsync(clientToDelete.id)
      success('Client supprimé', `${clientToDelete.firstName} ${clientToDelete.lastName} a été supprimé.`)
      setClientToDelete(null)
      setDetailClient(null)
    } catch (err) {
      error('Échec de suppression', extractErrorMessage(err))
    }
  }

  return (
    <div className={pageWrap}>
      {/* Header */}
      <PageHeader
        title="Gestion des Clients"
        subtitle="Répertoire des clients, vérification d'identité tunisienne et scoring AML."
        actions={
          canManage ? (
            <Button
              variant="primary"
              onClick={handleOpenCreate}
            >
              + Nouveau Client
            </Button>
          ) : undefined
        }
      />

      {/* KPI Stats */}
      <ClientStats
        totalClients={totalElements}
        activeClients={activeCount}
        pendingClients={pendingCount}
        highRiskClients={highRiskCount}
      />

      {/* Main Data Table */}
      <ClientTable
        clients={displayedClients}
        isLoading={activeQuery.isLoading}
        search={search}
        statusFilter={statusFilter}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        canManage={canManage}
        onSearchChange={setSearch}
        onStatusFilterChange={setStatusFilter}
        onPageChange={setPage}
        onViewDetail={setDetailClient}
        onEdit={handleOpenEdit}
        onDelete={setClientToDelete}
        onCreateClick={handleOpenCreate}
      />

      {/* Create / Edit Form Modal (React Hook Form + Zod) */}
      <ClientFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        initialData={formModalState.client}
        loading={createMutation.isPending || updateMutation.isPending}
        apiError={apiFormError}
        onClose={() => setFormModalState({ isOpen: false, mode: 'create' })}
        onSubmit={handleFormSubmit}
      />

      {/* View Detail Modal */}
      {detailClient && (
        <ClientDetailModal
          client={detailClient}
          canManage={canManage}
          onClose={() => setDetailClient(null)}
          onEdit={() => handleOpenEdit(detailClient)}
          onDelete={() => {
            setClientToDelete(detailClient)
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ClientDeleteModal
        client={clientToDelete}
        loading={deleteMutation.isPending}
        onCancel={() => setClientToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
