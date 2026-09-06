/**
 * ClientFormModal — Create & Update Client Form using React Hook Form + Zod + Auto-CIN OCR Detection.
 *
 * WHY RHF + ZOD + OCR:
 * - Uncontrolled form fields with RHF `register()`: 0 unnecessary re-renders.
 * - Validation schema with Zod: strictly enforces Tunisian CIN and phone formats.
 * - Auto-fills extracted fields from CIN card scan via `setValue()` while letting the agent complete the rest.
 */
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, AlertBanner, ConfirmDialog } from '@/components/ui'
import { FormInput, FormSelect } from '@/components/form'
import { colors, radius, shadows } from '@/theme/tokens'
import {
  createClientSchema,
  updateClientSchema,
  type ClientFormData,
} from '../schemas/client.schema'
import type { ClientResponseDto, ClientRequestDto } from '../api/clients.api'
import { CinUploadScanner } from './CinUploadScanner'
import type { CinExtractionResult } from '../services/cinOcr.service'

interface ClientFormModalProps {
  isOpen: boolean
  mode: 'create' | 'edit'
  initialData?: ClientResponseDto | null
  loading: boolean
  apiError?: string | null
  onClose: () => void
  onSubmit: (data: ClientRequestDto) => Promise<void>
}

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Actif' },
  { value: 'PENDING', label: 'En attente de vérification' },
  { value: 'INACTIVE', label: 'Inactif' },
  { value: 'SUSPENDED', label: 'Suspendu' },
]

