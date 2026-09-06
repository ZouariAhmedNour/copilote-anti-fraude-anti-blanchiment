import type { ReactNode } from 'react'
import { RoleEnum } from '@/types/enums/roles'

export interface NavItem {
  key: string
  label: string
  path: string
  icon: ReactNode
  allowedRoles: RoleEnum[]
  badge?: string
}

export interface NavGroup {
  groupKey: string
  groupLabel: string
  items: NavItem[]
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const I = ({ d }: { d: string }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

export const Icons = {
  Dashboard:      () => <I d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />,
  Analytics:      () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>,
  Transactions:   () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  Alerts:         () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>,
  Investigations: () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
  Clients:        () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
  Accounts:       () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>,
  Compliance:     () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" /></svg>,
  Reports:        () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>,
  Audit:          () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>,
  Users:          () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>,
  Settings:       () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>,
  Behavior:       () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>,
  Notifications:  () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>,
}

// ─── Navigation Groups — allowedRoles uses RoleEnum ───────────────────────────
export const NAV_GROUPS: NavGroup[] = [
  {
    groupKey: 'overview',
    groupLabel: "Vue d'ensemble",
    items: [
      {
        key: 'dashboard',
        label: 'Dashboard',
        path: '/dashboard',
        icon: <Icons.Dashboard />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.AGENT, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST, RoleEnum.AUDITOR],
      },
      {
        key: 'analytics',
        label: 'Analytique',
        path: '/analytics',
        icon: <Icons.Analytics />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST],
      },
    ],
  },
  {
    groupKey: 'operations',
    groupLabel: 'Opérations',
    items: [
      {
        key: 'transactions',
        label: 'Transactions',
        path: '/transactions',
        icon: <Icons.Transactions />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.AGENT, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST, RoleEnum.AUDITOR],
        badge: 'NEW',
      },
      {
        key: 'alerts',
        label: 'Alertes',
        path: '/alerts',
        icon: <Icons.Alerts />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST],
      },
      {
        key: 'investigations',
        label: 'Investigations',
        path: '/investigations',
        icon: <Icons.Investigations />,
        // AUDITOR est present ici alors qu'il est absent du volet Risque juste
        // au-dessus, et c'est voulu : le backend lui ouvre la LECTURE des
        // dossiers (`GET /cases/**`) et lui refuse seulement les trois `PATCH`.
        // Les ecrans masquent deja les actions d'ecriture via `canWrite`. Sans
        // cette ligne, la route `investigations` accepterait AUDITOR (voir
        // modules/investigations/routes/index.ts) mais aucun lien ne l'y
        // menerait : un ecran accessible et introuvable.
        allowedRoles: [
          RoleEnum.SUPER_ADMIN,
          RoleEnum.ADMIN,
          RoleEnum.COMPLIANCE_OFFICER,
          RoleEnum.SUPERVISOR,
          RoleEnum.ANALYST,
          RoleEnum.AUDITOR,
        ],
      },
       {
        // Volet « Profil comportemental » — c'est cet ecran qui affiche la liste
        // des clients enrichie du statut comportemental (module behavior).
        key: 'behavior',
        label: 'Profil comportemental',
        // Doit correspondre au `path` declare dans modules/behavior/routes/index.ts
        // ('behavior', monte sous le layout prive => URL finale '/behavior').
        // Si tu renommes l'URL, pense au navigate(`/behavior/${client.id}`) de
        // BehaviorClientsTable, sinon le clic sur une ligne ne mene nulle part.
        path: '/behavior',
        icon: <Icons.Behavior />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.ANALYST, RoleEnum.SUPERVISOR],
      },
      {
        key: 'notifications',
        label: 'Notifications',
        path: '/notifications',
        icon: <Icons.Notifications />,
        allowedRoles: [
          RoleEnum.SUPER_ADMIN,
          RoleEnum.ADMIN,
          RoleEnum.AGENT,
          RoleEnum.COMPLIANCE_OFFICER,
          RoleEnum.SUPERVISOR,
          RoleEnum.ANALYST,
          RoleEnum.AUDITOR,
        ],
      },
    ],
  },
  {
    groupKey: 'entities',
    groupLabel: 'Entités',
    items: [
      {
        key: 'clients',
        label: 'Clients',
        path: '/clients',
        icon: <Icons.Clients />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.AGENT, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST, RoleEnum.AUDITOR],
      },
      {
        key: 'accounts',
        label: 'Comptes',
        path: '/accounts',
        icon: <Icons.Accounts />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST, RoleEnum.AUDITOR],
      },
    ],
  },
  {
    groupKey: 'compliance',
    groupLabel: 'Conformité',
    items: [
      {
        key: 'compliance',
        label: 'Conformité AML',
        path: '/compliance',
        icon: <Icons.Compliance />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR],
      },
      {
        key: 'reports',
        label: 'Rapports',
        path: '/reports',
        icon: <Icons.Reports />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.COMPLIANCE_OFFICER, RoleEnum.SUPERVISOR, RoleEnum.ANALYST, RoleEnum.AUDITOR],
      },
      {
        key: 'audit',
        label: 'Audit',
        path: '/audit',
        icon: <Icons.Audit />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.AUDITOR],
      },
    ],
  },
  {
    groupKey: 'admin',
    groupLabel: 'Administration',
    items: [
      {
        key: 'users',
        label: 'Utilisateurs',
        path: '/users',
        icon: <Icons.Users />,
        allowedRoles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN],
      },
      {
        key: 'settings',
        label: 'Paramètres',
        path: '/settings',
        icon: <Icons.Settings />,
        allowedRoles: [
          RoleEnum.SUPER_ADMIN,
          RoleEnum.ADMIN,
          RoleEnum.AGENT,
          RoleEnum.COMPLIANCE_OFFICER,
          RoleEnum.SUPERVISOR,
          RoleEnum.ANALYST,
          RoleEnum.AUDITOR,
        ],
      },
    ],
  },
]

export function getNavGroupsForRole(userRoles: string[]): NavGroup[] {
  return NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.allowedRoles.some((r) => userRoles.includes(r))
      ),
    }))
    .filter((group) => group.items.length > 0)
}
