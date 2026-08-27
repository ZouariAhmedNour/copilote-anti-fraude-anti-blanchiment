/**
 * Step 4 — Transactions module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const TransactionsPage = Loadable(lazy(() => import('@/modules/transactions/pages/TransactionsPage')))

const TRANSACTIONS_ROUTES: IRoute[] = [
  {
    path: 'transactions',
    element: TransactionsPage,
    name: 'transactions',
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

export default TRANSACTIONS_ROUTES
