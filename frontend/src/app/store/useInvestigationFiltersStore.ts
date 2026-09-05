// src/app/store/useInvestigationFiltersStore.ts
import { create } from 'zustand'
import type { InvestigationPriority, InvestigationStatus } from '@/modules/investigations/types'

/** Onglet actif : la file d'attente globale ou seulement mes dossiers. */
export type CaseScope = 'QUEUE' | 'MINE'

/**
 * Ordre d'affichage.
 *   SERVER   : on garde l'ordre du backend (max_risk_score DESC, last_alert_at DESC)
 *   PRIORITY : priorite decroissante, puis alerte la plus recente
 *   RECENT   : derniere alerte d'abord
 */
export type CaseSort = 'SERVER' | 'PRIORITY' | 'RECENT'

export type StatusFilter = InvestigationStatus | 'ALL' | 'LIVE'
export type PriorityFilter = InvestigationPriority | 'ALL'

/**
 * Etat d'interface de la file d'investigation.
 *
 * Why zustand et pas useState : l'analyste ouvre un dossier, pose trois
 * verdicts, revient — il doit retrouver sa page, son filtre et son tri. Un
 * useState serait efface au demontage de l'ecran. Meme raison que pour
 * `useBehaviorFiltersStore`.
 *
 * How to apply: uniquement de l'etat d'IHM ici. Aucun dossier, aucune alerte ne
 * doit etre copie dans ce store : le cache serveur est celui de React Query, et
 * deux sources de verite finiraient par divergder au premier verdict pose.
 */
interface InvestigationFiltersState {
  scope: CaseScope
  status: StatusFilter
  priority: PriorityFilter
  search: string
  sort: CaseSort
  page: number
  pageSize: number
  /**
   * Plafond demande au serveur. Le backend le borne de toute facon a
   * `investigation.case-list-max-size` (200) : monter au-dela ne rapporte rien.
   */
  limit: number

  setScope: (scope: CaseScope) => void
  setStatus: (status: StatusFilter) => void
  setPriority: (priority: PriorityFilter) => void
  setSearch: (search: string) => void
  setSort: (sort: CaseSort) => void
  setPage: (page: number) => void
  nextPage: (totalPages: number) => void
  prevPage: () => void
  setLimit: (limit: number) => void
  reset: () => void
}

const INITIAL = {
  scope: 'QUEUE' as CaseScope,
  // Par defaut on ne montre que les dossiers vivants : les clotures encombrent
  // la file de travail. Le filtre 'ALL' reste disponible pour les relectures.
  status: 'LIVE' as StatusFilter,
  priority: 'ALL' as PriorityFilter,
  search: '',
  sort: 'SERVER' as CaseSort,
  page: 0,
  pageSize: 10,
  limit: 50,
}

export const useInvestigationFiltersStore = create<InvestigationFiltersState>((set) => ({
  ...INITIAL,

  // Tout changement de perimetre ou de filtre repart page 0 : sinon on filtre
  // en restant page 3 et l'ecran parait vide alors qu'il y a des resultats.
  setScope: (scope) => set({ scope, page: 0 }),
  setStatus: (status) => set({ status, page: 0 }),
  setPriority: (priority) => set({ priority, page: 0 }),
  setSearch: (search) => set({ search, page: 0 }),
  setSort: (sort) => set({ sort, page: 0 }),

  setPage: (page) => set({ page: Math.max(0, page) }),

  nextPage: (totalPages) =>
    set((state) => ({ page: Math.min(state.page + 1, Math.max(0, totalPages - 1)) })),

  prevPage: () => set((state) => ({ page: Math.max(0, state.page - 1) })),

  setLimit: (limit) => set({ limit: Math.max(1, Math.min(200, limit)), page: 0 }),

  reset: () => set({ ...INITIAL }),
}))