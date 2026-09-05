// src/modules/investigations/hooks/useFilteredCases.ts
import { useMemo } from 'react'
import type { CaseSort, PriorityFilter, StatusFilter } from '@/app/store/useInvestigationFiltersStore'
import type { InvestigationCaseSummaryDto } from '../types'
import { isLiveCaseStatus } from '../types'
import { casePriorityRank } from '../utils/investigationLabels'

/**
 * Filtrage, tri et pagination EN MEMOIRE.
 *
 * Why cote client : `GET /investigation/cases` renvoie une liste plafonnee a 200
 * par le serveur, sans parametres de filtre ni de tri. Refaire un appel reseau
 * a chaque changement de filtre serait 100 % de latence pour 0 % de donnee
 * nouvelle. La limite est assumee et documentee : au-dela de 200 dossiers
 * vivants, il faudra ajouter une vraie pagination cote backend.
 */

export interface CaseListFilters {
  status: StatusFilter
  priority: PriorityFilter
  search: string
  sort: CaseSort
  page: number
  pageSize: number
}

export interface FilteredCases {
  /** La page courante, prete a afficher. */
  rows: InvestigationCaseSummaryDto[]
  /** Nombre de dossiers apres filtrage (avant decoupage en pages). */
  total: number
  totalPages: number
  /** Page reellement affichee, corrigee si la page demandee est hors bornes. */
  page: number
  /** Nombre de dossiers recus du serveur, avant tout filtre. */
  received: number
}

/** Compare deux dates ISO, la plus recente d'abord ; les nulls finissent derniere. */
function byDateDesc(a: string | null, b: string | null): number {
  const ta = a ? new Date(a).getTime() : 0
  const tb = b ? new Date(b).getTime() : 0
  return tb - ta
}

function matchesSearch(kase: InvestigationCaseSummaryDto, needle: string): boolean {
  if (!needle) return true
  const haystack = [
    kase.reference,
    kase.title ?? '',
    kase.assignedTo ?? '',
    `#${kase.clientId}`,
    String(kase.clientId),
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(needle)
}

export function useFilteredCases(
  cases: InvestigationCaseSummaryDto[],
  filters: CaseListFilters,
): FilteredCases {
  const { status, priority, search, sort, page, pageSize } = filters

  return useMemo(() => {
    const needle = search.trim().toLowerCase()

    const filtered = cases.filter((kase) => {
      if (status === 'LIVE' && !isLiveCaseStatus(kase.status)) return false
      if (status !== 'ALL' && status !== 'LIVE' && kase.status !== status) return false
      if (priority !== 'ALL' && kase.priority !== priority) return false
      return matchesSearch(kase, needle)
    })

    /**
     * `[...filtered].sort()` et pas `filtered.sort()` : `Array.sort` mute le
     * tableau. Muter la donnee issue du cache React Query la corrompt pour tous
     * les autres consommateurs, et le bug est invisible jusqu'a ce qu'un
     * deuxieme composant lise la meme cle.
     */
    const sorted = [...filtered]
    if (sort === 'PRIORITY') {
      sorted.sort(
        (a, b) =>
          casePriorityRank(b.priority) - casePriorityRank(a.priority) ||
          byDateDesc(a.lastAlertAt, b.lastAlertAt),
      )
    } else if (sort === 'RECENT') {
      sorted.sort((a, b) => byDateDesc(a.lastAlertAt, b.lastAlertAt))
    }
    // sort === 'SERVER' : on ne touche a rien, l'ordre du backend
    // (max_risk_score DESC, last_alert_at DESC) est deja le bon par defaut.

    const total = sorted.length
    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    /**
     * Bornage de la page.
     * Sans lui : on est page 4, on tape un filtre qui ne laisse que 3 dossiers,
     * et l'ecran affiche « aucun resultat » alors qu'il y en a — le bug deja
     * corrige sur la recherche du module behavior.
     */
    const safePage = Math.min(Math.max(0, page), totalPages - 1)
    const start = safePage * pageSize

    return {
      rows: sorted.slice(start, start + pageSize),
      total,
      totalPages,
      page: safePage,
      received: cases.length,
    }
  }, [cases, status, priority, search, sort, page, pageSize])
}

export default useFilteredCases