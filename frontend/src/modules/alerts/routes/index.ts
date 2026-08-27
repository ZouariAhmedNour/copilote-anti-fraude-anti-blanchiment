/**
 * Step 4 — Alerts module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const AlertsPage = Loadable(lazy(() => import('@/modules/alerts/pages/AlertsPage')))

const ALERTS_ROUTES: IRoute[] = [
  {
    path: 'alerts',
    element: AlertsPage,
    name: 'alerts',
    roles: [
      RoleEnum.SUPER_ADMIN,
      RoleEnum.ADMIN,
      RoleEnum.COMPLIANCE_OFFICER,
      RoleEnum.SUPERVISOR,
      RoleEnum.ANALYST,
    ],
    private: true,
  },
]

export default ALERTS_ROUTES
