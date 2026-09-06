import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const NotificationsPage = Loadable(lazy(() => import('../pages/NotificationsPage')))

const NOTIFICATIONS_ROUTES: IRoute[] = [
  {
    path: 'notifications',
    element: NotificationsPage,
    name: 'notifications',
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

export default NOTIFICATIONS_ROUTES
