/**
 * user.schema.ts — Zod validation schemas for User management.
 */
import { z } from 'zod'

const APP_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'AGENT',
  'COMPLIANCE_OFFICER',
  'SUPERVISOR',
  'ANALYST',
  'AUDITOR',
] as const

const USER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING'] as const

export const baseUserSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Le prénom est obligatoire.')
    .max(50, 'Max 50 caractères.'),

  lastName: z
    .string()
    .trim()
    .min(1, 'Le nom de famille est obligatoire.')
    .max(50, 'Max 50 caractères.'),

  email: z
    .string()
    .trim()
    .min(1, "L'adresse email est obligatoire.")
    .email('Format d’adresse email invalide.'),

  phone: z
    .string()
    .trim()
    .optional(),

  role: z.enum(APP_ROLES),
  status: z.enum(USER_STATUSES).optional(),
  password: z.string().optional(),
})

export const createUserSchema = baseUserSchema.extend({
  password: z
    .string()
    .min(8, 'Le mot de passe initial doit comporter au moins 8 caractères.'),
})

export const updateUserSchema = baseUserSchema

export type UserFormData = {
  firstName: string
  lastName: string
  email: string
  phone?: string
  role: (typeof APP_ROLES)[number]
  status?: (typeof USER_STATUSES)[number]
  password?: string
}
