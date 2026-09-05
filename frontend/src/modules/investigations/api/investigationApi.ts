// src/modules/investigations/api/investigationApi.ts
import apiClient from '@/api/client'
import type {
  AlertVerdictRequestDto,
  CaseAlertResponseDto,
  CaseAssignRequestDto,
  CaseStatusUpdateRequestDto,
  InvestigationCaseResponseDto,
  InvestigationCaseSummaryDto,
  ManualScanRequestDto,
  ManualScanResponseDto,
} from '../types'

/**
 * apiClient a deja pour baseURL `.../api`, donc l'URL finale est
 * `/api/v1/investigation/cases/...` — meme convention que `/v1/behavior`.
 */
const BASE = '/v1/investigation/cases'

/**
 * Roles acceptes par le controller, a garder en tete avant d'ajouter un bouton :
 *   lecture  : SUPER_ADMIN, ADMIN, ANALYST, SUPERVISOR, COMPLIANCE_OFFICER, AUDITOR
 *   ecriture : les cinq premiers (AUDITOR exclu) — le scan manuel en fait partie
 *   AGENT    : exclu partout -> 403 sur tout le module.
 * Rappel : les roles Keycloak N'HERITENT PAS. SUPER_ADMIN ne passe que parce
 * qu'il est cite explicitement dans chaque annotation.
 *
 * IL N'EXISTE PAS D'ENDPOINT DE CREATION DE DOSSIER, et il n'en faut pas : un
 * `POST /cases` prenant un clientId et un titre permettrait de fabriquer des
 * dossiers sans fait generateur, ce qui viderait la piste d'audit de son sens.
 *
 * `scanClient` n'est PAS cet endpoint, et la nuance compte. Il ne cree pas un
 * dossier : il passe les transactions du client au moteur de risque, et le
 * dossier nait — ou s'enrichit — de ce que le moteur trouve. Si rien n'atteint
 * le seuil, la reponse est 400 et aucun dossier n'existe. L'analyste choisit QUI
 * est examine ; le moteur seul decide CE QUI entre au dossier.
 *
 * C'est un chemin PROVISOIRE, en attendant le module alerte : le screening sera
 * alors declenche en amont et les dossiers se constitueront seuls.
 */

/**
 * GET /v1/investigation/cases?limit=50 — la file d'attente.
 *
 * Renvoie une LISTE, pas une page : le service plafonne cote serveur a
 * `investigation.case-list-max-size` (200 par defaut) et trie par
 * `max_risk_score DESC, last_alert_at DESC`. Consequence directe : la
 * pagination, le tri et les filtres de l'ecran sont faits en memoire sur la
 * donnee deja en cache. Au-dela de 200 dossiers vivants simultanes, il faudra
 * une vraie pagination serveur — pas contourner le plafond en montant `limit`.
 */
export async function fetchCaseQueue(limit = 50): Promise<InvestigationCaseSummaryDto[]> {
  const { data } = await apiClient.get<InvestigationCaseSummaryDto[]>(BASE, { params: { limit } })
  return data
}

/**
 * GET /v1/investigation/cases/mine — les dossiers assignes a l'appelant.
 *
 * Aucun parametre : le backend filtre sur `Authentication.getName()`, donc sur
 * le `preferred_username` du JWT. C'est pour cela que l'assignation doit
 * envoyer `user.username` et surtout pas `user.email` (voir AuthUser.username).
 */
export async function fetchMyCases(): Promise<InvestigationCaseSummaryDto[]> {
  const { data } = await apiClient.get<InvestigationCaseSummaryDto[]>(`${BASE}/mine`)
  return data
}

/** GET /v1/investigation/cases/{caseId} — dossier complet, alertes incluses. */
export async function fetchCase(caseId: number): Promise<InvestigationCaseResponseDto> {
  const { data } = await apiClient.get<InvestigationCaseResponseDto>(`${BASE}/${caseId}`)
  return data
}

/**
 * GET /v1/investigation/cases/reference/{reference} — acces par « INV-2026-000042 ».
 *
 * Utile pour la recherche : l'analyste connait souvent la reference (elle circule
 * dans les mails) mais jamais l'id technique.
 */
export async function fetchCaseByReference(reference: string): Promise<InvestigationCaseResponseDto> {
  const { data } = await apiClient.get<InvestigationCaseResponseDto>(
    `${BASE}/reference/${encodeURIComponent(reference)}`,
  )
  return data
}

