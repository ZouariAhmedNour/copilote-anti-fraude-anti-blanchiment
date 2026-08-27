/**
 * Step 4 — Audit module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const AuditPage = Loadable(lazy(() => import('@/modules/audit/pages/AuditPage')))

const AUDIT_ROUTES: IRoute[] = [
  {
    path: 'audit',
    element: AuditPage,
    name: 'audit',
    roles: [
      RoleEnum.SUPER_ADMIN,
      RoleEnum.ADMIN,
      RoleEnum.AUDITOR,
    ],
    private: true,
  },
]

export default AUDIT_ROUTES
