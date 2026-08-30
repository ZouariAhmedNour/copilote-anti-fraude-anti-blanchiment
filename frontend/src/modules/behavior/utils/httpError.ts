// src/modules/behavior/utils/httpError.ts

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