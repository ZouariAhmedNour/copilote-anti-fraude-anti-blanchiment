// src/utils/httpError.ts

/**
 * Extrait le code HTTP d'une erreur de mutation/query sans importer axios.
 *
 * Why: on veut distinguer un 403 (« action reservee a ADMIN ») d'un 500 ou d'une
 * coupure reseau, mais React Query type ses erreurs en `unknown`. Le duck-typing
 * evite d'importer `AxiosError` et donc de coupler ce module a la lib HTTP :
 * si un jour @/api/client passe a fetch, ce fichier continue de fonctionner.
 */
export function httpStatus(error: unknown): number | null {
  const status = (error as { response?: { status?: unknown } } | null | undefined)?.response?.status
  return typeof status === 'number' ? status : null
}

/** Message lisible pour l'analyste, avec un cas dedie par code frequent. */
export function httpMessage(error: unknown, fallback = 'Une erreur est survenue.'): string {
  const status = httpStatus(error)
  if (status === 401) return 'Session expirée. Reconnecte-toi pour continuer.'
  if (status === 403) return "Tu n'as pas les droits nécessaires pour cette action."
  if (status === 404) return 'Ressource introuvable.'
  if (status !== null && status >= 500) return 'Le serveur a rencontré une erreur. Réessaie dans un instant.'

  const message = (error as { message?: unknown } | null | undefined)?.message
  return typeof message === 'string' && message.length > 0 ? message : fallback
}

/**
 * Corps d'erreur du backend (`ErrorResponse` de `GlobalExceptionHandler`) :
 * { timestamp, status, error, message, path, fieldErrors }.
 * Duck-type volontaire : ce fichier ne doit dependre d'aucun module.
 */
function errorPayload(error: unknown): { message?: unknown; fieldErrors?: unknown } | null {
  const data = (error as { response?: { data?: unknown } } | null | undefined)?.response?.data
  return data && typeof data === 'object' ? (data as { message?: unknown; fieldErrors?: unknown }) : null
}

/**
 * Message du SERVEUR en priorite, phrase generique en secours.
 *
 * Why: sur une regle metier violee, le backend explique precisement quoi —
 * « Une resolution est obligatoire pour cloturer un dossier », « Le client a
 * deja un dossier ouvert ». Ce texte vaut infiniment mieux que notre
 * « Une erreur est survenue ». Depuis l'ajout du handler
 * `@ExceptionHandler(BusinessRuleException.class)` dans `GlobalExceptionHandler`,
 * ces cas remontent bien en 400 avec un `message` exploitable (avant, le
 * fourre-tout `Exception.class` les transformait en 500 « An unexpected error
 * occurred », qui n'apprenait rien a personne).
 *
 * 401 et 403 restent sur nos phrases : Spring Security renvoie un corps vide ou
 * un message technique en anglais sur ces deux codes.
 */
export function apiMessage(error: unknown, fallback = 'Une erreur est survenue.'): string {
  const status = httpStatus(error)
  if (status === 401 || status === 403) return httpMessage(error, fallback)

  const message = errorPayload(error)?.message
  if (typeof message === 'string' && message.trim().length > 0) return message.trim()

  return httpMessage(error, fallback)
}

/** Erreurs de validation champ par champ (`@Valid` cote backend), si presentes. */
export function fieldErrors(error: unknown): Record<string, string> | null {
  const raw = errorPayload(error)?.fieldErrors
  if (!raw || typeof raw !== 'object') return null
  const entries = Object.entries(raw as Record<string, unknown>).filter(
    ([, value]) => typeof value === 'string',
  ) as [string, string][]
  return entries.length > 0 ? Object.fromEntries(entries) : null
}

/*
 * Note : ce fichier se re-exportait lui-meme (`export * from '@/utils/httpError'`)
 * en fin de fichier. C'etait l'en-tete du shim `src/modules/behavior/utils/httpError.ts`
 * recopie ici par erreur lors de la promotion du module en util partage. Ligne
 * supprimee : un module qui s'importe lui-meme est au mieux inutile, au pire une
 * dependance circulaire que le bundler resoudra differemment du serveur de dev.
 */