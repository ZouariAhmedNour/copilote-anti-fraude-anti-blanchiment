// src/utils/format.ts
//
// Formatteurs partages par tous les modules (behavior, investigations, ...).
//
// Why ici et pas dans un module : investigations a besoin des memes fonctions
// que behavior. Copier le fichier creerait deux verites qui divergeraient au
// premier correctif ; importer `@/modules/behavior/utils/format` depuis
// investigations inverserait la dependance (un module metier n'a pas a dependre
// d'un autre pour formater une date). On promeut donc en util partage.
//
// ATTENTION AUX FUSEAUX : le backend serialise des `LocalDateTime` Java, donc
// des chaines SANS fuseau ("2026-08-30T22:14:03"). `new Date(...)` les
// interprete comme de l'heure LOCALE du navigateur. C'est correct tant que
// l'API et le poste de l'analyste sont sur le meme fuseau (Africa/Tunis). Le
// jour ou l'API tourne en UTC, tous les horaires affiches decaleront d'une
// heure : il faudra alors passer le backend en `OffsetDateTime`, pas bricoler
// ici.

const LOCALE = 'fr-FR'

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** « il y a 3 j » — utilise pour l'anciennete d'un profil. */
export function formatRelativeDays(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000)
  if (days <= 0) return "aujourd'hui"
  if (days === 1) return 'hier'
  return `il y a ${days} j`
}

/**
 * Anciennete a la minute pres : « il y a 12 min », « il y a 5 h », « il y a 3 j ».
 *
 * Why en plus de `formatRelativeDays` : un dossier d'investigation ouvert il y a
 * 40 minutes affiche "aujourd'hui" avec l'autre fonction, ce qui ne dit rien de
 * l'urgence. Ici la granularite descend a la minute.
 */
export function formatElapsed(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const minutes = Math.floor((Date.now() - d.getTime()) / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  return `il y a ${days} j`
}

/**
 * Duree entre deux instants : « 4 j 3 h », « 45 min ».
 *
 * Sert a la fenetre d'activite d'un dossier (premiere -> derniere alerte). Cinq
 * virements en 12 minutes et cinq virements etales sur trois semaines ne se
 * lisent pas du tout pareil pour un analyste.
 */
export function formatSpan(
  fromIso: string | null | undefined,
  toIso: string | null | undefined,
): string {
  if (!fromIso || !toIso) return '—'
  const from = new Date(fromIso)
  const to = new Date(toIso)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return '—'

  const minutes = Math.max(0, Math.round((to.getTime() - from.getTime()) / 60_000))
  if (minutes < 60) return `${minutes} min`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    const rest = minutes % 60
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
  }

  const days = Math.floor(hours / 24)
  const restHours = hours % 24
  return restHours === 0 ? `${days} j` : `${days} j ${restHours} h`
}

export function formatNumber(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return value.toLocaleString(LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

/** Entier sans decimale : compteurs de transactions, de beneficiaires, etc. */
export function formatInt(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return Math.round(value).toLocaleString(LOCALE)
}

/** Montants en dinar tunisien, la devise par defaut du backend. */
export function formatAmount(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `${value.toLocaleString(LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} TND`
}

/**
 * Montant avec la devise portee par la donnee (`AccountCurrency` du backend).
 *
 * Why : les transactions d'un dossier peuvent etre en EUR ou USD. `formatAmount`
 * collerait « TND » a cote d'un montant en euros, ce qui est faux et dangereux
 * dans un dossier LCB-FT. Ici la devise vient du DTO, avec TND en secours quand
 * le champ est absent.
 */
export function formatMoney(
  value: number | null | undefined,
  currency?: string | null,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const amount = value.toLocaleString(LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${amount} ${currency ?? 'TND'}`
}

/** Le backend renvoie des parts en 0..1 ; on affiche des pourcentages. */
export function formatShare(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(digits)} %`
}

/** Ratio d'ecart d'un signal : 3.4 -> « ×3,4 ». */
export function formatRatio(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `×${value.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}`
}

export function formatHour(hourOfDay: number): string {
  const h = String(hourOfDay).padStart(2, '0')
  return `${h}:00`
}

/*
 * Note : ce fichier se terminait par `export * from '@/utils/format'`, c'est-a-dire
 * un re-export de lui-meme. C'est l'en-tete du shim
 * `src/modules/behavior/utils/format.ts` recopie ici par erreur lors de la
 * promotion en util partage. Supprime : un module qui s'importe lui-meme est au
 * mieux inutile, au pire une dependance circulaire que le bundler de production
 * resoudra differemment du serveur de dev.
 */