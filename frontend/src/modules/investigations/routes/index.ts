// src/modules/investigations/routes/index.ts
import Loadable, { lazy } from '@/components/Loadable'
import { RoleEnum } from '@/types/enums/roles'
import type { IRoute } from '@/types/interfaces/route'

const InvestigationCasesScreen = Loadable(
  lazy(() => import('@/modules/investigations/screens/InvestigationCasesScreen')),
)
const InvestigationCaseScreen = Loadable(
  lazy(() => import('@/modules/investigations/screens/InvestigationCaseScreen')),
)

/**
 * Roles autorises sur le module investigation.
 *
 * Cote backend, la LECTURE (`GET /cases/**`) accepte SUPER_ADMIN, ADMIN,
 * ANALYST, SUPERVISOR, COMPLIANCE_OFFICER et AUDITOR ; l'ECRITURE (les trois
 * `PATCH`) exclut AUDITOR. AGENT est exclu partout.
 *
 * On ouvre donc la route a AUDITOR — contrairement au module behavior, ou
 * l'ecran n'avait aucun interet sans le bouton « Recalculer ». Ici il y a
 * beaucoup a lire : les ecrans masquent les actions d'ecriture via `canWrite`
 * plutot que de le laisser cliquer pour recolter un 403.
 *
 * Rappel : les roles Keycloak N'HERITENT PAS entre eux. Chaque role doit etre
 * liste explicitement, ici comme dans `allowedRoles` du sidebar.
 */
const INVESTIGATION_READ_ROLES: RoleEnum[] = [
  RoleEnum.SUPER_ADMIN,
  RoleEnum.ADMIN,
  RoleEnum.ANALYST,
  RoleEnum.SUPERVISOR,
  RoleEnum.COMPLIANCE_OFFICER,
  RoleEnum.AUDITOR,
]

const INVESTIGATIONS_ROUTES: IRoute[] = [
  {
    path: 'investigations',
    element: InvestigationCasesScreen,
    name: 'Dossiers d’investigation',
    roles: INVESTIGATION_READ_ROLES,
    private: true,
  },
  {
    /**
     * Route STATIQUE declaree AVANT la route parametree.
     *
     * Sinon 'mine' serait capte par `:caseId`, `Number('mine')` vaudrait NaN, et
     * l'ecran de detail s'ouvrirait sur « identifiant invalide ». Meme piege que
     * `behavior/analysis` face a `behavior/:clientId`.
     */
    path: 'investigations/mine',
    element: InvestigationCasesScreen,
    name: 'Mes dossiers',
    roles: INVESTIGATION_READ_ROLES,
    private: true,
  },
  {
    path: 'investigations/:caseId',
    element: InvestigationCaseScreen,
    name: 'Dossier d’investigation',
    roles: INVESTIGATION_READ_ROLES,
    private: true,
  },
]

export default INVESTIGATIONS_ROUTES