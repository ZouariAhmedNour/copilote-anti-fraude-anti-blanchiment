// ─── Statut d'un dossier ─────────────────────────────────────────────────────
export const InvestigationStatus = {
  OPEN: 'OPEN',
  IN_REVIEW: 'IN_REVIEW',
  ESCALATED: 'ESCALATED',
  CLOSED_CONFIRMED: 'CLOSED_CONFIRMED',
  CLOSED_DISMISSED: 'CLOSED_DISMISSED',
} as const
export type InvestigationStatus = (typeof InvestigationStatus)[keyof typeof InvestigationStatus]

/**
 * Statuts « vivants ».
 *
 * ATTENTION : c'est une copie assumee du predicat de l'index unique partiel
 * `uq_investigation_case_open_client ... WHERE status IN ('OPEN','IN_REVIEW','ESCALATED')`.
 * C'est cet index qui garantit un seul dossier vivant par client. Si le backend
 * ajoute un statut vivant (par exemple 'WAITING_CLIENT'), il faut le declarer
 * ICI aussi, sinon la file d'attente du front masquera silencieusement des
 * dossiers que le serveur considere ouverts.
 */
export const LIVE_CASE_STATUSES: InvestigationStatus[] = [
  InvestigationStatus.OPEN,
  InvestigationStatus.IN_REVIEW,
  InvestigationStatus.ESCALATED,
]

export const CLOSED_CASE_STATUSES: InvestigationStatus[] = [
  InvestigationStatus.CLOSED_CONFIRMED,
  InvestigationStatus.CLOSED_DISMISSED,
]

export function isLiveCaseStatus(status: InvestigationStatus): boolean {
  return LIVE_CASE_STATUSES.includes(status)
}

export function isClosedCaseStatus(status: InvestigationStatus): boolean {
  return CLOSED_CASE_STATUSES.includes(status)
}

/**
 * Une cloture exige une resolution.
 *
 * Cote backend c'est `investigation.require-resolution-on-close` (true par
 * defaut) : sans texte, le service leve une `BusinessRuleException` -> 400. On
 * bloque donc le bouton en amont plutot que d'aller chercher l'erreur.
 */
export function requiresResolution(target: InvestigationStatus): boolean {
  return isClosedCaseStatus(target)
}

// ─── Priorite d'un dossier ───────────────────────────────────────────────────
export const InvestigationPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const
export type InvestigationPriority = (typeof InvestigationPriority)[keyof typeof InvestigationPriority]

// ─── Verdict pose sur une alerte du dossier ──────────────────────────────────
export const AlertVerdict = {
  PENDING: 'PENDING',
  CONFIRMED_FRAUD: 'CONFIRMED_FRAUD',
  FALSE_POSITIVE: 'FALSE_POSITIVE',
  INCONCLUSIVE: 'INCONCLUSIVE',
} as const
export type AlertVerdict = (typeof AlertVerdict)[keyof typeof AlertVerdict]

/** Les trois verdicts qui qualifient reellement une alerte (PENDING = a faire). */
export const QUALIFIED_VERDICTS: AlertVerdict[] = [
  AlertVerdict.CONFIRMED_FRAUD,
  AlertVerdict.FALSE_POSITIVE,
  AlertVerdict.INCONCLUSIVE,
]

export function isQualifiedVerdict(verdict: AlertVerdict): boolean {
  return verdict !== AlertVerdict.PENDING
}

// ─── Niveau de risque (module risk) ──────────────────────────────────────────
/**
 * Duplique volontairement l'enum `RiskLevel` du module risk backend. Quand le
 * front du module risk existera, ce type devra demenager chez lui et etre
 * importe ici — pas recopie une troisieme fois.
 */
