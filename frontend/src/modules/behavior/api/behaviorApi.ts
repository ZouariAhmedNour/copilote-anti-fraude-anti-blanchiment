// src/modules/behavior/api/behaviorApi.ts
import apiClient from '@/api/client'
import type {
  BehaviorAnalysisResponseDto,
  BehaviorProfileResponseDto,
  BehaviorStatusCountDto,
  ProfileRebuildRequestDto,
} from '../types'

/**
 * Prefixe des endpoints comportementaux.
 * apiClient a deja pour baseURL `.../api`, donc l'URL finale est
 * `/api/v1/behavior/...` — meme convention que `/v1/clients` du module clients.
 */
const BASE = '/v1/behavior'

/**
 * GET /v1/behavior/profiles/{clientId}
 *
 * Repond en erreur quand le client n'a pas encore de profil calcule. On ne
 * transforme PAS cette erreur en null ici : les hooks mettent `retry: false` et
 * traitent `isError` comme « pas de profil », ce qui permet de distinguer
 * « profil absent » de « profil en cours de chargement ».
 *
 * ATTENTION AU CODE HTTP : `ProfileNotAvailableException` porte bien
 * `@ResponseStatus(NOT_FOUND)`, mais le `GlobalExceptionHandler` du backend
 * declare un `@ExceptionHandler(Exception.class)` et Spring consulte
 * l'ExceptionHandlerExceptionResolver AVANT le ResponseStatusExceptionResolver.
 * Le fourre-tout gagne, et le profil manquant remonte donc en 500 tant que le
 * backend n'aura pas de handler dedie. C'est pourquoi les hooks se basent sur
 * `isError` et jamais sur `status === 404`.
 */
export async function fetchBehaviorProfile(clientId: number): Promise<BehaviorProfileResponseDto> {
  const { data } = await apiClient.get<BehaviorProfileResponseDto>(`${BASE}/profiles/${clientId}`)
  return data
}

/** GET /v1/behavior/profiles/stats/status — compteurs par statut sur TOUT le parc. */
export async function fetchBehaviorStatusCounts(): Promise<BehaviorStatusCountDto[]> {
  const { data } = await apiClient.get<BehaviorStatusCountDto[]>(`${BASE}/profiles/stats/status`)
  return data
}

/** POST /v1/behavior/profiles/{clientId}/rebuild — recalcule un seul profil. */
export async function rebuildBehaviorProfile(
  clientId: number,
  body?: ProfileRebuildRequestDto,
): Promise<BehaviorProfileResponseDto> {
  const { data } = await apiClient.post<BehaviorProfileResponseDto>(
    `${BASE}/profiles/${clientId}/rebuild`,
    body ?? {},
  )
  return data
}

/**
 * POST /v1/behavior/profiles/rebuild-all — renvoie le NOMBRE de profils traites.
 *
 * Attention : cote backend cet endpoint est reserve a
 * `hasAnyRole('SUPER_ADMIN','ADMIN')`, contrairement aux autres qui acceptent
 * aussi ANALYST, SUPERVISOR et COMPLIANCE_OFFICER. Un analyste qui l'appelle
 * recoit un 403. C'est pourquoi l'ecran masque le bouton apres un premier refus.
 */
export async function rebuildAllBehaviorProfiles(
  body?: ProfileRebuildRequestDto,
): Promise<number> {
  const { data } = await apiClient.post<number>(`${BASE}/profiles/rebuild-all`, body ?? {})
  return data
}

/**
 * GET /v1/behavior/analysis/transactions/{transactionId}
 *
 * Le verbe ET le chemin ont change : c'etait `POST /analyze/{id}`. L'analyse ne
 * modifie rien en base, elle compare une transaction a la baseline deja
 * calculee — un GET est donc correct, et il devient cacheable.
 *
 * Une baseline absente ou trop courte n'est PAS une erreur : la reponse reste un
 * 200 avec `profileAvailable = false` et un `unavailableReason` lisible.
 */
export async function analyzeTransaction(
  transactionId: number,
): Promise<BehaviorAnalysisResponseDto> {
  const { data } = await apiClient.get<BehaviorAnalysisResponseDto>(
    `${BASE}/analysis/transactions/${transactionId}`,
  )
  return data
}
