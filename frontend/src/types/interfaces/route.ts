/**
 * Step 2 — IRoute: the contract every route object must follow.
 *
 * Because every route carries its own `roles`, the guard (ProtectedRoute)
 * and the sidebar can both ask "is this user allowed here?" without any
 * extra bookkeeping.
 */
import type { RoleEnum } from '@/types/enums/roles'

export interface IRoute {
  /** URL segment, e.g. 'dashboard' or 'users/create' */
  path: string

  /** The page component to render (lazy or eager) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  element: any

  /** Human-readable name — used in breadcrumbs / redirect config */
  name: string

  /** Which roles may open this page */
  roles: RoleEnum[]

  /**
   * true  → needs login + role check (ProtectedRoute wraps it)
   * false → public page, rendered directly
   */
  private?: boolean
}
