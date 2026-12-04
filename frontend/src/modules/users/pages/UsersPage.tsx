/**
 * UsersPage — Container page orchestrating User management state, React Query hooks, and UI components.
 *
 * ARCHITECTURE (Best Practices):
 * - Form validation with React Hook Form + Zod.
 * - Global toast feedback via NotificationContext.
 * - Clean UI separation: UserStats, UserTable, UserFormModal, UserDetailModal, UserDeleteModal.
 * - Reduced from 1,119 lines to ~160 lines of clean container logic.
 */
import { useState, useMemo } from 'react'
import axios from 'axios'
import { PageHeader, Button, ConfirmDialog } from '@/components/ui'
import { pageWrap } from '@/styles/layouts'
import { useNotification } from '@/context/NotificationContext'
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from '../hooks/useUsers'
import type {
  UserResponseDto,
  CreateUserRequestDto,
  UpdateUserRequestDto,
} from '../api/users.api'
import {
  UserStats,
  UserTable,
  UserFormModal,
  UserDetailModal,
  UserDeleteModal,
} from '../components'
import type { UserStatus } from '@/theme/tokens'

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (data?.fieldErrors) {
      return Object.entries(data.fieldErrors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(', ')
    }
    return data?.message || data?.error || `Erreur (${err.response?.status ?? 'réseau'})`
  }
  if (err instanceof Error) return err.message
  return 'Une erreur inattendue est survenue.'
}

