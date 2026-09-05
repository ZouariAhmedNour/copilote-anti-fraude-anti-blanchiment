// src/modules/investigations/hooks/useCopilot.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { httpStatus } from '@/utils/httpError'
import {
  askCopilot,
  fetchCopilotMessages,
  fetchCopilotStatus,
  resetCopilotConversation,
} from '../api/copilotApi'
import type {
  CopilotAnswerResponseDto,
  CopilotMessageDto,
  CopilotStatusResponseDto,
} from '../types'
import { INVESTIGATION_KEYS } from './useInvestigationCases'

/** Reference stable : `?? []` fabriquerait un tableau neuf a chaque rendu. */
export const NO_COPILOT_MESSAGES: CopilotMessageDto[] = []

/**
 * L'etat du copilote ne bouge qu'au redemarrage du backend (cle d'API, modele).
 * Cinq minutes de fraicheur, et pas de refetch au focus : reinterroger cet
 * endpoint a chaque retour d'onglet serait du bruit pur.
 */
const STATUS_STALE_TIME = 5 * 60_000

/**
 * La conversation ne change que par l'action de l'utilisateur, dans cet onglet.
 * On la considere donc fraiche indefiniment et on l'actualise par ecriture
 * directe du cache apres une reponse — voir `useAskCopilot`.
 */
const MESSAGES_STALE_TIME = Infinity

/**
 * Un 403 ou un 404 ne se corrige pas en reessayant : l'un dit que le role n'a
 * pas le droit, l'autre que le dossier n'existe pas. Rejouer trois fois ne fait
 * que retarder l'affichage du message utile — et sur un 403, multiplie les
 * refus dans les journaux de securite du backend.
 *
 * `httpStatus` accepte `unknown` : c'est ce qui evite de caster l'erreur de
 * React Query vers une forme axios inventee sur place.
 */
function retryUnlessDefinitive(failureCount: number, error: unknown): boolean {
  const status = httpStatus(error)
  if (status === 403 || status === 404) return false
  return failureCount < 2
}

export function useCopilotStatus(caseId: number | null) {
  return useQuery<CopilotStatusResponseDto>({
    queryKey: INVESTIGATION_KEYS.copilotStatus(caseId ?? 0),
    queryFn: () => fetchCopilotStatus(caseId as number),
    enabled: caseId !== null && caseId > 0,
    staleTime: STATUS_STALE_TIME,
    refetchOnWindowFocus: false,
    retry: retryUnlessDefinitive,
  })
}

export function useCopilotMessages(caseId: number | null, options?: { enabled?: boolean }) {
  return useQuery<CopilotMessageDto[]>({
    queryKey: INVESTIGATION_KEYS.copilotMessages(caseId ?? 0),
    queryFn: () => fetchCopilotMessages(caseId as number),
    enabled: (options?.enabled ?? true) && caseId !== null && caseId > 0,
    staleTime: MESSAGES_STALE_TIME,
    refetchOnWindowFocus: false,
    retry: retryUnlessDefinitive,
  })
}

/**
 * Pose une question au copilote.
 *
 * <h3>Pourquoi on ECRIT dans le cache au lieu d'invalider</h3>
 * La reponse du backend contient deja les lignes persistees de ce tour
 * (`messages`). Les ajouter directement au cache affiche la reponse
 * instantanement. Un `invalidateQueries` sur la conversation declencherait un
 * second aller-retour reseau pour recuperer des lignes qu'on tient deja en main,
 * avec un moment de vide a l'ecran entre la fin de l'appel et l'arrivee du
 * refetch — juste apres une attente de plusieurs secondes, c'est exactement le
 * moment ou il ne faut pas faire clignoter la liste.
 *
 * <h3>Pas d'optimistic update</h3>
 * On n'ajoute pas la question au cache avant la reponse. Le backend ne persiste
 * RIEN si l'appel au modele echoue, precisement pour ne pas laisser de question
 * orpheline dans la conversation ; un affichage optimiste inventerait donc une
 * ligne que le serveur n'a pas ecrite, et il faudrait la retirer en cas
 * d'erreur. L'etat « en cours » est porte par `isPending`, et la question saisie
 * reste visible dans la zone de texte du composant.
 */
export function useAskCopilot(caseId: number | null) {
  const queryClient = useQueryClient()

  return useMutation<CopilotAnswerResponseDto, unknown, string>({
    mutationFn: (question: string) => askCopilot(caseId as number, { question }),
    onSuccess: (answer) => {
      if (caseId === null) return

      queryClient.setQueryData<CopilotMessageDto[]>(
        INVESTIGATION_KEYS.copilotMessages(caseId),
        (previous) => [...(previous ?? []), ...answer.messages],
      )

      /*
       * `copilotMessageCount` du dossier vient de compter un tour de plus.
       * Invalider le detail plutot que de patcher le compteur a la main : le
       * dossier porte une quinzaine de champs derives cote serveur, et en
       * recalculer un seul dans le front est la meilleure facon de le voir
       * diverger du jour ou la definition serveur changera.
       *
       * `exact: true` est INDISPENSABLE ici, et c'est le piege du fichier.
       * React Query invalide par PREFIXE. Or les cles sont imbriquees :
       *   detail(7)          = ['investigation','case',7]
       *   copilotMessages(7) = ['investigation','case',7,'copilot','messages']
       * Sans `exact`, invalider le detail invaliderait aussi la conversation et
       * le statut — donc un refetch reseau des messages qu'on vient tout juste
       * d'ecrire dans le cache deux lignes plus haut. Tout le benefice de
       * l'ecriture directe serait annule, avec un clignotement possible juste
       * apres une attente de plusieurs secondes.
       */
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.detail(caseId), exact: true })

      queryClient.setQueryData<CopilotStatusResponseDto>(
        INVESTIGATION_KEYS.copilotStatus(caseId),
        (previous) =>
          previous
            ? { ...previous, messageCount: (previous.messageCount ?? 0) + answer.messages.length }
            : previous,
      )
    },
  })
}

/**
 * Efface la conversation.
 *
 * Le backend restreint cette operation a SUPER_ADMIN, ADMIN, SUPERVISOR et
 * COMPLIANCE_OFFICER : un ANALYST recevra un 403, qui est ici un refus
 * legitime et non une panne.
 */
export function useResetCopilot(caseId: number | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => resetCopilotConversation(caseId as number),
    onSuccess: () => {
      if (caseId === null) return
      // On sait que la conversation est vide : l'ecrire evite un aller-retour.
      queryClient.setQueryData<CopilotMessageDto[]>(
        INVESTIGATION_KEYS.copilotMessages(caseId),
        [],
      )
      // `exact: true` pour la meme raison que dans `useAskCopilot` : sans lui,
      // l'invalidation du detail remonterait par prefixe jusqu'a la conversation
      // qu'on vient de vider, et la ferait recharger pour rien.
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.detail(caseId), exact: true })
      // Le statut, lui, doit bien etre reinterroge : son `messageCount` est
      // desormais faux.
      queryClient.invalidateQueries({ queryKey: INVESTIGATION_KEYS.copilotStatus(caseId) })
    },
  })
}
