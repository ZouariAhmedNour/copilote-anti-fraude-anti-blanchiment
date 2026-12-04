/**
 * Step 4 — Dashboard module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const DashboardPage = Loadable(lazy(() => import('@/modules/dashboard/pages/DashboardPage')))

const DASHBOARD_ROUTES: IRoute[] = [
  {
    path: 'dashboard',
    element: DashboardPage,
    name: 'dashboard',
    roles: [
      RoleEnum.SUPER_ADMIN,
      RoleEnum.ADMIN,
      RoleEnum.AGENT,
      RoleEnum.COMPLIANCE_OFFICER,
      RoleEnum.SUPERVISOR,
      RoleEnum.ANALYST,
      RoleEnum.AUDITOR,
    ],
    private: true,
  },
]

export default DASHBOARD_ROUTES
