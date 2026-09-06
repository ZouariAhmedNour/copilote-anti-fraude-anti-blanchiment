/**
 * Step 4 — Settings module routes (Admin only)
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const SettingsPage = Loadable(lazy(() => import('@/modules/settings/pages/SettingsPage')))

const SETTINGS_ROUTES: IRoute[] = [
  {
    path: 'settings',
    element: SettingsPage,
    name: 'settings',
    roles: [
      RoleEnum.SUPER_ADMIN,
      RoleEnum.ADMIN,
      RoleEnum.ANALYST,
      RoleEnum.AGENT,
      RoleEnum.COMPLIANCE_OFFICER,
      RoleEnum.SUPERVISOR,
      RoleEnum.AUDITOR,
    ],
    private: true,
  },
]

export default SETTINGS_ROUTES