/**
 * GET /v1/investigation/cases/clients/{clientId} — historique d'un client.
 * Renvoie les dossiers vivants ET clotures : c'est le passe du client.
 */
export async function fetchClientCases(clientId: number): Promise<InvestigationCaseSummaryDto[]> {
  const { data } = await apiClient.get<InvestigationCaseSummaryDto[]>(`${BASE}/clients/${clientId}`)
  return data
}

/**
 * POST /v1/investigation/cases/clients/{clientId}/scan — constitution manuelle.
 *
 * OPERATION LENTE : chaque transaction examinee coute une evaluation complete du
 * moteur (profil comportemental, detection des ecarts, tarification des regles,
 * ecriture). Compter 50 a 150 ms par transaction, donc 5 a 15 s pour un scan de
 * cent. L'appel n'a deliberement PAS de timeout specifique : il herite de celui
 * d'`apiClient`. Si tu constates des abandons, baisse `maxTransactions` plutot
 * que de monter le timeout — un scan qui expire laisse un travail partiel
 * acquis en base, mais l'analyste ne saura pas ou il s'est arrete.
 *
 * IDEMPOTENT : relancer ne cree ni dossier ni liaison en double. Les scores
 * figes sont rafraichis, ce qui est le comportement voulu apres une
 * retarification des regles.
 *
 * Trois reponses possibles, dont une qui n'est pas une erreur :
 *   200 — dossier ouvert ou alimente ;
 *   400 — scan desactive, motif manquant, client sans transaction, OU aucune
 *         transaction au-dessus du seuil. Ce dernier cas est le plus courant sur
 *         un client sain : `isEmptyScanResult(apiMessage(error))` le distingue,
 *         et il doit s'afficher en information neutre, pas en erreur ;
 *   404 — client inexistant.
 */
export async function scanClient(
  clientId: number,
  body: ManualScanRequestDto,
): Promise<ManualScanResponseDto> {
  const { data } = await apiClient.post<ManualScanResponseDto>(
    `${BASE}/clients/${clientId}/scan`,
    body,
  )
  return data
}

/**
 * PATCH /v1/investigation/cases/{caseId}/assignment — prendre ou reaffecter.
 * Renvoie le dossier complet remis a jour.
 */
export async function assignCase(
  caseId: number,
  body: CaseAssignRequestDto,
): Promise<InvestigationCaseResponseDto> {
  const { data } = await apiClient.patch<InvestigationCaseResponseDto>(
    `${BASE}/${caseId}/assignment`,
    body,
  )
  return data
}

/**
 * PATCH /v1/investigation/cases/{caseId}/status — avancer, escalader, cloturer, reouvrir.
 *
 * Deux refus metier possibles, tous deux en 400 avec un message explicite :
 *   - cloturer sans resolution ;
 *   - reouvrir alors que le client a deja un autre dossier vivant.
 * Utiliser `apiMessage(error)` pour les afficher : le texte du serveur est plus
 * precis que n'importe quelle phrase generique.
 */
export async function updateCaseStatus(
  caseId: number,
  body: CaseStatusUpdateRequestDto,
): Promise<InvestigationCaseResponseDto> {
  const { data } = await apiClient.patch<InvestigationCaseResponseDto>(
    `${BASE}/${caseId}/status`,
    body,
  )
  return data
}

/**
 * PATCH /v1/investigation/cases/{caseId}/alerts/{linkId}/verdict
 *
 * `linkId` est l'id de la LIAISON (`CaseAlertResponseDto.id`), pas `alertId` ni
 * `transactionId`. Le service verifie que la liaison appartient bien au dossier
 * passe dans l'URL, donc une confusion d'id se traduit par un 4xx, jamais par
 * un verdict silencieusement pose ailleurs.
 *
 * Ne renvoie QUE la ligne d'alerte mise a jour, pas le dossier : les compteurs
 * de verdicts du dossier doivent etre re-demandes (voir useSetAlertVerdict).
 */
export async function setAlertVerdict(
  caseId: number,
  linkId: number,
  body: AlertVerdictRequestDto,
): Promise<CaseAlertResponseDto> {
  const { data } = await apiClient.patch<CaseAlertResponseDto>(
    `${BASE}/${caseId}/alerts/${linkId}/verdict`,
    body,
  )
  return data
}