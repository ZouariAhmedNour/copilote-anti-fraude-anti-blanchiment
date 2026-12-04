/**
 * Step 4 — Accounts module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const AccountsPage = Loadable(lazy(() => import('@/modules/accounts/pages/AccountsPage')))

const ACCOUNTS_ROUTES: IRoute[] = [
  {
    path: 'accounts',
    element: AccountsPage,
    name: 'accounts',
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

export default ACCOUNTS_ROUTES