export function ClientFormModal({
  isOpen,
  mode,
  initialData,
  loading,
  apiError,
  onClose,
  onSubmit,
}: ClientFormModalProps) {
  const isCreate = mode === 'create'
  const [pendingValues, setPendingValues] = useState<ClientFormData | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ClientFormData>({
    resolver: zodResolver(isCreate ? createClientSchema : updateClientSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '+216 ',
      identityNumber: '',
      dateOfBirth: '',
      nationality: 'Tunisienne',
      address: '',
      password: '',
      riskScore: 0,
      status: 'ACTIVE',
    },
  })

  // Reset form when modal opens or initialData changes
  useEffect(() => {
    if (isOpen) {
      setShowConfirm(false)
      setPendingValues(null)
      if (mode === 'edit' && initialData) {
        reset({
          firstName: initialData.firstName || '',
          lastName: initialData.lastName || '',
          email: initialData.email || '',
          phoneNumber: initialData.phoneNumber || '+216 ',
          identityNumber: initialData.identityNumber || '',
          dateOfBirth: initialData.dateOfBirth ? initialData.dateOfBirth.split('T')[0] : '',
          nationality: initialData.nationality || 'Tunisienne',
          address: initialData.address || '',
          riskScore: initialData.riskScore ?? 0,
          status: (initialData.status as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING') || 'ACTIVE',
        })
      } else {
        reset({
          firstName: '',
          lastName: '',
          email: '',
          phoneNumber: '+216 ',
          identityNumber: '',
          dateOfBirth: '',
          nationality: 'Tunisienne',
          address: '',
          password: '',
          riskScore: 0,
          status: 'ACTIVE',
        })
      }
    }
  }, [isOpen, mode, initialData, reset])

  // Handle automatic pre-filling when CIN is scanned
  const handleCinScanComplete = (extracted: CinExtractionResult) => {
    if (extracted.identityNumber) {
      setValue('identityNumber', extracted.identityNumber, { shouldValidate: true, shouldDirty: true })
    }
    if (extracted.firstName) {
      setValue('firstName', extracted.firstName, { shouldValidate: true, shouldDirty: true })
    }
    if (extracted.lastName) {
      setValue('lastName', extracted.lastName, { shouldValidate: true, shouldDirty: true })
    }
    if (extracted.dateOfBirth) {
      setValue('dateOfBirth', extracted.dateOfBirth, { shouldValidate: true, shouldDirty: true })
    }
    if (extracted.nationality) {
      setValue('nationality', extracted.nationality, { shouldValidate: true, shouldDirty: true })
    }
    if (extracted.address) {
      setValue('address', extracted.address, { shouldValidate: true, shouldDirty: true })
    }
  }

  if (!isOpen) return null

  const handleFormSubmit = (values: ClientFormData) => {
    setPendingValues(values)
    setShowConfirm(true)
  }

  const handleConfirmedSubmit = async () => {
    if (!pendingValues) return
    await onSubmit(pendingValues as ClientRequestDto)
    setShowConfirm(false)
    setPendingValues(null)
  }

  const todayIso = new Date().toISOString().split('T')[0]

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: 'rgba(11,18,32,0.85)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: 700,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          maxHeight: '92vh',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
        >
          <div>
            <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>
              {isCreate ? 'Nouveau Client Bancaire' : `Modifier le Client #${initialData?.id}`}
            </h2>
            {isCreate && (
              <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>
                Détection automatique CIN ou saisie manuelle assistée.
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fermer"
            style={{ color: colors.textMuted, cursor: 'pointer', background: 'none', border: 'none' }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body / Form */}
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

          {/* Automatic OCR Detection Scanner (Create mode only) */}
          {isCreate && (
            <CinUploadScanner onScanComplete={handleCinScanComplete} />
          )}

          {/* First Name & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              id="firstName"
              label="Prénom"
              required
              placeholder="Ex: Mohamed"
              registration={register('firstName')}
              error={errors.firstName}
            />
            <FormInput
              id="lastName"
              label="Nom de famille"
              required
              placeholder="Ex: Trabelsi"
              registration={register('lastName')}
              error={errors.lastName}
            />
          </div>

          {/* Email */}
          <FormInput
            id="email"
            type="email"
            label="Adresse e-mail"
            required
            placeholder="m.trabelsi@example.com"
            registration={register('email')}
            error={errors.email}
          />

          {/* CIN & Phone (Tunisian validation rules) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              id="identityNumber"
              label="N° CIN (Tunisie)"
              required
              placeholder="08123456"
              maxLength={8}
              hint="8 chiffres exacts"
              registration={register('identityNumber')}
              error={errors.identityNumber}
            />
            <FormInput
              id="phoneNumber"
              type="tel"
              label="Téléphone (+216)"
              required
              placeholder="+216 20 123 456"
              hint="Ex: +216 22 123 456"
              registration={register('phoneNumber')}
              error={errors.phoneNumber}
            />
          </div>

          {/* Date of Birth & Nationality */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              id="dateOfBirth"
              type="date"
              label="Date de naissance"
              required
              max={todayIso}
              registration={register('dateOfBirth')}
              error={errors.dateOfBirth}
            />
            <FormInput
              id="nationality"
              label="Nationalité"
              required
              placeholder="Tunisienne"
              registration={register('nationality')}
              error={errors.nationality}
            />
          </div>

          {/* Address */}
          <FormInput
            id="address"
            label="Adresse de résidence"
            required
            placeholder="Ex: 15 Rue de Palestine, 1002 Tunis"
            registration={register('address')}
            error={errors.address}
          />

          {/* Initial Password for Keycloak account (Create only) */}
          {isCreate && (
            <FormInput
              id="password"
              type="password"
              label="Mot de passe initial (Keycloak)"
              required
              placeholder="••••••••"
              hint="Min. 8 caractères (génère le compte d'accès)"
              registration={register('password')}
              error={errors.password}
            />
          )}

          {/* Risk Score & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              id="riskScore"
              type="number"
              min={0}
              max={100}
              step={0.1}
              label="Score de risque AML (0 - 100)"
              registration={register('riskScore', { valueAsNumber: true })}
              error={errors.riskScore}
            />
            <FormSelect
              id="status"
              label="Statut du compte"
              options={STATUS_OPTIONS}
              registration={register('status')}
              error={errors.status}
            />
          </div>

          {/* Footer Actions */}
          <div
            className="flex gap-2 justify-end pt-3 mt-2"
            style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
          >
            <Button variant="secondary" onClick={onClose} disabled={loading} type="button">
              Annuler
            </Button>
            <Button variant="primary" loading={loading} type="submit">
              {isCreate ? 'Créer le client' : 'Enregistrer les modifications'}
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
        title={isCreate ? "Confirmer la création du client" : "Confirmer la modification"}
        confirmText={isCreate ? "Confirmer et créer" : "Confirmer et enregistrer"}
        cancelText="Retour au formulaire"
        message={
          isCreate ? (
            <span>
              Êtes-vous sûr de vouloir créer le dossier client pour{' '}
              <strong style={{ color: colors.textPrimary }}>
                {pendingValues?.firstName} {pendingValues?.lastName}
              </strong>{' '}
              (CIN: {pendingValues?.identityNumber}) ?
            </span>
          ) : (
            <span>
              Êtes-vous sûr de vouloir enregistrer les modifications apportées au client{' '}
              <strong style={{ color: colors.textPrimary }}>
                {pendingValues?.firstName} {pendingValues?.lastName}
              </strong> ?
            </span>
          )
        }
      />
    </div>
  )
}
