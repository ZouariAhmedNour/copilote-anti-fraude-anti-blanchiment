// src/modules/investigations/hooks/useManualScan.ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiMessage } from '@/utils/httpError'
import { scanClient } from '../api/investigationApi'
import { isEmptyScanResult } from '../types'
import type { ManualScanRequestDto, ManualScanResponseDto, RiskLevel } from '../types'
import { INVESTIGATION_KEYS } from './useInvestigationCases'

/**
 * Scan manuel des transactions d'un client.
 *
 * <h2>Pourquoi un hook separe de `useCaseActions`</h2>
 * Les trois mutations de `useCaseActions` partagent une forme : elles portent un
 * `caseId` connu et renvoient soit le dossier, soit une ligne d'alerte. Le scan
 * ne rentre dans aucune des deux cases. Il part d'un `clientId`, peut CREER le
 * dossier — donc son `caseId` n'existe pas encore au moment de l'appel — et son
 * echec le plus courant n'est pas une panne mais un resultat negatif.
 *
 * <h2>Ce que ce hook ne fait pas</h2>
 * Aucune mise a jour optimiste, et pour une raison plus forte qu'ailleurs : on
 * ne sait meme pas quel dossier sera touche. Le scan peut alimenter un dossier
 * existant, en ouvrir un neuf, ou n'en toucher aucun. Toute anticipation serait
 * une invention.
 */

/** Etat lisible d'un scan termine, resultat negatif compris. */
export type ScanState =
  | { kind: 'idle' }
  | { kind: 'running' }
  /** Le scan a retenu au moins une transaction. */
  | { kind: 'success'; report: ManualScanResponseDto }
  /**
   * Le scan a tourne et n'a rien trouve au-dessus du seuil.
   *
   * Etat DISTINCT de `error`, volontairement. C'est le cas le plus courant sur
   * un client sain, et un analyste qui verifie un doute a besoin de lire
   * « rien de suspect » comme une reponse, pas comme une panne. Le confondre
   * avec une erreur apprend aux gens a ignorer les bannieres rouges.
   */
  | { kind: 'empty'; message: string }
  | { kind: 'error'; message: string }

export interface ScanVariables {
  clientId: number
  /** Obligatoire, max 300 caracteres cote backend. */
  reason: string
  /** Omis -> plafond serveur (`investigation.manual-scan-max-transactions`). */
  maxTransactions?: number | null
  /** Omis -> seuil serveur (`investigation.manual-scan-min-risk-level`, HIGH). */
  minRiskLevel?: RiskLevel | null
}

export function useManualScan() {
  const queryClient = useQueryClient()

  return useMutation<ManualScanResponseDto, unknown, ScanVariables>({
    mutationFn: ({ clientId, reason, maxTransactions, minRiskLevel }) => {
      const body: ManualScanRequestDto = { reason: reason.trim() }
      // On n'envoie les champs facultatifs que s'ils sont renseignes : un `null`
      // explicite ferait la meme chose cote backend, mais l'omission documente
      // mieux l'intention « laisse le serveur decider ».
      if (maxTransactions != null) body.maxTransactions = maxTransactions
      if (minRiskLevel != null) body.minRiskLevel = minRiskLevel
      return scanClient(clientId, body)
    },

    onSuccess: (report) => {
      /**
       * Le scan a modifie le monde de trois facons, et chacune a besoin de son
       * invalidation.
       *
       * 1. Les LISTES : un dossier neuf apparait dans la file, un dossier
       *    alimente change de place (le tri porte sur `maxRiskScore`, que le
       *    rattachement vient de faire monter).
       * 2. Le DETAIL du dossier touche : ses alertes et ses compteurs ont
       *    change. `setQueryData` est impossible ici — le scan renvoie un
       *    compte rendu, pas le dossier. Il FAUT donc refetcher.
       * 3. Rien d'autre. En particulier on ne touche pas au cache du module
       *    behavior : le scan lit le profil comportemental, il ne le modifie
       *    pas.
       */
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.lists() })
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.detail(report.caseId) })
    },
  })
}

/**
 * Traduit le resultat brut d'une mutation en {@link ScanState}.
 *
 * Existe pour que la distinction « rien trouve » / « panne » soit faite en UN
 * seul endroit. Si elle etait recopiee dans chaque composant qui declenche un
 * scan, la variante oubliee afficherait un « rien trouve » en rouge, et
 * l'analyste apprendrait a ignorer les alertes rouges de l'application.
 */
export function toScanState(mutation: {
  isPending: boolean
  isSuccess: boolean
  isError: boolean
  data?: ManualScanResponseDto
  error?: unknown
}): ScanState {
  if (mutation.isPending) return { kind: 'running' }

  if (mutation.isSuccess && mutation.data) {
    return { kind: 'success', report: mutation.data }
  }

  if (mutation.isError) {
    const message = apiMessage(mutation.error)
    return isEmptyScanResult(message)
      ? { kind: 'empty', message }
      : { kind: 'error', message }
  }

  return { kind: 'idle' }
}