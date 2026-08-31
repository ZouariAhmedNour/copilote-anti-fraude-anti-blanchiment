// src/modules/behavior/types/index.ts

/** Miroir de com.copilote.antifraud.backend.behavior.enums.BehaviorStatus (5 valeurs). */
export type BehaviorStatus =
  | 'INSUFFICIENT_DATA'
  | 'STABLE'
  | 'CHANGING'
  | 'UNUSUAL'
  | 'HIGH_RISK'

/**
 * Miroir de DeviationType. TROIS valeurs ont ete renommees par le refactor v2
 * du backend :
 *   AMOUNT_SPIKE    -> AMOUNT_ANOMALY
 *   VELOCITY_SPIKE  -> FREQUENCY_ANOMALY
 *   VOLUME_SPIKE    -> BURST_ACTIVITY
 *
 * Why: Jackson serialise l'enum par son NOM. Une valeur inconnue du front
 * traverse donc le JSON telle quelle sans lever d'erreur — l'ecran affichait
 * silencieusement des cartes sans libelle. C'est pour ce genre de derive que
 * `utils/severity.ts` garde des accesseurs tolerants.
 */
export type DeviationType =
  | 'AMOUNT_ANOMALY'
  | 'NEW_COUNTRY'
  | 'NEW_BENEFICIARY'
  | 'UNUSUAL_HOUR'
  | 'FREQUENCY_ANOMALY'
  | 'BURST_ACTIVITY'

export type DeviationSeverity = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

/**
 * Socle commun aux trois tables d'habitudes.
 *
 * `distinctDays` est LA colonne anti-rafale : cinq virements passes la meme nuit
 * comptent cinq occurrences mais UN seul jour distinct. Le seuil de maturation
 * n'est pas franchi, la valeur n'est donc pas retenue comme habitude. C'est ce
 * qui empeche une attaque de se declarer elle-meme habituelle.
 *
 * `usual` peut valoir false : une valeur vue dans la baseline mais pas encore
 * maturee est renvoyee avec usual = false. A ne pas afficher comme une habitude
 * etablie.
 *
 * A noter : les valeurs de la ZONE RECENTE (les 7 derniers jours par defaut)
 * sont totalement absentes de ces listes, pas presentes avec usual = false.
 */
export interface UsualHabitBase {
  occurrenceCount: number
  distinctDays: number
  share: number | null
  usual: boolean | null
  firstSeen: string | null
  lastSeen: string | null
}

/** `country` remplace l'ancien `countryCode` : le backend stocke le nom du pays. */
export interface UsualCountryDto extends UsualHabitBase {
  country: string
}

export interface UsualBeneficiaryDto extends UsualHabitBase {
  beneficiaryId: number
  beneficiaryName: string | null
  totalAmount: number | null
}

/** `hour` remplace l'ancien `hourOfDay` (0..23). */
export interface UsualHourDto extends UsualHabitBase {
  hour: number
}

/**
 * Profil comportemental d'un client.
 *
 * Tous les champs numeriques sont nullables cote backend (BigDecimal / Integer)
 * et le sont donc ici : un profil INSUFFICIENT_DATA existe en base avec la
 * quasi-totalite de ses statistiques a NULL. Les formateurs de `utils/format.ts`
 * acceptent tous `null | undefined` et rendent « — ».
 *
 * DEUX FENETRES A NE PAS CONFONDRE :
 *   windowStart / windowEnd     = la fenetre complete lue (window-days)
 *   baselineStart / baselineEnd = la partie qui a REELLEMENT servi de reference,
 *                                 amputee des `maturityDays` derniers jours
 *
 * `sampleSize` est le nombre de transactions de la BASELINE — c'est lui qui
 * decide si le profil est exploitable, pas `transactionCount` qui compte toute
 * la fenetre.
 */
export interface BehaviorProfileResponseDto {
  id: number
  clientId: number
  behaviorStatus: BehaviorStatus

  // Statistiques de montant
  averageAmount: number | null
  medianAmount: number | null
  standardDeviation: number | null
  /** Ecart absolu median : dispersion robuste, insensible aux valeurs extremes. */
  madAmount: number | null
  minAmount: number | null
  maxAmount: number | null
  percentile95: number | null
  percentile99: number | null
  totalAmount: number | null
  coefficientVariation: number | null

