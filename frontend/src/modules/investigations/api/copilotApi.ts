// src/modules/investigations/api/copilotApi.ts
import apiClient from '@/api/client'
import type {
  CopilotAnswerResponseDto,
  CopilotAskRequestDto,
  CopilotMessageDto,
  CopilotStatusResponseDto,
} from '../types'

/**
 * `apiClient.baseURL` se termine deja par `/api` : on ne le repete pas ici.
 * Le prefixe est identique a celui de `investigationApi.ts` — le copilote est
 * une sous-ressource du dossier, pas un service a part.
 */
const BASE = '/v1/investigation/cases'

/**
 * Etat du copilote sur un dossier.
 *
 * A appeler AVANT d'afficher la zone de saisie. Sans cet appel, un backend
 * deploye sans cle d'API se manifesterait par un 503 a la premiere question de
 * chaque analyste : une erreur rouge indiscernable d'une panne, alors qu'il
 * s'agit d'une configuration absente.
 */
export async function fetchCopilotStatus(caseId: number): Promise<CopilotStatusResponseDto> {
  const { data } = await apiClient.get<CopilotStatusResponseDto>(`${BASE}/${caseId}/copilot/status`)
  return data
}

/** Conversation complete du dossier, lignes d'outils incluses, du plus ancien au plus recent. */
export async function fetchCopilotMessages(caseId: number): Promise<CopilotMessageDto[]> {
  const { data } = await apiClient.get<CopilotMessageDto[]>(`${BASE}/${caseId}/copilot/messages`)
  return data
}

/**
 * Pose une question au copilote.
 *
 * Operation LENTE : une a plusieurs secondes, davantage si le modele enchaine
 * des tours d'outils. Le `timeout` par defaut d'axios est desactive dans
 * `apiClient`, mais on borne ici explicitement pour ne pas laisser une requete
 * pendante indefiniment si le backend est fige. 90 s couvre le pire cas cote
 * serveur (5 tours d'outils a 30 s de timeout chacun est theoriquement plus
 * long, mais le backend abandonne bien avant sur ses propres bornes).
 */
export async function askCopilot(
  caseId: number,
  body: CopilotAskRequestDto,
): Promise<CopilotAnswerResponseDto> {
  const { data } = await apiClient.post<CopilotAnswerResponseDto>(
    `${BASE}/${caseId}/copilot/ask`,
    body,
    { timeout: 90_000 },
  )
  return data
}

/**
 * Efface la conversation d'un dossier.
 *
 * Reservee cote backend a SUPER_ADMIN, ADMIN, SUPERVISOR et COMPLIANCE_OFFICER :
 * un ANALYST recevra un 403. Le front doit donc traiter ce refus comme un cas
 * normal et non comme une panne.
 */
export async function resetCopilotConversation(
  caseId: number,
): Promise<{ caseId: number; deleted: number }> {
  const { data } = await apiClient.delete<{ caseId: number; deleted: number }>(
    `${BASE}/${caseId}/copilot/messages`,
  )
  return data
}
