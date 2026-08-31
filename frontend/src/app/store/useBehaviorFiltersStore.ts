// src/modules/behavior/store/useBehaviorFiltersStore.ts
import { create } from 'zustand'

/**
 * Etat d'interface de la liste comportementale (pagination, recherche, tri).
 *
 * Why zustand et pas useState : ces filtres doivent SURVIVRE a la navigation.
 * Avant, ouvrir le profil d'un client puis revenir remettait la liste page 0,
 * recherche vide — insupportable quand on epluche la page 4 des clients a
 * risque. Le store vit en dehors de l'arbre React, donc le demontage de
 * l'ecran ne l'efface pas. React Query garde le cache serveur, zustand garde
 * l'etat client : les deux responsabilites restent separees.
 *
 * How to apply: ne mettre ICI que de l'etat d'IHM. Aucune donnee venant du
 * backend ne doit etre copiee dans ce store, sinon on cree une deuxieme source
 * de verite a cote du cache React Query.
 */
interface BehaviorFiltersState {
  page: number
  search: string
  sortByUrgency: boolean
  /**
   * Passe a true si /profiles/rebuild-all a repondu 403 : l'utilisateur n'est
   * pas ADMIN, on cesse de lui proposer l'action pour le reste de la session.
   */
  rebuildAllForbidden: boolean

  setPage: (page: number) => void
  nextPage: (totalPages: number) => void
  prevPage: () => void
  setSearch: (search: string) => void
  setSortByUrgency: (sortByUrgency: boolean) => void
  markRebuildAllForbidden: () => void
  reset: () => void
}

const INITIAL = {
  page: 0,
  search: '',
  sortByUrgency: true,
  rebuildAllForbidden: false,
}

export const useBehaviorFiltersStore = create<BehaviorFiltersState>((set) => ({
  ...INITIAL,

  setPage: (page) => set({ page: Math.max(0, page) }),

  nextPage: (totalPages) =>
    set((state) => ({ page: Math.min(state.page + 1, Math.max(0, totalPages - 1)) })),

  prevPage: () => set((state) => ({ page: Math.max(0, state.page - 1) })),

  // Toute nouvelle recherche repart page 0 : sinon on cherche « Ben Ali » en
  // restant page 3 et l'ecran parait vide alors qu'il y a des resultats.
  setSearch: (search) => set({ search, page: 0 }),

  setSortByUrgency: (sortByUrgency) => set({ sortByUrgency }),

  markRebuildAllForbidden: () => set({ rebuildAllForbidden: true }),

  // `rebuildAllForbidden` n'est PAS reinitialise : c'est une contrainte de
  // droits, pas un filtre. Un « reinitialiser les filtres » ne doit pas
  // reproposer une action qui a deja echoue en 403.
  reset: () =>
    set((state) => ({ ...INITIAL, rebuildAllForbidden: state.rebuildAllForbidden })),
}))