  // Volumetrie et rythme
  transactionCount: number | null
  /** Nombre de transactions ramene a 30 jours (decimal, pas un entier). */
  transactionCountMonth: number | null
  avgIntervalHours: number | null
  maxDailyCount: number | null
  observedDays: number | null

  // Repartition
  distinctCountryCount: number | null
  distinctBeneficiaryCount: number | null
  nightShare: number | null
  weekendShare: number | null

  // Zone recente : ce qui est EXCLU de la baseline et juge contre elle
  recentTransactionCount: number | null
  recentAverageAmount: number | null
  recentMaxAmount: number | null
  recentMaxDeviationScore: number | null
  recentTopTransactionId: number | null

  // Bornes de calcul
  windowDays: number | null
  maturityDays: number | null
  windowStart: string | null
  windowEnd: string | null
  baselineStart: string | null
  baselineEnd: string | null
  sampleSize: number | null
  baselineMature: boolean | null

  lastUpdated: string | null

  usualCountries: UsualCountryDto[]
  usualBeneficiaries: UsualBeneficiaryDto[]
  usualHours: UsualHourDto[]
}

/**
 * Corps optionnel du recalcul.
 *
 * Les deux champs ont change de nom ET de sens : on ne parametre plus une duree
 * de recul et un minimum de transactions, mais la largeur de la fenetre et
 * celle de la zone recente exclue de la baseline. Contrainte backend :
 * `0 <= maturityDays < windowDays`.
 */
export interface ProfileRebuildRequestDto {
  windowDays?: number
  maturityDays?: number
}

/**
 * Un ecart detecte. `message` remplace l'ancien `description`.
 *
 * `score` est le poids du signal AVANT agregation (0..100) ; `evidence` porte le
 * detail chiffre calcule par le backend, utile en info-bulle.
 */
export interface BehaviorSignalDto {
  type: DeviationType
  severity: DeviationSeverity
  score: number | null
  message: string
  observedValue: number | null
  expectedValue: number | null
  deviationRatio: number | null
  evidence: string | null
}

/**
 * Analyse d'ecart d'une transaction.
 *
 * `profileAvailable` EST le point important : quand la baseline est absente ou
 * trop courte, le backend repond 200 avec profileAvailable = false et un
 * `unavailableReason` lisible. Une baseline vide n'est pas une erreur
 * technique, c'est un resultat. Un 404 (ou un 500, voir plus bas) signifie que
 * la TRANSACTION est introuvable — pas la meme chose du tout.
 *
 * `behaviorStatus` est null quand aucun profil n'existe encore : toujours
 * verifier avant de le passer a un badge.
 */
export interface BehaviorAnalysisResponseDto {
  transactionId: number
  clientId: number
  profileAvailable: boolean
  behaviorStatus: BehaviorStatus | null
  deviationScore: number | null
  severity: DeviationSeverity
  signals: BehaviorSignalDto[]
  baselineStart: string | null
  baselineEnd: string | null
  baselineSampleSize: number | null
  /** true = la transaction analysee fait elle-meme partie de la reference. */
  transactionInBaseline: boolean
  unavailableReason: string | null
  analyzedAt: string | null
}

/** GET /v1/behavior/profiles/stats/status — compteurs globaux par statut. */
export interface BehaviorStatusCountDto {
  status: BehaviorStatus
  total: number
}

/**
 * Vue MINIMALE d'un client, propre au module behavior.
 *
 * Why: le module `clients` (tenu par un collegue) declare aujourd'hui DEUX
 * `ClientResponseDto` incompatibles — un dans `api/clients.api.ts` (champs
 * majoritairement optionnels, c'est celui que renvoient reellement les hooks)
 * et un dans `types/index.ts` (tous les champs requis, `status: ClientStatus`).
 * Importer l'un ou l'autre nous rendait cassables a chaque refonte de son
 * module : c'est deja arrive deux fois (`fetchClients` -> `clientsApi`,
 * `useClientSearch` -> `useSearchClients`).
 *
 * How to apply: behavior ne declare que les champs qu'il AFFICHE. Les deux DTO
 * du module clients sont structurellement assignables a ce type, donc
 * `useClients(...).data.content` passe sans cast, quelle que soit la version
 * que le collegue garde au final.
 */
export interface BehaviorClientRef {
  id: number
  firstName: string
  lastName: string
  email?: string
  riskScore?: number | null
  status?: string | null
}
