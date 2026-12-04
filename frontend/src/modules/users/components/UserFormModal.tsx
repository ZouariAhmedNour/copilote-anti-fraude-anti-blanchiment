/**
 * UserFormModal — Create & Update User Form powered by React Hook Form + Zod.
 */
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, AlertBanner, ConfirmDialog } from '@/components/ui'
import { FormInput, FormSelect } from '@/components/form'
import { colors, radius, shadows, type AppRole, type UserStatus } from '@/theme/tokens'
import {
  createUserSchema,
  updateUserSchema,
  type UserFormData,
} from '../schemas/user.schema'
import type { UserResponseDto, CreateUserRequestDto, UpdateUserRequestDto } from '../api/users.api'

interface UserFormModalProps {
  isOpen: boolean
  mode: 'create' | 'edit'
  initialData?: UserResponseDto | null
  loading: boolean
  apiError?: string | null
  onClose: () => void
  onSubmit: (data: CreateUserRequestDto | UpdateUserRequestDto) => Promise<void>
}

const ROLE_OPTIONS = [
  { value: 'ANALYST', label: 'Analyste Anti-Fraude' },
  { value: 'AGENT', label: 'Agent Opérationnel' },
  { value: 'COMPLIANCE_OFFICER', label: 'Responsable Conformité (AML)' },
  { value: 'SUPERVISOR', label: 'Superviseur' },
  { value: 'AUDITOR', label: 'Auditeur' },
  { value: 'ADMIN', label: 'Administrateur' },
  { value: 'SUPER_ADMIN', label: 'Super Administrateur' },
]

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Actif' },
  { value: 'INACTIVE', label: 'Inactif' },
  { value: 'SUSPENDED', label: 'Suspendu' },
  { value: 'PENDING', label: 'En attente' },
]

export function UserFormModal({
  isOpen,
  mode,
  initialData,
  loading,
  apiError,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const isCreate = mode === 'create'
  const [pendingValues, setPendingValues] = useState<UserFormData | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserFormData>({
    resolver: zodResolver(isCreate ? createUserSchema : updateUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: 'ANALYST',
      status: 'ACTIVE',
      password: '',
    },
  })

  useEffect(() => {
    if (isOpen) {
      setShowConfirm(false)
      setPendingValues(null)
      if (mode === 'edit' && initialData) {
        reset({
          firstName: initialData.firstName || '',
          lastName: initialData.lastName || '',
          email: initialData.email || '',
          phone: initialData.phone || '',
          role: initialData.role || 'ANALYST',
          status: initialData.status || 'ACTIVE',
        })
      } else {
        reset({
          firstName: '',
          lastName: '',
          email: '',
          phone: '',
          role: 'ANALYST',
          status: 'ACTIVE',
          password: '',
        })
      }
    }
  }, [isOpen, mode, initialData, reset])

  if (!isOpen) return null

  const handleFormSubmit = (values: UserFormData) => {
    setPendingValues(values)
    setShowConfirm(true)
  }

  const handleConfirmedSubmit = async () => {
    if (!pendingValues) return
    if (isCreate) {
      await onSubmit({
        firstName: pendingValues.firstName,
        lastName: pendingValues.lastName,
        email: pendingValues.email,
        phone: pendingValues.phone || undefined,
        role: pendingValues.role as AppRole,
        password: pendingValues.password || '',
      })
    } else {
      await onSubmit({
        firstName: pendingValues.firstName,
        lastName: pendingValues.lastName,
        email: pendingValues.email,
        phone: pendingValues.phone || undefined,
        role: pendingValues.role as AppRole,
        status: (pendingValues.status as UserStatus) || 'ACTIVE',
      })
    }
    setShowConfirm(false)
    setPendingValues(null)
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: 'rgba(11,18,32,0.85)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: 540,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          maxHeight: '90vh',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
        >
          <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>
            {isCreate ? 'Nouvel Utilisateur' : `Modifier l'utilisateur #${initialData?.id}`}
          </h2>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fermer"
            style={{ color: colors.textMuted, cursor: 'pointer', background: 'none', border: 'none' }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="overflow-y-auto px-6 py-5 flex flex-col gap-4"
          style={{ scrollbarWidth: 'thin' }}
          noValidate
        >
          {apiError && (
            <AlertBanner
              type="danger"
              title="Erreur lors de l'enregistrement"
              message={apiError}
            />
          )}

          {/* First Name & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              id="user-firstName"
              label="Prénom"
              required
              placeholder="Ex: Sarah"
              registration={register('firstName')}
              error={errors.firstName}
            />
            <FormInput
              id="user-lastName"
              label="Nom de famille"
              required
              placeholder="Ex: Mansour"
              registration={register('lastName')}
              error={errors.lastName}
            />
          </div>

          {/* Email */}
          <FormInput
            id="user-email"
            type="email"
            label="Adresse email professionnelle"
            required
            placeholder="sarah.mansour@banque.tn"
            registration={register('email')}
            error={errors.email}
          />

          {/* Phone & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              id="user-phone"
              type="tel"
              label="Téléphone"
              placeholder="+216 XX XXX XXX"
              registration={register('phone')}
              error={errors.phone}
            />
            <FormSelect
              id="user-role"
              label="Rôle assigné"
              required
              options={ROLE_OPTIONS}
              registration={register('role')}
              error={errors.role as any}
            />
          </div>

          {/* Status (Edit only) */}
          {!isCreate && (
            <FormSelect
              id="user-status"
              label="Statut du compte"
              options={STATUS_OPTIONS}
              registration={register('status')}
              error={errors.status as any}
            />
          )}

          {/* Initial Password (Create only) */}
          {isCreate && (
            <FormInput
              id="user-password"
              type="password"
              label="Mot de passe initial"
              required
              placeholder="••••••••"
              hint="Min. 8 caractères (génère l'accès Keycloak)"
              registration={register('password')}
              error={errors.password}
            />
          )}

          {/* Footer */}
          <div
            className="flex gap-2 justify-end pt-3 mt-2"
            style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
          >
            <Button variant="secondary" onClick={onClose} disabled={loading} type="button">
              Annuler
            </Button>
            <Button variant="primary" loading={loading} type="submit">
              {isCreate ? "Créer l'utilisateur" : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmedSubmit}
        loading={loading}
        variant={isCreate ? 'info' : 'warning'}
        title={isCreate ? "Confirmer la création de l'utilisateur" : "Confirmer la modification"}
        confirmText={isCreate ? "Confirmer et créer" : "Confirmer et enregistrer"}
        cancelText="Retour au formulaire"
        message={
          isCreate ? (
            <span>
              Êtes-vous sûr de vouloir créer l'utilisateur{' '}
              <strong style={{ color: colors.textPrimary }}>
                {pendingValues?.firstName} {pendingValues?.lastName}
              </strong>{' '}
              ({pendingValues?.email}) avec le rôle{' '}
              <strong style={{ color: colors.textPrimary }}>{pendingValues?.role}</strong> ?
            </span>
          ) : (
            <span>
              Êtes-vous sûr de vouloir enregistrer les modifications apportées à l'utilisateur{' '}
              <strong style={{ color: colors.textPrimary }}>
                {pendingValues?.firstName} {pendingValues?.lastName}
              </strong>{' '}
              ({pendingValues?.email}) ?
            </span>
          )
        }
      />
    </div>
  )
}
