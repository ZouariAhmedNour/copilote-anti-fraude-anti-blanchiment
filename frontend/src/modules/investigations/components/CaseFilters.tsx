// src/modules/investigations/components/CaseFilters.tsx
import { colors, radius } from '@/theme/tokens'
import type {
  CaseScope,
  CaseSort,
  PriorityFilter,
  StatusFilter,
} from '@/app/store/useInvestigationFiltersStore'
import { InvestigationPriority, InvestigationStatus } from '../types'
import { CASE_PRIORITY_LABELS, CASE_STATUS_LABELS } from '../utils/investigationLabels'

interface Props {
  scope: CaseScope
  status: StatusFilter
  priority: PriorityFilter
  sort: CaseSort
  search: string
  onScope: (scope: CaseScope) => void
  onStatus: (status: StatusFilter) => void
  onPriority: (priority: PriorityFilter) => void
  onSort: (sort: CaseSort) => void
  onSearch: (search: string) => void
  onReset: () => void
}

/** Style commun aux trois listes deroulantes : le shell est sombre, les classes
 *  Tailwind claires par defaut donneraient du texte noir sur fond noir. */
const selectStyle = {
  background: colors.bgBase,
  color: colors.textPrimary,
  border: `1px solid ${colors.borderMedium}`,
  borderRadius: radius.md,
} as const

const SORT_LABELS: Record<CaseSort, string> = {
  SERVER: 'Ordre du serveur (risque puis récence)',
  PRIORITY: 'Priorité décroissante',
  RECENT: 'Dernière alerte',
}

export default function CaseFilters({
  scope,
  status,
  priority,
  sort,
  search,
  onScope,
  onStatus,
  onPriority,
  onSort,
  onSearch,
  onReset,
}: Props) {
  const tab = (value: CaseScope, label: string) => {
    const active = scope === value
    return (
      <button
        key={value}
        type="button"
        onClick={() => onScope(value)}
        className="px-3 py-1.5 text-xs font-medium transition-colors"
        style={{
          background: active ? colors.tealBg : 'transparent',
          color: active ? colors.teal : colors.textMuted,
          border: `1px solid ${active ? colors.teal : colors.borderMedium}`,
          borderRadius: radius.md,
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-3 mb-4">
      {/*
        Deux perimetres, deux endpoints distincts : « Toute la file » lit
        GET /cases, « Mes dossiers » lit GET /cases/mine. Ce n'est donc PAS un
        filtre client, c'est un changement de requete — d'ou des onglets et pas
        une case a cocher.
      */}
      <div className="flex items-center gap-2 flex-wrap">
        {tab('QUEUE', "Toute la file d'attente")}
        {tab('MINE', 'Mes dossiers')}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Référence, titre, analyste, #id client…"
          className="flex-1 min-w-[240px] px-3 py-2 text-sm outline-none"
          style={selectStyle}
        />

        <select
          value={status}
          onChange={(event) => onStatus(event.target.value as StatusFilter)}
          className="px-3 py-2 text-sm outline-none cursor-pointer"
          style={selectStyle}
        >
          {/* 'LIVE' est le defaut : les dossiers clotures encombrent une file de
              travail. Ils restent atteignables via « Tous les statuts ». */}
          <option value="LIVE">Dossiers vivants</option>
          <option value="ALL">Tous les statuts</option>
          {Object.values(InvestigationStatus).map((value) => (
            <option key={value} value={value}>
              {CASE_STATUS_LABELS[value]}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(event) => onPriority(event.target.value as PriorityFilter)}
          className="px-3 py-2 text-sm outline-none cursor-pointer"
          style={selectStyle}
        >
          <option value="ALL">Toutes les priorités</option>
          {Object.values(InvestigationPriority).map((value) => (
            <option key={value} value={value}>
              {CASE_PRIORITY_LABELS[value]}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(event) => onSort(event.target.value as CaseSort)}
          className="px-3 py-2 text-sm outline-none cursor-pointer"
          style={selectStyle}
        >
          {(Object.keys(SORT_LABELS) as CaseSort[]).map((value) => (
            <option key={value} value={value}>
              {SORT_LABELS[value]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onReset}
          className="px-3 py-2 text-xs font-medium whitespace-nowrap"
          style={{
            background: colors.bgOverlay,
            color: colors.textSecondary,
            border: `1px solid ${colors.borderMedium}`,
            borderRadius: radius.md,
          }}
        >
          Réinitialiser
        </button>
      </div>
    </div>
  )
}