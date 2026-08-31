/**
 * client.schema.ts — Zod validation schemas for the Client module.
 */
import { z } from 'zod'

const TN_PHONE_REGEX = /^(\+216|216)?[245973][0-9]{7}$/

export const baseClientSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Le prénom est obligatoire.')
    .max(100, 'Le prénom ne peut pas dépasser 100 caractères.'),

  lastName: z
    .string()
    .trim()
    .min(1, 'Le nom de famille est obligatoire.')
    .max(100, 'Le nom de famille ne peut pas dépasser 100 caractères.'),

  email: z
    .string()
    .trim()
    .min(1, "L'adresse email est obligatoire.")
    .email('Format d’adresse email invalide.'),

  identityNumber: z
    .string()
    .trim()
    .regex(/^[0-9]{8}$/, 'Le numéro CIN doit comporter exactement 8 chiffres (ex: 08123456).'),

  phoneNumber: z
    .string()
    .trim()
    .refine((val) => {
      const clean = val.replace(/[\s\-]/g, '')
      return TN_PHONE_REGEX.test(clean)
    }, 'Numéro de téléphone tunisien invalide (+216 XX XXX XXX).'),

  dateOfBirth: z
    .string()
    .min(1, 'La date de naissance est obligatoire.')
    .refine((val) => {
      const d = new Date(val)
      return !isNaN(d.getTime()) && d < new Date()
    }, 'La date de naissance doit être valide et dans le passé.'),

  nationality: z
    .string()
    .trim()
    .min(1, 'La nationalité est obligatoire.'),

  address: z
    .string()
    .trim()
    .min(1, "L'adresse de résidence est obligatoire."),

  riskScore: z.number().min(0).max(100),

  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING']),
})

export const createClientSchema = baseClientSchema.extend({
  password: z
    .string()
    .min(8, 'Le mot de passe initial doit comporter au moins 8 caractères.'),
})

export const updateClientSchema = baseClientSchema.extend({
  password: z.string().optional(),
})

export type ClientFormData = {
  firstName: string
  lastName: string
  email: string
  identityNumber: string
  phoneNumber: string
  dateOfBirth: string
  nationality: string
  address: string
  password?: string
  riskScore: number
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'
}
