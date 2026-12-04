/**
 * Step 1 — All roles in the app, one place.
 * To add a role: add one value here. Nothing else changes structurally.
 */
export const RoleEnum = {
  SUPER_ADMIN:        'SUPER_ADMIN',
  ADMIN:              'ADMIN',
  AGENT:              'AGENT',
  COMPLIANCE_OFFICER: 'COMPLIANCE_OFFICER',
  SUPERVISOR:         'SUPERVISOR',
  ANALYST:            'ANALYST',
  AUDITOR:            'AUDITOR',
} as const

export type RoleEnum = (typeof RoleEnum)[keyof typeof RoleEnum]
