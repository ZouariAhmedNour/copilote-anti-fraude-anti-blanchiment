/**
 * Step 4 — Compliance module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const CompliancePage = Loadable(lazy(() => import('@/modules/compliance/pages/CompliancePage')))

const COMPLIANCE_ROUTES: IRoute[] = [
  {
    path: 'compliance',
    element: CompliancePage,
    name: 'compliance',
    roles: [
      RoleEnum.SUPER_ADMIN,
      RoleEnum.ADMIN,
      RoleEnum.COMPLIANCE_OFFICER,
      RoleEnum.SUPERVISOR,
    ],
    private: true,
  },
]

export default COMPLIANCE_ROUTES
