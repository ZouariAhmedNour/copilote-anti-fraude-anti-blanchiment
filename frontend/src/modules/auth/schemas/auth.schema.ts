/**
 * auth.schema.ts — Zod validation schema for Authentication.
 */
import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .email('Veuillez entrer une adresse email valide.')
    .min(1, "L'adresse email est requise."),
  password: z
    .string()
    .min(1, 'Le mot de passe est requis.'),
})

export type LoginFormData = z.infer<typeof loginSchema>