export default function UsersPage() {
  const { data: users = [], isLoading } = useUsers({ refetchInterval: 5000 })
  const createUserMutation = useCreateUser()
  const updateUserMutation = useUpdateUser()
  const deleteUserMutation = useDeleteUser()

  const { success, error } = useNotification()

  // Filters state
  const [search, setSearch] = useState('')
  const [selectedRole, setSelectedRole] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')

  // Modals state
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean
    mode: 'create' | 'edit'
    user?: UserResponseDto | null
  }>({ isOpen: false, mode: 'create' })

  const [detailUser, setDetailUser] = useState<UserResponseDto | null>(null)
  const [userToDelete, setUserToDelete] = useState<UserResponseDto | null>(null)
  const [userToToggleStatus, setUserToToggleStatus] = useState<UserResponseDto | null>(null)
  const [apiFormError, setApiFormError] = useState<string | null>(null)

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const searchTerms = `${u.firstName} ${u.lastName} ${u.email} ${u.phone || ''} ${u.role}`.toLowerCase()
      const matchesSearch = searchTerms.includes(search.toLowerCase())
      const matchesRole = selectedRole === 'ALL' || u.role === selectedRole
      const matchesStatus = selectedStatus === 'ALL' || u.status === selectedStatus
      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, search, selectedRole, selectedStatus])

  // KPIs
  const activeCount = users.filter((u) => u.status === 'ACTIVE').length
  const adminCount = users.filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN').length
  const agentCount = users.filter((u) => u.role === 'AGENT' || u.role === 'ANALYST').length

  // Handlers
  const handleOpenCreate = () => {
    setApiFormError(null)
    setFormModalState({ isOpen: true, mode: 'create' })
  }

  const handleOpenEdit = (user: UserResponseDto) => {
    setDetailUser(null)
    setApiFormError(null)
    setFormModalState({ isOpen: true, mode: 'edit', user })
  }

  const handleFormSubmit = async (data: CreateUserRequestDto | UpdateUserRequestDto) => {
    setApiFormError(null)
    try {
      if (formModalState.mode === 'create') {
        await createUserMutation.mutateAsync(data as CreateUserRequestDto)
        success('Utilisateur créé avec succès', `${data.firstName} ${data.lastName} a été enregistré dans Keycloak.`)
      } else if (formModalState.user) {
        await updateUserMutation.mutateAsync({
          id: formModalState.user.id,
          data: data as UpdateUserRequestDto,
        })
        success('Utilisateur mis à jour', `Les modifications pour ${data.firstName} ${data.lastName} sont enregistrées.`)
      }
      setFormModalState({ isOpen: false, mode: 'create' })
    } catch (err) {
      setApiFormError(extractErrorMessage(err))
    }
  }

  const handleRequestToggleStatus = (user: UserResponseDto) => {
    setUserToToggleStatus(user)
  }

  const handleConfirmToggleStatus = async () => {
    if (!userToToggleStatus) return
    const nextStatus: UserStatus = userToToggleStatus.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    try {
      await updateUserMutation.mutateAsync({
        id: userToToggleStatus.id,
        data: {
          firstName: userToToggleStatus.firstName,
          lastName: userToToggleStatus.lastName,
          email: userToToggleStatus.email,
          phone: userToToggleStatus.phone,
          role: userToToggleStatus.role,
          status: nextStatus,
        },
      })
      success(
        nextStatus === 'ACTIVE' ? 'Compte réactivé' : 'Compte désactivé',
        `${userToToggleStatus.firstName} ${userToToggleStatus.lastName} est maintenant ${nextStatus === 'ACTIVE' ? 'actif' : 'inactif'}.`
      )
      setUserToToggleStatus(null)
    } catch (err) {
      error('Erreur de mise à jour', extractErrorMessage(err))
    }
  }

  const handleConfirmDelete = async () => {
    if (!userToDelete) return
    try {
      await deleteUserMutation.mutateAsync(userToDelete.id)
      success('Utilisateur supprimé', `${userToDelete.firstName} ${userToDelete.lastName} a été supprimé.`)
      setUserToDelete(null)
      setDetailUser(null)
    } catch (err) {
      error('Échec de la suppression', extractErrorMessage(err))
    }
  }

  return (
    <div className={pageWrap}>
      {/* Page Header */}
      <PageHeader
        title="Gestion des Utilisateurs"
        subtitle="Administration des accès, rôles opérationnels et synchronisation Keycloak."
        actions={
          <Button variant="primary" onClick={handleOpenCreate}>
            + Nouvel Utilisateur
          </Button>
        }
      />

      {/* KPI Cards */}
      <UserStats
        totalUsers={users.length}
        activeUsers={activeCount}
        adminUsers={adminCount}
        agentUsers={agentCount}
      />

      {/* Data Table */}
      <UserTable
        users={filteredUsers}
        isLoading={isLoading}
        search={search}
        selectedRole={selectedRole}
        selectedStatus={selectedStatus}
        onSearchChange={setSearch}
        onRoleChange={setSelectedRole}
        onStatusChange={setSelectedStatus}
        onViewDetail={setDetailUser}
        onEdit={handleOpenEdit}
        onDelete={setUserToDelete}
        onToggleStatus={handleRequestToggleStatus}
        onCreateClick={handleOpenCreate}
      />

      {/* Form Modal (RHF + Zod) */}
      <UserFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        initialData={formModalState.user}
        loading={createUserMutation.isPending || updateUserMutation.isPending}
        apiError={apiFormError}
        onClose={() => setFormModalState({ isOpen: false, mode: 'create' })}
        onSubmit={handleFormSubmit}
      />

      {/* Detail Modal */}
      {detailUser && (
        <UserDetailModal
          user={detailUser}
          onClose={() => setDetailUser(null)}
          onEdit={() => handleOpenEdit(detailUser)}
          onDelete={() => setUserToDelete(detailUser)}
        />
      )}

      {/* Delete Confirmation Modal */}
      <UserDeleteModal
        user={userToDelete}
        loading={deleteUserMutation.isPending}
        onCancel={() => setUserToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Status Toggle Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!userToToggleStatus}
        onClose={() => setUserToToggleStatus(null)}
        onConfirm={handleConfirmToggleStatus}
        loading={updateUserMutation.isPending}
        title={userToToggleStatus?.status === 'ACTIVE' ? "Désactiver l'utilisateur" : "Réactiver l'utilisateur"}
        variant={userToToggleStatus?.status === 'ACTIVE' ? 'warning' : 'success'}
        confirmText={userToToggleStatus?.status === 'ACTIVE' ? 'Désactiver le compte' : 'Réactiver le compte'}
        cancelText="Annuler"
        message={
          userToToggleStatus ? (
            <span>
              Êtes-vous sûr de vouloir {userToToggleStatus.status === 'ACTIVE' ? 'désactiver' : 'réactiver'} le compte de{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {userToToggleStatus.firstName} {userToToggleStatus.lastName}
              </strong>{' '}
              ({userToToggleStatus.email}) ?
            </span>
          ) : ''
        }
      />
    </div>
  )
}
