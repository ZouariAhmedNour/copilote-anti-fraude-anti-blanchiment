/**
 * Step 4 — Auth module routes (PUBLIC)
 */
import Loadable, { lazy } from '@/components/Loadable'
import type { IRoute } from '@/types/interfaces/route'

const LoginPage = Loadable(lazy(() => import('@/modules/auth/pages/LoginPage')))

const AUTH_ROUTES: IRoute[] = [
  {
    path: 'login',
    element: LoginPage,
    name: 'login',
    roles: [],
    private: false,
  },
]

export default AUTH_ROUTES
