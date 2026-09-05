// src/modules/investigations/hooks/useCaseActions.ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignCase, setAlertVerdict, updateCaseStatus } from '../api/investigationApi'
import type {
  AlertVerdict,
  CaseAlertResponseDto,
  InvestigationCaseResponseDto,
  InvestigationStatus,
} from '../types'
import { INVESTIGATION_KEYS } from './useInvestigationCases'

/**
 * Les trois seules ecritures du module.
 *
 * Regle commune : le serveur reste la source de verite.
 *   - `setQueryData` sert a rafraichir INSTANTANEMENT le detail avec la reponse
 *     du serveur (pas une valeur devinee), pour que le badge change sans
 *     attendre un aller-retour ;
 *   - `invalidateQueries` sur les LISTES est indispensable : assigner ou
 *     cloturer change la place du dossier dans la file d'attente et son
 *     appartenance a « Mes dossiers ». Sans invalidation, l'analyste cloture un
 *     dossier et le voit rester dans sa file.
 *
 * On n'utilise pas de mise a jour optimiste (`onMutate`) : les compteurs
 * (`alertCount`, `totalAmount`, `maxRiskScore`, `verdictCounts`) sont RECALCULES
 * cote serveur, jamais incrementes. Les deviner ici reintroduirait exactement la
 * desynchronisation que le backend evite par construction.
 */

interface AssignVariables {
  caseId: number
  /** `preferred_username`, jamais l'email : /cases/mine filtre sur cette chaine. */
  assignee: string
}

export function useAssignCase() {
  const queryClient = useQueryClient()

  return useMutation<InvestigationCaseResponseDto, unknown, AssignVariables>({
    mutationFn: ({ caseId, assignee }) => assignCase(caseId, { assignee }),
    onSuccess: (updated) => {
      queryClient.setQueryData(INVESTIGATION_KEYS.detail(updated.id), updated)
      // `lists()` est un prefixe : il invalide la file d'attente (toutes limites
      // confondues), « mes dossiers » et l'historique par client d'un coup.
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.lists() })
    },
  })
}

interface StatusVariables {
  caseId: number
  status: InvestigationStatus
  /** Obligatoire sur CLOSED_CONFIRMED / CLOSED_DISMISSED, sinon 400. */
  resolution?: string | null
}

export function useUpdateCaseStatus() {
  const queryClient = useQueryClient()

  return useMutation<InvestigationCaseResponseDto, unknown, StatusVariables>({
    mutationFn: ({ caseId, status, resolution }) =>
      updateCaseStatus(caseId, { status, resolution: resolution ?? null }),
    onSuccess: (updated) => {
      queryClient.setQueryData(INVESTIGATION_KEYS.detail(updated.id), updated)
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.lists() })
    },
  })
}

interface VerdictVariables {
  caseId: number
  /** Id de la LIAISON (`CaseAlertResponseDto.id`), pas alertId ni transactionId. */
  linkId: number
  verdict: AlertVerdict
  note?: string | null
}

export function useSetAlertVerdict() {
  const queryClient = useQueryClient()

  return useMutation<CaseAlertResponseDto, unknown, VerdictVariables>({
    mutationFn: ({ caseId, linkId, verdict, note }) =>
      setAlertVerdict(caseId, linkId, { verdict, note: note ?? null }),

    onSuccess: (updatedAlert, variables) => {
      const detailKey = INVESTIGATION_KEYS.detail(variables.caseId)

      /**
       * L'endpoint ne renvoie QUE la ligne d'alerte. On remplace donc cette
       * seule ligne dans le dossier en cache : le badge de verdict change
       * immediatement, sans vider tout l'ecran (ce que ferait une invalidation
       * seche, qui repasserait le dossier en `isLoading` et ferait sauter le
       * tableau sous le curseur de l'analyste).
       *
       * `verdictCounts` n'est PAS recalcule ici : il vient du serveur. L'
       * invalidation qui suit va le rechercher en arriere-plan — React Query
       * garde les donnees precedentes affichees pendant ce refetch.
       */
      queryClient.setQueryData<InvestigationCaseResponseDto>(detailKey, (previous) => {
        if (!previous) return previous
        return {
          ...previous,
          alerts: previous.alerts.map((alert) =>
            alert.id === updatedAlert.id ? updatedAlert : alert,
          ),
        }
      })

      // Refetch en arriere-plan pour `verdictCounts` (et tout ce que le service
      // aurait recalcule au passage).
      queryClient.invalidateQueries({ queryKey: detailKey })
      // Le tableau de bord affiche « X alertes a qualifier » : la file bouge aussi.
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.lists() })
    },
  })
}