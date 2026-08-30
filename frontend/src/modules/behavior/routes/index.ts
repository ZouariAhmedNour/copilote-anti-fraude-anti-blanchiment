// src/modules/behavior/routes/index.ts
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const BehaviorClientsScreen = Loadable(lazy(() => import('@/modules/behavior/screens/BehaviorClientsScreen')))
const BehaviorProfileScreen = Loadable(lazy(() => import('@/modules/behavior/screens/BehaviorProfileScreen')))
const TransactionAnalysisScreen = Loadable(lazy(() => import('@/modules/behavior/screens/TransactionAnalysisScreen')))

/**
 * Roles autorises sur le module comportemental.
 *
 * Cote backend, la lecture (`GET /profiles/**`, `GET /analysis/**`) accepte
 * SUPER_ADMIN, ADMIN, ANALYST, SUPERVISOR, COMPLIANCE_OFFICER, AUDITOR et
 * AGENT ; le recalcul d'un profil accepte les cinq premiers. On ouvre donc la
 * route a ces cinq roles : AUDITOR et AGENT verraient les ecrans mais
 * prendraient un 403 sur le bouton « Recalculer », ce qui n'a pas de sens ici.
 * Seul `rebuild-all` reste reserve a SUPER_ADMIN / ADMIN, et l'ecran masque ce
 * bouton apres un premier refus.
 *
 * A garder synchronise avec `allowedRoles` de l'item 'behavior' du sidebar.
 */
const BEHAVIOR_ROLES: RoleEnum[] = [
  RoleEnum.SUPER_ADMIN,
  RoleEnum.ADMIN,
  RoleEnum.ANALYST,
  RoleEnum.SUPERVISOR,
  RoleEnum.COMPLIANCE_OFFICER,
]

const BEHAVIOR_ROUTES: IRoute[] = [
  {
    path: 'behavior',
    element: BehaviorClientsScreen,
    name: 'Profil comportemental',
    roles: BEHAVIOR_ROLES,
    private: true,
  },
  {
    // Route STATIQUE declaree avant la route parametree : 'analysis' ne doit
    // jamais etre interprete comme un :clientId.
    path: 'behavior/analysis',
    element: TransactionAnalysisScreen,
    name: "Analyse d'écart",
    roles: BEHAVIOR_ROLES,
    private: true,
  },
  {
    path: 'behavior/:clientId',
    element: BehaviorProfileScreen,
    name: 'Profil du client',
    roles: BEHAVIOR_ROLES,
    private: true,
  },
]

export default BEHAVIOR_ROUTES