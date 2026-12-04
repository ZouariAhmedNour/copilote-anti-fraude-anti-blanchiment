/**
 * Step 4 — Reports module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const ReportsPage = Loadable(lazy(() => import('@/modules/reports/pages/ReportsPage')))

const REPORTS_ROUTES: IRoute[] = [
  {
    path: 'reports',
    element: ReportsPage,
    name: 'reports',
    roles: [
      RoleEnum.SUPER_ADMIN,
      RoleEnum.ADMIN,
      RoleEnum.COMPLIANCE_OFFICER,
      RoleEnum.SUPERVISOR,
      RoleEnum.ANALYST,
      RoleEnum.AUDITOR,
    ],
    private: true,
  },
]

export default REPORTS_ROUTES
