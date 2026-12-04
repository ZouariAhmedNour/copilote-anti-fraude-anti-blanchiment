// src/modules/investigations/utils/copilotTurns.ts
import type { CopilotMessageDto } from '../types'

/**
 * Un echange complet : la question, les outils appeles, la reponse.
 *
 * `answers` est un TABLEAU alors qu'un tour n'en produit normalement qu'une.
 * Why: le regroupement ne doit rien perdre. Si une anomalie serveur ecrivait
 * deux lignes ASSISTANT pour un meme tour, un champ unique en jetterait une
 * silencieusement — exactement le genre de perte qu'on ne remarque jamais.
 */
export interface CopilotTurnGroup {
  key: string
  question: CopilotMessageDto | null
  tools: CopilotMessageDto[]
  answers: CopilotMessageDto[]
}

/**
 * Regroupe les lignes de conversation en tours.
 *
 * <h3>Pourquoi on NE regroupe PAS par `turnIndex`</h3>
 * Le backend calcule `turnIndex` avec un `max + 1` non synchronise : deux
 * questions posees en meme temps sur le meme dossier peuvent recevoir le meme
 * numero. Le compteur est assume comme un indice d'affichage, pas comme une cle
 * — c'est l'`id` (une sequence) qui porte l'ordre. Un `groupBy(turnIndex)`
 * fusionnerait donc deux echanges concurrents en un seul bloc incoherent :
 * deux questions, une reponse visible, l'autre perdue au milieu.
 *
 * <h3>La regle retenue</h3>
 * On parcourt les lignes dans l'ordre recu (le backend les trie par `id`
 * croissant) et on ouvre un nouveau groupe a chaque ligne USER. Les lignes TOOL
 * et ASSISTANT rejoignent le groupe courant. Cette regle ne s'appuie que sur
 * l'ordre, qui est garanti, et elle reste correcte meme si `turnIndex` est nul
 * ou duplique.
 *
 * <h3>Lignes orphelines</h3>
 * Une reponse sans question la precedant (historique tronque par un reset
 * partiel, ligne inseree hors du chemin normal) ouvre un groupe a
 * `question: null` plutot que d'etre ignoree. Une trace d'audit qui masque ce
 * qu'elle ne comprend pas ne vaut rien.
 */
export function groupCopilotTurns(messages: CopilotMessageDto[]): CopilotTurnGroup[] {
  const groups: CopilotTurnGroup[] = []
  let current: CopilotTurnGroup | null = null

  const open = (question: CopilotMessageDto | null, seed: CopilotMessageDto): CopilotTurnGroup => {
    const group: CopilotTurnGroup = {
      key: `turn-${seed.id}`,
      question,
      tools: [],
      answers: [],
    }
    groups.push(group)
    return group
  }

  for (const message of messages) {
    // Le prompt systeme n'est jamais persiste ; ce filtre est une ceinture de
    // securite pour que rien d'interne n'apparaisse si cela changeait un jour.
    if (message.role === 'SYSTEM') continue

    if (message.role === 'USER') {
      current = open(message, message)
      continue
    }

    if (current === null) {
      current = open(null, message)
    }

    if (message.role === 'TOOL') current.tools.push(message)
    else current.answers.push(message)
  }

  return groups
}

/**
 * Libelles lisibles des outils.
 *
 * Volontairement PARTIEL : un outil ajoute cote backend et absent de cette table
 * s'affiche sous son nom technique (voir {@link copilotToolLabel}) au lieu d'etre
 * masque. Le panneau reste donc honnete sur ce que le copilote a consulte, meme
 * en retard d'une livraison backend.
 */
export const COPILOT_TOOL_LABELS: Record<string, string> = {
  get_case_summary: 'Synthèse du dossier',
  list_case_alerts: 'Alertes rattachées',
  get_transaction_details: 'Détail d’une transaction',
  get_transaction_risk_factors: 'Facteurs de risque',
  get_client_behavior_profile: 'Profil comportemental du client',
}

/** Ce que chaque outil lit — affiche quand la conversation est vide. */
export const COPILOT_TOOL_HINTS: Record<string, string> = {
  get_case_summary: 'Statut, priorité, montants, score maximum du dossier.',
  list_case_alerts: 'Alertes du dossier avec leur verdict et leur niveau de risque.',
  get_transaction_details: 'Montant, date, pays et bénéficiaire d’une transaction du dossier.',
  get_transaction_risk_factors: 'Facteurs retenus par le moteur de règles pour une transaction.',
  get_client_behavior_profile: 'Pays, bénéficiaires et créneaux habituels du client.',
}

export function copilotToolLabel(toolName: string | null | undefined): string {
  if (!toolName) return 'Outil inconnu'
  return COPILOT_TOOL_LABELS[toolName] ?? toolName
}

export function copilotToolHint(toolName: string | null | undefined): string | null {
  if (!toolName) return null
  return COPILOT_TOOL_HINTS[toolName] ?? null
}

/**
 * Un resultat d'outil en echec.
 *
 * Le backend ne persiste pas de drapeau d'echec sur la ligne TOOL : il ecrit le
 * message d'erreur dans `content`, precisement pour que le modele puisse le lire
 * et se corriger au tour suivant. On reconnait donc l'echec par le prefixe que
 * `dispatch(...)` produit — « Erreur : ... » ou « Erreur interne ... ».
 *
 * Heuristique assumee, et c'est le bon compromis ici : se tromper affiche un
 * resultat en orange au lieu de gris, ce qui n'induit personne en erreur
 * puisque le texte complet est deplie juste a cote. Ajouter une colonne en base
 * pour ce seul detail d'affichage coûterait une migration.
 */
export function isFailedToolResult(content: string | null | undefined): boolean {
  if (!content) return false
  return content.trimStart().toLowerCase().startsWith('erreur')
}

/**
 * Questions proposees a l'analyste sur un dossier vierge.
 *
 * Why: face a un champ libre, la premiere question est toujours la plus dure a
 * ecrire, et une question mal cadree fait tourner le modele pour rien — donc des
 * tokens factures. Ces amorces orientent vers ce que les outils savent
 * reellement repondre.
 */
export const COPILOT_SUGGESTIONS: string[] = [
  'Résume ce dossier et dis-moi par quelle alerte commencer.',
  'Quelles transactions présentent le risque le plus élevé, et pourquoi ?',
  'Ce comportement est-il inhabituel pour ce client ?',
  'Quels éléments manquent pour trancher entre fraude et faux positif ?',
]
