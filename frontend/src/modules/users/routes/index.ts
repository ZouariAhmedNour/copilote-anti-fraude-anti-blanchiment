/**
 * Step 4 — Users module routes (Admin only)
 */
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const UsersPage  = Loadable(lazy(() => import('@/modules/users/pages/UsersPage')))

const USERS_ROUTES: IRoute[] = [
  {
    path: 'users',
    element: UsersPage,
    name: 'users',
    roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN],
    private: true,
  },
]

export default USERS_ROUTES
