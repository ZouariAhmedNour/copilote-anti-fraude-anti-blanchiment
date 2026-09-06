/**
 * alert.schema.ts — Zod validation schemas for Alert workflows.
 */
import { z } from 'zod'

export const ALERT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

export const ALERT_STATUSES = [
  'NEW',
  'ASSIGNED',
  'UNDER_REVIEW',
  'RESOLVED',
  'FALSE_POSITIVE',
  'ESCALATED',
] as const

export const assignAlertSchema = z.object({
  assignedToId: z
    .string()
    .trim()
    .min(1, "Veuillez sélectionner un analyste ou superviseur."),
  reason: z
    .string()
    .trim()
    .max(500, "Le motif ne peut pas dépasser 500 caractères.")
    .optional(),
})

export type AssignAlertFormData = z.infer<typeof assignAlertSchema>

export const updateAlertStatusSchema = z.object({
  status: z.enum(ALERT_STATUSES, {
    error: "Statut d'alerte invalide.",
  }),
  comment: z
    .string()
    .trim()
    .max(1000, "Le commentaire ne peut pas dépasser 1000 caractères.")
    .optional(),
})

export type UpdateAlertStatusFormData = z.infer<typeof updateAlertStatusSchema>

export const createAlertSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Le titre doit comporter au moins 3 caractères.")
    .max(255, "Le titre ne peut pas dépasser 255 caractères."),
  description: z
    .string()
    .trim()
    .max(1000, "La description ne peut pas dépasser 1000 caractères.")
    .optional(),
  severity: z.enum(ALERT_SEVERITIES, {
    error: "Veuillez sélectionner un niveau de sévérité.",
  }),
  riskScore: z
    .number({
      error: "Le score de risque doit être un nombre valide.",
    })
    .min(0, "Le score minimum est 0.")
    .max(100, "Le score maximum est 100."),
  clientId: z.number().optional(),
  transactionId: z.number().optional(),
  assignedToId: z.string().optional(),
})

export type CreateAlertFormData = z.infer<typeof createAlertSchema>
