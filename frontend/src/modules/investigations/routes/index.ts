/**
 * Step 4 — Investigations module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const InvestigationsPage = Loadable(lazy(() => import('@/modules/investigations/pages/InvestigationsPage')))

const INVESTIGATIONS_ROUTES: IRoute[] = [
  {
    path: 'investigations',
    element: InvestigationsPage,
    name: 'investigations',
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

export default INVESTIGATIONS_ROUTES