export const RiskLevel = {
  NORMAL: 'NORMAL',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const
export type RiskLevel = (typeof RiskLevel)[keyof typeof RiskLevel]

// ─── Reponses ────────────────────────────────────────────────────────────────

/** Une ligne de la file d'attente. Pas d'alertes detaillees : c'est le resume. */
export interface InvestigationCaseSummaryDto {
  id: number
  /** Reference lisible du dossier : « INV-2026-000042 ». */
  reference: string
  /**
   * Le dossier ne porte QUE l'id du client, jamais son nom.
   *
   * Why: barriere anti-PII assumee cote backend (`Long clientId` au lieu d'un
   * `@ManyToOne Client`), pour que rien de nominatif ne puisse fuir vers le LLM
   * depuis l'agregat investigation. Le nom se recupere separement via le module
   * clients, cote navigateur seulement.
   */
  clientId: number
  status: InvestigationStatus
  /** Libelle serveur, en ASCII sans accents. On prefere nos propres libelles. */
  statusLabel: string | null
  priority: InvestigationPriority
  priorityLabel: string | null
  /** Titre pseudonymise genere par le backend : « Client #4 - activite suspecte du ... ». */
  title: string | null
  /** Compteur denormalise, RECALCULE par le backend (jamais incremente). */
  alertCount: number
  totalAmount: number | null
  maxRiskScore: number | null
  maxRiskLevel: RiskLevel | null
  maxRiskLevelLabel: string | null
  /** Bornes de la fenetre d'activite, tirees des DATES DE TRANSACTION. */
  firstAlertAt: string | null
  lastAlertAt: string | null
  /** `preferred_username` de l'analyste, ou null si personne n'a pris le dossier. */
  assignedTo: string | null
  openedAt: string
  updatedAt: string | null
}

/** Une alerte rattachee au dossier, jointe a sa transaction et son beneficiaire. */
export interface CaseAlertResponseDto {
  /**
   * Id de la LIAISON dossier<->alerte, pas de l'alerte.
   *
   * C'est cet id qu'attend `PATCH /cases/{caseId}/alerts/{linkId}/verdict`.
   * Envoyer `alertId` ou `transactionId` a la place donne un 404.
   */
  id: number
  /**
   * Id dans le module alerte du collegue. `null` tant que ce module n'existe
   * pas : l'adaptateur provisoire n'a pas d'alerte a designer, seule la
   * transaction est un point d'ancrage durable.
   */
  alertId: number | null
  transactionId: number
  transactionReference: string | null
  riskScore: number | null
  riskLevel: RiskLevel | null
  riskLevelLabel: string | null
  /** Phrase produite par le moteur de regles, deja lisible. */
  alertReason: string | null
  amount: number | null
  /** `AccountCurrency` cote backend. Type `string` volontairement : le front ne
   *  doit pas casser si une devise est ajoutee en base. */
  currency: string | null
  transactionDate: string | null
  /**
   * Texte libre saisi par le donneur d'ordre — donc controle par l'attaquant.
   * Affichable a l'analyste, mais c'est exactement le champ derriere lequel se
   * cache le risque d'injection de prompt : il reste derriere une propriete a
   * `false` cote copilote.
   */
  motif: string | null
  newBeneficiary: boolean | null
  newCountry: boolean | null
  beneficiaryId: number | null
  /**
   * Nom du beneficiaire : renvoye a l'analyste EN CLAIR, volontairement.
   * La pseudonymisation est une condition de sortie vers le LLM, pas une regle
   * interne. Le RIB, lui, est omis partout dans la vue dossier.
   */
  beneficiaryName: string | null
  beneficiaryCountry: string | null
  verdict: AlertVerdict
  verdictLabel: string | null
  verdictNote: string | null
  verdictBy: string | null
  verdictAt: string | null
  linkedAt: string | null
}

/** Repartition des verdicts du dossier, calculee par le backend. */
export interface VerdictCountDto {
  verdict: AlertVerdict
  verdictLabel: string | null
  total: number
}

/** Le dossier complet : le resume + les alertes + la synthese des verdicts. */
export interface InvestigationCaseResponseDto extends InvestigationCaseSummaryDto {
  resolution: string | null
  closedAt: string | null
  alerts: CaseAlertResponseDto[]
  verdictCounts: VerdictCountDto[]
  /**
   * Nombre de messages du copilote deja echanges sur ce dossier.
   * Vaut 0 tant que les lots backend 4 a 6 (client Groq, outils, boucle de tool
   * calling) ne sont pas livres. Le champ est deja la, l'ecran s'en servira.
   */
  copilotMessageCount: number | null
}

// ─── Requetes ────────────────────────────────────────────────────────────────

/** `assignee` = un `preferred_username`, JAMAIS un email (voir AuthUser.username). */
export interface CaseAssignRequestDto {
  assignee: string
}

export interface CaseStatusUpdateRequestDto {
  status: InvestigationStatus
  /** Obligatoire pour les deux statuts de cloture, ignore sinon. Max 1000 car. */
  resolution?: string | null
}

export interface AlertVerdictRequestDto {
  verdict: AlertVerdict
  /** Max 1000 caracteres cote backend (`@Size`). */
  note?: string | null
}

// ─── Scan manuel d'un client (chemin provisoire) ──────────────────────────────

/**
 * Requete de `POST /v1/investigation/cases/clients/{clientId}/scan`.
 *
 * `reason` est obligatoire cote backend (`@NotBlank`, max 300). Ce n'est pas une
 * formalite : le motif est recopie dans le champ `alertReason` des liaisons
 * creees, prefixe `[SCAN MANUEL par ...]`. Il survit donc dans le dossier et
 * c'est ce qui permettra, plus tard, de distinguer une detection automatique
 * d'une recherche declenchee a la main.
 *
 * Les deux autres champs sont facultatifs : omis, le serveur applique
 * `investigation.manual-scan-max-transactions` (100) et
 * `investigation.manual-scan-min-risk-level` (HIGH). Ne PAS recopier ces
 * valeurs par defaut ici — elles sont configurables par profil cote serveur, et
 * une copie front finirait par mentir.
 */
export interface ManualScanRequestDto {
  /** Max 300 caracteres. Obligatoire. */
  reason: string
  /**
   * Transactions les plus recentes a examiner. Une valeur superieure au plafond
   * serveur est RAMENEE a ce plafond sans erreur : inutile de le connaitre pour
   * emettre une requete valide.
   */
  maxTransactions?: number | null
  /** Gravite minimale retenue, en plus des alertes effectivement declenchees. */
  minRiskLevel?: RiskLevel | null
}

/** Sort d'UNE transaction passee au scan, retenue ou non. */
export interface ScannedTransactionDto {
  transactionId: number
  transactionReference: string | null
  riskScore: number | null
  riskLevel: RiskLevel | null
  alertTriggered: boolean | null
  /**
   * `false` quand le moteur n'a pas pu juger, faute de baseline comportementale.
   *
   * A ne pas confondre avec un score bas concluant : ici le moteur n'a pas dit
   * « cette operation est normale », il a dit « je ne peux pas me prononcer ».
   * A afficher differemment, sinon l'analyste lit un quitus dans un score de 10.
   */
  conclusive: boolean | null
  retained: boolean | null
  /** La transaction figurait DEJA dans un dossier avant ce scan. */
  alreadyLinked: boolean | null
  /** Phrase serveur expliquant la retenue ou l'ecartement. Affichable telle quelle. */
  outcome: string | null
}

/**
 * Compte rendu d'un scan.
 *
 * Ce n'est PAS le dossier : `caseId` sert a enchainer sur
 * `GET /cases/{caseId}`. Les deux vues repondent a deux questions distinctes
 * — « qu'a fait mon scan ? » et « a quoi ressemble le dossier ? » — et fondre
 * la premiere dans la seconde ferait disparaitre le detail des transactions
 * ecartees, qui est justement ce qui permet de decider s'il faut relancer avec
 * un seuil plus bas.
 */
export interface ManualScanResponseDto {
  caseId: number
  caseReference: string | null
  clientId: number
  /**
   * Le dossier a-t-il ete ouvert par ce scan ?
   *
   * Calcule cote serveur en constatant l'absence de dossier vivant AVANT la
   * boucle, et non d'apres le resultat du rattachement : pendant le scan, le
   * listener automatique peut ouvrir le dossier en premier.
   */
  caseCreated: boolean | null
  transactionsExamined: number | null
  transactionsRetained: number | null
  alreadyLinked: number | null
  newlyLinked: number | null
  /**
   * Le plafond a tronque l'examen : le client a plus de transactions que le scan
   * n'en a lues. A AFFICHER — sans ca, un scan plafonne a 100 sur un client qui
   * en a 3000 laisse croire a un examen exhaustif.
   */
  truncated: boolean | null
  clientTransactionCount: number | null
  durationMs: number | null
  /** Resume serveur, affichable tel quel. */
  summary: string | null
  /** Sort de chaque transaction examinee, la plus risquee d'abord. */
  transactions: ScannedTransactionDto[]
}

/**
 * Le scan a tourne mais n'a rien retenu.
 *
 * Le backend repond 400 avec un message qui commence par « Aucune transaction
 * suspecte parmi les N examinees ». Ce n'est PAS une panne : c'est un resultat
 * negatif, le cas le plus courant sur un client sain. Il doit s'afficher comme
 * une information neutre, pas comme une banniere d'erreur rouge.
 *
 * Reconnaissance par le TEXTE du message, faute de code d'erreur applicatif :
 * `ErrorResponse` ne porte que `status`, `message` et `path`. C'est fragile — si
 * tu reformules le message cote serveur, adapte cette fonction. La bonne
 * correction a terme est un champ `code` dans `ErrorResponse`, cote backend.
 */
export function isEmptyScanResult(message: string | null | undefined): boolean {
  if (!message) return false
  return message.toLowerCase().includes('aucune transaction suspecte')
}

/* ==========================================================================
 * Copilote
 * ========================================================================== */

/**
 * Role d'une ligne de conversation.
 *
 * `TOOL` est un role a part entiere et non un detail d'implementation masque :
 * ces lignes portent le resultat BRUT de chaque outil appele, c'est-a-dire la
 * piece justificative de la reponse du modele. Un analyste qui doute d'un chiffre
 * doit pouvoir deplier la donnee que le copilote avait sous les yeux.
 *
 * `SYSTEM` existe cote backend mais n'est jamais persiste : le prompt systeme est
 * reconstruit a chaque appel. Il est declare ici pour que le type couvre l'enum
 * serveur, pas parce que le front en verra.
 */
export type CopilotRole = 'SYSTEM' | 'USER' | 'ASSISTANT' | 'TOOL'

/** Une ligne de la conversation copilote. */
export interface CopilotMessageDto {
  id: number
  role: CopilotRole
  /** Pour une ligne TOOL, le resultat brut renvoye par l'outil. */
  content: string | null
  /**
   * Numero du tour. Toutes les lignes d'un meme echange question / outils /
   * reponse portent NORMALEMENT la meme valeur.
   *
   * ATTENTION : ce n'est PAS une cle, et il ne faut pas grouper dessus. Le
   * backend le calcule par un `max + 1` non synchronise, donc deux questions
   * posees simultanement sur le meme dossier peuvent partager le meme numero ;
   * grouper par `turnIndex` fusionnerait alors deux echanges distincts en un
   * bloc incoherent. Il peut aussi etre nul sur d'anciennes lignes. L'ordre
   * reel est porte par `id` (une sequence), et le decoupage en tours se fait
   * sur les frontieres USER — voir `utils/copilotTurns.ts`.
   */
  turnIndex: number | null
  /** Renseigne uniquement sur les lignes TOOL. */
  toolName: string | null
  /** Arguments JSON produits par le modele. Lignes TOOL uniquement. */
  toolArguments: string | null
  /** Auteur de la question. Lignes USER uniquement. */
  author: string | null
  model: string | null
  promptTokens: number | null
  completionTokens: number | null
  latencyMs: number | null
  /** `length` signale une reponse coupee par le plafond de tokens. */
  finishReason: string | null
  createdAt: string | null
}

/** Reponse a une question, avec les lignes fraichement persistees. */
export interface CopilotAnswerResponseDto {
  caseId: number
  turnIndex: number | null
  answer: string
  /** Les lignes de ce tour : la question, les appels d'outils, puis la reponse. */
  messages: CopilotMessageDto[]
  toolsUsed: string[]
  model: string | null
  promptTokens: number | null
  completionTokens: number | null
  latencyMs: number | null
  rounds: number | null
  /** Reponse coupee par le plafond de tokens : a signaler comme incomplete. */
  truncated: boolean | null
}

/**
 * Etat du copilote sur un dossier.
 *
 * `available: false` signifie qu'aucune cle d'API n'est configuree ou que le
 * copilote est desactive — pas qu'une panne est en cours. Le front doit alors
 * desactiver la saisie plutot que d'envoyer une question vouee au 503.
 */
export interface CopilotStatusResponseDto {
  available: boolean | null
  /** Null quand le copilote est indisponible. Aucun secret ne transite ici. */
  model: string | null
  tools: string[]
  maxQuestionLength: number | null
  messageCount: number | null
}

export interface CopilotAskRequestDto {
  question: string
}

/** Longueur de repli si le serveur ne renvoie pas `maxQuestionLength`. */
export const COPILOT_QUESTION_FALLBACK_MAX = 2000

/**
 * La reponse a-t-elle ete coupee par le plafond de tokens ?
 *
 * Accepte les deux signaux que le backend expose : `truncated` sur la reponse a
 * une question, et `finishReason` sur une ligne relue depuis l'historique — ou
 * `truncated` n'est pas persiste.
 */
export function isTruncatedAnswer(
  input: { truncated?: boolean | null; finishReason?: string | null } | null | undefined,
): boolean {
  if (!input) return false
  if (input.truncated === true) return true
  return input.finishReason === 'length'
}
