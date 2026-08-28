import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const BehaviorClientsScreen = Loadable(lazy(() => import('@/modules/behavior/screens/BehaviorClientsScreen')))
const BehaviorProfileScreen = Loadable(lazy(() => import('@/modules/behavior/screens/BehaviorProfileScreen')))
const TransactionAnalysisScreen = Loadable(lazy(() => import('@/modules/behavior/screens/TransactionAnalysisScreen')))

const BEHAVIOR_ROLES = [
  RoleEnum.SUPER_ADMIN,
  RoleEnum.ADMIN,
  RoleEnum.ANALYST,
  RoleEnum.SUPERVISOR,
]

const BEHAVIOR_ROUTES: IRoute[] = [
  {
    // Point d'entree du volet : la liste des clients vue sous l'angle comportemental.
    path: 'behavior',
    element: BehaviorClientsScreen,
    name: 'behavior-clients',
    roles: BEHAVIOR_ROLES,
    private: true,
  },
  {
    // Avant behavior/:clientId : une route statique doit primer sur la route parametree.
    path: 'behavior/analysis',
    element: TransactionAnalysisScreen,
    name: 'behavior-analysis',
    roles: BEHAVIOR_ROLES,
    private: true,
  },
  {
    path: 'behavior/:clientId',
    element: BehaviorProfileScreen,
    name: 'behavior-profile',
    roles: BEHAVIOR_ROLES,
    private: true,
  },
]

export default BEHAVIOR_ROUTES