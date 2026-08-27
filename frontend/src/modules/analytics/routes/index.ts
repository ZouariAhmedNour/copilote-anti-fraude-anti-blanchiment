/**
 * Step 4 — Analytics module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const AnalyticsPage = Loadable(lazy(() => import('@/modules/analytics/pages/AnalyticsPage')))

const ANALYTICS_ROUTES: IRoute[] = [
  {
    path: 'analytics',
    element: AnalyticsPage,
    name: 'analytics',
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

export default ANALYTICS_ROUTES
