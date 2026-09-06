/**
 * Step 5 — Collect every module's routes
 */
import type { IRoute } from '@/types/interfaces/route'

// Modules
import AUTH_ROUTES from '@/modules/auth/routes'
import DASHBOARD_ROUTES from '@/modules/dashboard/routes'
import ANALYTICS_ROUTES from '@/modules/analytics/routes'
import TRANSACTIONS_ROUTES from '@/modules/transactions/routes'
import ALERTS_ROUTES from '@/modules/alerts/routes'
import INVESTIGATIONS_ROUTES from '@/modules/investigations/routes'
import CLIENTS_ROUTES from '@/modules/clients/routes'
import ACCOUNTS_ROUTES from '@/modules/accounts/routes'
import COMPLIANCE_ROUTES from '@/modules/compliance/routes'
import REPORTS_ROUTES from '@/modules/reports/routes'
import AUDIT_ROUTES from '@/modules/audit/routes'
import USERS_ROUTES from '@/modules/users/routes'
import SETTINGS_ROUTES from '@/modules/settings/routes'
import BEHAVIOR_ROUTES from '@/modules/behavior/routes'
import NOTIFICATIONS_ROUTES from '@/modules/notifications/routes'

export const GLOBAL_ROUTES: { PUBLIC: IRoute[]; PRIVATE: IRoute[] } = {
  PUBLIC: [...AUTH_ROUTES],
  PRIVATE: [
    ...DASHBOARD_ROUTES,
    ...ANALYTICS_ROUTES,
    ...TRANSACTIONS_ROUTES,
    ...ALERTS_ROUTES,
    ...INVESTIGATIONS_ROUTES,
    ...CLIENTS_ROUTES,
    ...ACCOUNTS_ROUTES,
    ...COMPLIANCE_ROUTES,
    ...REPORTS_ROUTES,
    ...AUDIT_ROUTES,
    ...USERS_ROUTES,
    ...SETTINGS_ROUTES,
    ...BEHAVIOR_ROUTES,
    ...NOTIFICATIONS_ROUTES
  ],
}
