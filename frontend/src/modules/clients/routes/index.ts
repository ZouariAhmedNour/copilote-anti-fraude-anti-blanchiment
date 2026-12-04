/**
 * Step 4 — Clients module routes
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const ClientsPage = Loadable(lazy(() => import('@/modules/clients/pages/ClientsPage')))

const CLIENTS_ROUTES: IRoute[] = [
  {
    path: 'clients',
    element: ClientsPage,
    name: 'clients',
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

export default CLIENTS_ROUTES
