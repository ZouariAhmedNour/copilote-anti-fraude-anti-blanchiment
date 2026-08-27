import { useState, useMemo } from 'react'
import {
  PageHeader,
  StatCard,
  Card,
  Button,
  UserStatusBadge,
  Avatar,
  EmptyState,
  AlertBanner,
  Skeleton,
} from '@/components/ui'
import { pageWrap, grid4 } from '@/styles/layouts'
import {
  colors,
  ROLE_LABELS,
  ROLE_COLORS,
  ROLE_BG,
  type AppRole,
  type UserStatus,
} from '@/theme/tokens'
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
import axios from 'axios'

export default function UsersPage() {
  const { data: users = [], isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useUsers({
    refetchInterval: 5000,
  })
  const createUserMutation = useCreateUser()
  const updateUserMutation = useUpdateUser()
  const deleteUserMutation = useDeleteUser()

  // Filters & Search
  const [search, setSearch] = useState('')
  const [selectedRole, setSelectedRole] = useState<string>('ALL')
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL')

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponseDto | null>(null)
  const [detailUser, setDetailUser] = useState<UserResponseDto | null>(null)
  const [userToDelete, setUserToDelete] = useState<UserResponseDto | null>(null)

  // Notification Banner
  const [notification, setNotification] = useState<{
    type: 'success' | 'danger' | 'warning' | 'info'
    title: string
    message?: string
  } | null>(null)

  // Form error inside modals
  const [formError, setFormError] = useState<string | null>(null)

  // Password visibility
  const [showPassword, setShowPassword] = useState(false)
  const [copiedId, setCopiedId] = useState(false)

  // Create Form State
  const [createForm, setCreateForm] = useState<CreateUserRequestDto>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    role: 'ANALYST',
  })

  // Edit Form State
  const [editForm, setEditForm] = useState<UpdateUserRequestDto>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'ANALYST',
    status: 'ACTIVE',
  })

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const searchTerms = `${u.firstName} ${u.lastName} ${u.email} ${u.phone || ''} ${u.role}`.toLowerCase()
      const matchesSearch = searchTerms.includes(search.toLowerCase())
      const matchesRole = selectedRole === 'ALL' || u.role === selectedRole
      const matchesStatus = selectedStatus === 'ALL' || u.status === selectedStatus
      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, search, selectedRole, selectedStatus])

  // Helper to extract backend error message
  const extractErrorMessage = (err: unknown): string => {
    if (axios.isAxiosError(err)) {
      const data = err.response?.data
      if (data?.fieldErrors) {
        return Object.entries(data.fieldErrors)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join(', ')
      }
      return data?.message || data?.error || err.message || 'Une erreur est survenue'
    }
    return err instanceof Error ? err.message : 'Une erreur est survenue'
  }

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setFormError(null)
    setShowPassword(false)
    setCreateForm({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      phone: '',
      role: 'ANALYST',
    })
    setIsCreateModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEditModal = (user: UserResponseDto) => {
    setFormError(null)
    setEditingUser(user)
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      status: user.status,
    })
  }

  // Submit Create User
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (createForm.password.length < 8) {
      setFormError('Le mot de passe doit comporter au moins 8 caractères.')
      return
    }

    try {
      await createUserMutation.mutateAsync(createForm)
      setIsCreateModalOpen(false)
      setNotification({
        type: 'success',
        title: 'Utilisateur créé avec succès',
        message: `${createForm.firstName} ${createForm.lastName} (${createForm.email}) a été ajouté et synchronisé avec Keycloak.`,
      })
    } catch (err) {
      setFormError(extractErrorMessage(err))
    }
  }

  // Submit Edit User
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return
    setFormError(null)

    try {
      await updateUserMutation.mutateAsync({
        id: editingUser.id,
        data: editForm,
      })
      setEditingUser(null)
      setNotification({
        type: 'success',
        title: 'Utilisateur mis à jour',
        message: `Les informations de ${editForm.firstName} ${editForm.lastName} ont été enregistrées.`,
      })
    } catch (err) {
      setFormError(extractErrorMessage(err))
    }
  }

  // Quick Toggle Status
  const handleQuickToggleStatus = async (user: UserResponseDto) => {
    const nextStatus: UserStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    try {
      await updateUserMutation.mutateAsync({
        id: user.id,
        data: {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: nextStatus,
        },
      })
      setNotification({
        type: 'info',
        title: 'Statut mis à jour',
        message: `Le compte de ${user.firstName} ${user.lastName} est maintenant ${nextStatus === 'ACTIVE' ? 'Actif' : 'Inactif'}.`,
      })
    } catch (err) {
      setNotification({
        type: 'danger',
        title: 'Erreur lors du changement de statut',
        message: extractErrorMessage(err),
      })
    }
  }

  // Confirm Delete User
  const handleDeleteConfirm = async () => {
    if (!userToDelete) return
    try {
      await deleteUserMutation.mutateAsync(userToDelete.id)
      const deletedName = `${userToDelete.firstName} ${userToDelete.lastName}`
      setUserToDelete(null)
      setNotification({
        type: 'warning',
        title: 'Utilisateur supprimé',
        message: `Le compte ${deletedName} a été supprimé de la base et de Keycloak.`,
      })
    } catch (err) {
      setNotification({
        type: 'danger',
        title: 'Erreur lors de la suppression',
        message: extractErrorMessage(err),
      })
    }
  }

  // Copy Keycloak ID
  const handleCopyKeycloakId = (id: string) => {
    navigator.clipboard.writeText(id)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  // Role options (excluding SUPER_ADMIN for creation)
  const availableRolesForCreation: AppRole[] = [
    'ADMIN',
    'AGENT',
    'COMPLIANCE_OFFICER',
    'SUPERVISOR',
    'ANALYST',
    'AUDITOR',
  ]

  return (
    <div className={pageWrap}>
      {/* Header */}
      <PageHeader
        title="Gestion des Utilisateurs"
        subtitle="Contrôle des accès, rôles et synchronisation avec Keycloak IAM"
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Live Indicator */}
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border"
              style={{
                background: colors.successBg,
                borderColor: `${colors.success}30`,
                color: colors.success,
              }}
              title="Synchronisation automatique toutes les 5s"
            >
              <span className="w-2 h-2 rounded-full animate-pulse-dot" style={{ background: colors.success }} />
              <span>En direct</span>
              {dataUpdatedAt && (
                <span className="text-[11px] opacity-75 font-mono">
                  · {new Date(dataUpdatedAt).toLocaleTimeString('fr-FR')}
                </span>
              )}
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => refetch()}
              loading={isFetching}
              title="Rafraîchir manuellement"
              leftIcon={
                <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                </svg>
              }
            >
              Actualiser
            </Button>

            <Button
              variant="primary"
              onClick={handleOpenCreateModal}
              leftIcon={
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              }
            >
              Nouvel Utilisateur
            </Button>
          </div>
        }
      />

      {/* Global Notification Banner */}
      {notification && (
        <div className="mb-6">
          <AlertBanner
            type={notification.type}
            title={notification.title}
            message={notification.message}
            onClose={() => setNotification(null)}
          />
        </div>
      )}

      {/* Backend Fetch Error Banner */}
      {isError && (
        <div className="mb-6">
          <AlertBanner
            type="danger"
            title="Erreur de communication avec le serveur"
            message={extractErrorMessage(error)}
          />
        </div>
      )}

      {/* Stats Cards */}
      <div className={grid4}>
        <StatCard
          label="Total Utilisateurs"
          value={isLoading ? '-' : users.length}
          color={colors.teal}
          loading={isLoading}
          icon={
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          }
        />
        <StatCard
          label="Comptes Actifs"
          value={isLoading ? '-' : users.filter((u) => u.status === 'ACTIVE').length}
          color={colors.success}
          loading={isLoading}
          delta={
            users.length > 0
              ? `${Math.round((users.filter((u) => u.status === 'ACTIVE').length / users.length) * 100)}% du total`
              : undefined
          }
          deltaUp
          icon={
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          }
        />
        <StatCard
          label="Administrateurs"
          value={
            isLoading
              ? '-'
              : users.filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN').length
          }
          color={colors.purple}
          loading={isLoading}
          icon={
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
          }
        />
        <StatCard
          label="Équipe Opérationnelle"
          value={
            isLoading
              ? '-'
              : users.filter((u) =>
                  ['ANALYST', 'AGENT', 'SUPERVISOR', 'COMPLIANCE_OFFICER'].includes(u.role)
                ).length
          }
          color={colors.info}
          loading={isLoading}
          icon={
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          }
        />
      </div>

      {/* Filter and Search Bar */}
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
          <div className="relative w-full sm:w-80">
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke={colors.textMuted}
              strokeWidth={1.5}
              className="absolute left-3 top-1/2 -translate-y-1/2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Rechercher par nom, email, téléphone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Filter by Role */}
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="input w-full sm:w-48"
              aria-label="Filtrer par rôle"
            >
              <option value="ALL">Tous les Rôles ({users.length})</option>
              {Object.entries(ROLE_LABELS).map(([key, label]) => {
                const count = users.filter((u) => u.role === key).length
                return (
                  <option key={key} value={key}>
                    {label} ({count})
                  </option>
                )
              })}
            </select>

            {/* Filter by Status */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input w-full sm:w-44"
              aria-label="Filtrer par statut"
            >
              <option value="ALL">Tous les Statuts ({users.length})</option>
              <option value="ACTIVE">Actif ({users.filter((u) => u.status === 'ACTIVE').length})</option>
              <option value="INACTIVE">Inactif ({users.filter((u) => u.status === 'INACTIVE').length})</option>
              <option value="SUSPENDED">Suspendu ({users.filter((u) => u.status === 'SUSPENDED').length})</option>
              <option value="PENDING">En attente ({users.filter((u) => u.status === 'PENDING').length})</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Users Table */}
      <div className="table-wrapper">
        <table className="table-base">
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Rôle</th>
              <th>Téléphone</th>
              <th>Statut</th>
              <th>Créé par</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  <td>
                    <div className="flex items-center gap-3">
                      <Skeleton width="36px" height="36px" rounded />
                      <div className="space-y-1.5">
                        <Skeleton width="120px" height="14px" />
                        <Skeleton width="160px" height="12px" />
                      </div>
                    </div>
                  </td>
                  <td><Skeleton width="90px" height="20px" /></td>
                  <td><Skeleton width="100px" height="14px" /></td>
                  <td><Skeleton width="70px" height="20px" /></td>
                  <td><Skeleton width="110px" height="12px" /></td>
                  <td className="text-right"><Skeleton width="80px" height="28px" className="ml-auto" /></td>
                </tr>
              ))
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState
                    title="Aucun utilisateur trouvé"
                    desc={
                      users.length === 0
                        ? "Aucun utilisateur n'est encore enregistré dans le système."
                        : "Essayez de modifier vos critères de recherche ou vos filtres."
                    }
                    action={
                      users.length === 0 ? (
                        <Button variant="primary" size="sm" onClick={handleOpenCreateModal}>
                          Créer le premier utilisateur
                        </Button>
                      ) : undefined
                    }
                  />
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => {
                const roleColor = ROLE_COLORS[user.role] ?? colors.teal
                const roleBg = ROLE_BG[user.role] ?? colors.tealBg

                return (
                  <tr key={user.id}>
                    {/* User Identity */}
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={`${user.firstName} ${user.lastName}`}
                          size="md"
                          color={roleColor}
                        />
                        <div>
                          <p className="font-semibold text-sm" style={{ color: colors.textPrimary }}>
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-xs font-mono" style={{ color: colors.textMuted }}>
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role Badge */}
                    <td>
                      <span
                        className="badge"
                        style={{ background: roleBg, color: roleColor }}
                      >
                        {ROLE_LABELS[user.role] ?? user.role}
                      </span>
                    </td>

                    {/* Phone */}
                    <td className="text-sm font-mono" style={{ color: colors.textSecondary }}>
                      {user.phone || <span className="text-xs opacity-40">Non renseigné</span>}
                    </td>

                    {/* Status */}
                    <td>
                      <UserStatusBadge status={user.status} />
                    </td>

                    {/* Created by / date */}
                    <td className="text-xs" style={{ color: colors.textMuted }}>
                      <div>{user.createdBy || 'Système'}</div>
                      {user.createdAt && (
                        <div className="opacity-60 text-[11px]">
                          {new Date(user.createdAt).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      )}
                    </td>

                    {/* Action buttons */}
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* View Details */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailUser(user)}
                          title="Voir les détails"
                        >
                          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </Button>

                        {/* Edit User */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditModal(user)}
                          title="Modifier"
                        >
                          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </Button>

                        {/* Toggle Status */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleQuickToggleStatus(user)}
                          title={user.status === 'ACTIVE' ? 'Désactiver le compte' : 'Activer le compte'}
                        >
                          <svg
                            width={14}
                            height={14}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke={user.status === 'ACTIVE' ? colors.warning : colors.success}
                            strokeWidth={1.5}
                          >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                          </svg>
                        </Button>

                        {/* Delete User */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUserToDelete(user)}
                          title="Supprimer l'utilisateur"
                        >
                          <svg
                            width={14}
                            height={14}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke={colors.danger}
                            strokeWidth={1.5}
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <line x1="10" y1="11" x2="10" y2="17" />
                            <line x1="14" y1="11" x2="14" y2="17" />
                          </svg>
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ─── CREATE USER MODAL ─────────────────────────────────────── */}
      {isCreateModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold" style={{ color: colors.textPrimary }}>
                  Créer un Nouvel Utilisateur
                </h2>
                <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>
                  L'utilisateur sera automatiquement provisionné dans Keycloak et enregistré en base de données.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="btn-icon"
                style={{ color: colors.textMuted }}
                aria-label="Fermer la modal"
              >
                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {formError && (
              <div className="mb-4">
                <AlertBanner
                  type="danger"
                  title="Échec de la création"
                  message={formError}
                  onClose={() => setFormError(null)}
                />
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={createForm.firstName}
                    onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })}
                    className="input"
                    placeholder="ex: Heifa"
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Nom *</label>
                  <input
                    type="text"
                    required
                    value={createForm.lastName}
                    onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })}
                    className="input"
                    placeholder="ex: Hraiech"
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Adresse Email *</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="input"
                  placeholder="nom@trustguard.io"
                />
              </div>

              <div className="input-group">
                <label className="input-label">Mot de Passe Keycloak Initial *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="input pr-10"
                    placeholder="Minimum 8 caractères"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs"
                    style={{ color: colors.textMuted }}
                  >
                    {showPassword ? 'Masquer' : 'Afficher'}
                  </button>
                </div>
                <p className="text-[11px]" style={{ color: colors.textMuted }}>
                  L'utilisateur utilisera ce mot de passe pour sa première connexion Keycloak.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label">Téléphone</label>
                  <input
                    type="text"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    className="input"
                    placeholder="+216 20 123 456"
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Rôle Attribué *</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as AppRole })}
                    className="input"
                    aria-label="Sélectionner le rôle"
                  >
                    {availableRolesForCreation.map((roleKey) => (
                      <option key={roleKey} value={roleKey}>
                        {ROLE_LABELS[roleKey]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className="flex items-center justify-end gap-2 pt-3 border-t"
                style={{ borderColor: colors.borderSubtle }}
              >
                <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)}>
                  Annuler
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  loading={createUserMutation.isPending}
                >
                  Créer l'utilisateur
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── EDIT USER MODAL ───────────────────────────────────────── */}
      {editingUser && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold" style={{ color: colors.textPrimary }}>
                  Modifier l'Utilisateur
                </h2>
                <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>
                  Mise à jour des informations et du rôle de l'utilisateur.
                </p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="btn-icon"
                style={{ color: colors.textMuted }}
                aria-label="Fermer la modal"
              >
                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {formError && (
              <div className="mb-4">
                <AlertBanner
                  type="danger"
                  title="Échec de la modification"
                  message={formError}
                  onClose={() => setFormError(null)}
                />
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    className="input"
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Nom *</label>
                  <input
                    type="text"
                    required
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Adresse Email *</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="input"
                />
              </div>

              <div className="input-group">
                <label className="input-label">Téléphone</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label">Rôle *</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as AppRole })}
                    className="input"
                    aria-label="Modifier le rôle"
                  >
                    {availableRolesForCreation.map((roleKey) => (
                      <option key={roleKey} value={roleKey}>
                        {ROLE_LABELS[roleKey]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label">Statut *</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UserStatus })}
                    className="input"
                    aria-label="Modifier le statut"
                  >
                    <option value="ACTIVE">Actif</option>
                    <option value="INACTIVE">Inactif</option>
                    <option value="SUSPENDED">Suspendu</option>
                    <option value="PENDING">En attente</option>
                  </select>
                </div>
              </div>

              <div
                className="flex items-center justify-end gap-2 pt-3 border-t"
                style={{ borderColor: colors.borderSubtle }}
              >
                <Button variant="secondary" onClick={() => setEditingUser(null)}>
                  Annuler
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  loading={updateUserMutation.isPending}
                >
                  Enregistrer les modifications
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── USER DETAILS MODAL ────────────────────────────────────── */}
      {detailUser && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ color: colors.textPrimary }}>
                Détails du Profil Utilisateur
              </h2>
              <button
                onClick={() => setDetailUser(null)}
                className="btn-icon"
                style={{ color: colors.textMuted }}
                aria-label="Fermer"
              >
                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl mb-4" style={{ background: colors.bgElevated }}>
              <Avatar
                name={`${detailUser.firstName} ${detailUser.lastName}`}
                size="lg"
                color={ROLE_COLORS[detailUser.role] ?? colors.teal}
              />
              <div>
                <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
                  {detailUser.firstName} {detailUser.lastName}
                </h3>
                <p className="text-xs font-mono" style={{ color: colors.textMuted }}>
                  {detailUser.email}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className="badge"
                    style={{
                      background: ROLE_BG[detailUser.role] ?? colors.tealBg,
                      color: ROLE_COLORS[detailUser.role] ?? colors.teal,
                    }}
                  >
                    {ROLE_LABELS[detailUser.role] ?? detailUser.role}
                  </span>
                  <UserStatusBadge status={detailUser.status} />
                </div>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b" style={{ borderColor: colors.borderSubtle }}>
                <span style={{ color: colors.textMuted }}>ID Base de données</span>
                <span className="font-mono text-xs" style={{ color: colors.textPrimary }}>
                  {detailUser.id}
                </span>
              </div>

              {detailUser.keycloakUserId && (
                <div className="flex justify-between items-center py-2 border-b" style={{ borderColor: colors.borderSubtle }}>
                  <span style={{ color: colors.textMuted }}>ID Keycloak (sub)</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs" style={{ color: colors.textPrimary }}>
                      {detailUser.keycloakUserId}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyKeycloakId(detailUser.keycloakUserId!)}
                      title="Copier l'identifiant Keycloak"
                    >
                      {copiedId ? 'Copié !' : 'Copier'}
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-between py-2 border-b" style={{ borderColor: colors.borderSubtle }}>
                <span style={{ color: colors.textMuted }}>Téléphone</span>
                <span style={{ color: colors.textPrimary }}>
                  {detailUser.phone || 'Non renseigné'}
                </span>
              </div>

              <div className="flex justify-between py-2 border-b" style={{ borderColor: colors.borderSubtle }}>
                <span style={{ color: colors.textMuted }}>Créé par</span>
                <span style={{ color: colors.textPrimary }}>
                  {detailUser.createdBy || 'Système'}
                </span>
              </div>

              <div className="flex justify-between py-2 border-b" style={{ borderColor: colors.borderSubtle }}>
                <span style={{ color: colors.textMuted }}>Date de création</span>
                <span style={{ color: colors.textPrimary }}>
                  {detailUser.createdAt
                    ? new Date(detailUser.createdAt).toLocaleString('fr-FR')
                    : 'N/A'}
                </span>
              </div>

              {detailUser.lastLogin && (
                <div className="flex justify-between py-2 border-b" style={{ borderColor: colors.borderSubtle }}>
                  <span style={{ color: colors.textMuted }}>Dernière connexion</span>
                  <span style={{ color: colors.textPrimary }}>
                    {new Date(detailUser.lastLogin).toLocaleString('fr-FR')}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="secondary" onClick={() => setDetailUser(null)}>
                Fermer
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const user = detailUser
                  setDetailUser(null)
                  handleOpenEditModal(user)
                }}
              >
                Modifier le profil
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── DELETE CONFIRMATION MODAL ─────────────────────────────── */}
      {userToDelete && (
        <div className="modal-backdrop">
          <div className="modal-box max-w-md">
            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: colors.dangerBg, color: colors.danger }}>
              <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>

            <h2 className="text-lg font-bold mb-1" style={{ color: colors.textPrimary }}>
              Supprimer cet utilisateur ?
            </h2>
            <p className="text-sm mb-4" style={{ color: colors.textSecondary }}>
              Êtes-vous sûr de vouloir supprimer définitivement le compte de{' '}
              <strong style={{ color: colors.textPrimary }}>
                {userToDelete.firstName} {userToDelete.lastName}
              </strong>{' '}
              ({userToDelete.email}) ?
            </p>
            <div className="p-3 rounded-lg text-xs mb-5" style={{ background: colors.dangerBg, color: colors.danger }}>
              ⚠️ Cette opération est irréversible. L'utilisateur sera supprimé de la base de données TrustGuard ainsi que du serveur d'authentification Keycloak.
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setUserToDelete(null)}
                disabled={deleteUserMutation.isPending}
              >
                Annuler
              </Button>
              <Button
                variant="danger"
                onClick={handleDeleteConfirm}
                loading={deleteUserMutation.isPending}
              >
                Confirmer la suppression
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
