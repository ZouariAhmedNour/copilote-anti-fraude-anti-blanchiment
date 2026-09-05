// src/modules/investigations/screens/InvestigationCasesScreen.tsx
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertBanner, Button, Card, EmptyState, PageHeader, SectionHeader } from '@/components/ui'
import { pageWrap } from '@/styles/layouts'
import { colors, radius } from '@/theme/tokens'
import { formatInt } from '@/utils/format'
import { apiMessage, httpStatus } from '@/utils/httpError'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useInvestigationFiltersStore } from '@/app/store/useInvestigationFiltersStore'
import type { CaseScope } from '@/app/store/useInvestigationFiltersStore'
import CaseFilters from '../components/CaseFilters'
import CaseQueueTable from '../components/CaseQueueTable'
import ManualScanDialog from '../components/ManualScanDialog'
import { useAssignCase } from '../hooks/useCaseActions'
import { useCaseByReference } from '../hooks/useInvestigationCase'
import { NO_CASES, useCaseQueue, useMyCases } from '../hooks/useInvestigationCases'
import { useFilteredCases } from '../hooks/useFilteredCases'

interface Props {
  name?: string
}

/** Roles autorises a ecrire : AUDITOR lit, il ne modifie rien (cf. backend). */
const WRITE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPERVISOR', 'COMPLIANCE_OFFICER']

/** Plafond dur du backend (`investigation.case-list-max-size`). */
const SERVER_MAX = 200

/** Le shell est sombre : un champ non style rend du texte noir sur fond noir. */
const fieldStyle = {
  background: colors.bgBase,
  color: colors.textPrimary,
  border: `1px solid ${colors.borderMedium}`,
  borderRadius: radius.md,
} as const

/** Meme rendu que le bouton « Réinitialiser » de `CaseFilters`. */
const actionButtonStyle = {
  background: colors.bgOverlay,
  color: colors.textSecondary,
  border: `1px solid ${colors.borderMedium}`,
  borderRadius: radius.md,
} as const

export default function InvestigationCasesScreen({ name }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const canWrite = (user?.roles ?? []).some((role) => WRITE_ROLES.includes(role))

  const {
    status,
    priority,
    search,
    sort,
    page,
    pageSize,
    limit,
    setScope,
    setStatus,
    setPriority,
    setSearch,
    setSort,
    setLimit,
    nextPage,
    prevPage,
    reset,
  } = useInvestigationFiltersStore()

  /**
   * Le perimetre se lit dans l'URL, PAS dans le store.
   *
   * Why: deux routes pointent sur cet ecran, `investigations` et
   * `investigations/mine`. Quand le perimetre venait du store, ouvrir
   * `/investigations/mine` — depuis le sidebar ou un lien partage — affichait la
   * file complete, parce que rien ne reliait l'URL a l'etat. L'URL est la seule
   * source de verite qui survive a un rechargement et a un copier-coller.
   *
   * `setScope` reste appele dans {@link handleScope} pour que la valeur persistee
   * suive le dernier choix explicite, mais plus personne ne la LIT ici.
   */
  const scope: CaseScope = location.pathname.replace(/\/+$/, '').endsWith('/mine') ? 'MINE' : 'QUEUE'

  /**
   * Changer d'onglet = NAVIGUER. Pas d'effet de synchronisation URL <-> store :
   * un seul geste, un seul endroit, et le bouton « retour » du navigateur
   * refait le chemin inverse gratuitement.
   */
  const handleScope = (next: CaseScope) => {
    setScope(next)
    navigate(next === 'MINE' ? '/investigations/mine' : '/investigations')
  }

  /**
   * Une seule des deux requetes tourne a la fois.
   *
   * `enabled` n'est pas une optimisation cosmetique : sans lui, ouvrir l'onglet
   * « Mes dossiers » laisserait la file complete se rafraichir en fond, soit deux
   * fois plus d'appels pour un seul tableau affiche.
   */
  const queueQuery = useCaseQueue(limit, { enabled: scope === 'QUEUE' })
  const mineQuery = useMyCases({ enabled: scope === 'MINE' })
  const activeQuery = scope === 'QUEUE' ? queueQuery : mineQuery

  const cases = activeQuery.data ?? NO_CASES

  /**
   * Filtrage, tri et pagination cote client — assume.
   *
   * `GET /cases` renvoie une LISTE plafonnee, pas une `Page`. Il n'y a donc ni
   * `totalElements` ni curseur a exploiter : le decoupage se fait ici. Pas de
   * debounce sur la recherche, contrairement au module behavior : aucun appel
   * reseau n'est declenche par la frappe.
   */
  const { rows, total, totalPages, page: safePage, received } = useFilteredCases(cases, {
    status,
    priority,
    search,
    sort,
    page,
    pageSize,
  })

  const assign = useAssignCase()

  /**
   * L'identite d'appropriation, c'est `preferred_username` — pas l'email.
   *
   * Le backend ecrit `Authentication.getName()` dans `assigned_to`, et
   * `GET /cases/mine` filtre sur cette meme chaine. Envoyer l'email ferait
   * disparaitre le dossier de « Mes dossiers » juste apres l'avoir pris.
   */
  const handleAssign = (caseId: number) => {
    if (!user?.username) return
    assign.mutate({ caseId, assignee: user.username })
  }

  // ── Ouverture directe par reference ────────────────────────────────────────
  const [reference, setReference] = useState('')
  const [lookup, setLookup] = useState<string | null>(null)
  const referenceQuery = useCaseByReference(lookup)

  // ── Scan manuel ────────────────────────────────────────────────────────────
  /** Saisie brute. Une chaine, pas un nombre : `''` est un etat valide, `NaN` non. */
  const [clientIdInput, setClientIdInput] = useState('')
  /**
   * Client dont le scan est ouvert. `null` = pas de dialogue monte.
   *
   * Deux etats et non un seul : le champ doit garder sa valeur pendant que le
   * dialogue tourne, et le dialogue ne doit pas se rouvrir a chaque frappe.
   */
  const [scanClientId, setScanClientId] = useState<number | null>(null)

  const parsedClientId = Number(clientIdInput)
  const scanTarget =
    clientIdInput.trim() !== '' && Number.isInteger(parsedClientId) && parsedClientId > 0
      ? parsedClientId
      : null

  const referenceUnknown = referenceQuery.isError && httpStatus(referenceQuery.error) === 404

  const isEmpty = !activeQuery.isLoading && rows.length === 0
  // `received === limit` : le serveur a coupe. On ne peut pas savoir combien de
  // dossiers manquent, alors on le dit plutot que de laisser croire a une file complete.
  const truncated = scope === 'QUEUE' && received >= limit

  /**
   * La redirection se fait EN RENDU, pas dans un `useEffect`.
   *
   * Why: l'ancienne version appelait `navigate()` depuis un effet, ce qui
   * declenche un rendu supplementaire en cascade — le motif que React signale
   * desormais. `<Navigate>` est l'API prevue pour « ce rendu doit devenir une
   * navigation ». Pas de `replace` : on veut que le bouton « retour » ramene a
   * la file, pas a l'ecran d'avant.
   *
   * Aucune boucle possible : l'ecran est demonte par la navigation, donc `lookup`
   * repart de `null` au retour et la requete est de nouveau desactivee.
   */
  if (referenceQuery.data) {
    return <Navigate to={`/investigations/${referenceQuery.data.id}`} />
  }

  return (
    <div className={pageWrap}>
      <PageHeader
        title={name ?? 'Dossiers d’investigation'}
        subtitle="File d’attente des dossiers ouverts par le déclenchement d’alertes"
        breadcrumb={['TrustGuard', 'Opérations', 'Investigations']}
        actions={
          <div className="flex flex-wrap items-end justify-end gap-4">
            <form
              className="flex flex-col gap-1"
              onSubmit={(event) => {
                event.preventDefault()
                setLookup(reference.trim())
              }}
            >
              <label
                htmlFor="case-reference"
                className="text-[10px] uppercase tracking-wider"
                style={{ color: colors.textMuted }}
              >
                Ouvrir par référence
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="case-reference"
                  type="text"
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="INV-2026-000042"
                  className="px-3 py-2 text-xs font-mono outline-none w-[180px]"
                  style={fieldStyle}
                />
                {/*
                  `<button>` natif et non `<Button>` : la soumission par la touche
                  Entree passe par `type="submit"`, que le bouton partage n'expose
                  pas dans ses props. Le style reprend celui de `CaseFilters`.
                */}
                <button
                  type="submit"
                  disabled={reference.trim().length < 8 || referenceQuery.isFetching}
                  className="px-3 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  style={actionButtonStyle}
                >
                  {referenceQuery.isFetching ? 'Recherche…' : 'Ouvrir'}
                </button>
              </div>
            </form>

            {/*
              Le scan manuel est une ECRITURE : il cree des alertes, et parfois un
              dossier. AUDITOR a la route mais pas le droit — on masque plutot que
              de le laisser recolter un 403.
            */}
            {canWrite && (
              <form
                className="flex flex-col gap-1"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (scanTarget !== null) setScanClientId(scanTarget)
                }}
              >
                <label
                  htmlFor="scan-client-id"
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: colors.textMuted }}
                >
                  Scanner un client
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="scan-client-id"
                    type="number"
                    min={1}
                    step={1}
                    value={clientIdInput}
                    onChange={(event) => setClientIdInput(event.target.value)}
                    placeholder="ID client"
                    className="px-3 py-2 text-xs tabular-nums outline-none w-[120px]"
                    style={fieldStyle}
                  />
                  <button
                    type="submit"
                    disabled={scanTarget === null}
                    className="px-3 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    style={actionButtonStyle}
                  >
                    Scanner
                  </button>
                </div>
              </form>
            )}
          </div>
        }
      />

      {referenceUnknown && (
        <AlertBanner
          type="warning"
          title="Référence inconnue"
          message={`Aucun dossier ne porte la référence « ${lookup} ».`}
          onClose={() => setLookup(null)}
        />
      )}

      {activeQuery.isError && (
        <AlertBanner
          type={httpStatus(activeQuery.error) === 403 ? 'warning' : 'danger'}
          title={httpStatus(activeQuery.error) === 403 ? 'Accès refusé' : 'Chargement impossible'}
          message={apiMessage(activeQuery.error, 'La file d’attente est indisponible.')}
        />
      )}

      {assign.isError && (
        <AlertBanner
          type="danger"
          title="Attribution impossible"
          message={apiMessage(assign.error, "Le dossier n'a pas pu t'être attribué.")}
          onClose={() => assign.reset()}
        />
      )}

      {!user?.username && canWrite && (
        <AlertBanner
          type="warning"
          title="Identité incomplète"
          /*
            Sans `preferred_username` dans le jeton, on ne sait pas sous quel nom
            attribuer le dossier — et un dossier attribue au mauvais identifiant
            disparait de « Mes dossiers ». Mieux vaut le dire que d'ecrire un
            `assigned_to` faux.
          */
          message="Ton jeton ne contient pas de nom d’utilisateur exploitable : l’attribution de dossier est désactivée."
        />
      )}

      <Card>
        <SectionHeader
          title={scope === 'QUEUE' ? 'File d’attente' : 'Mes dossiers'}
          subtitle={
            scope === 'QUEUE'
              ? `${formatInt(total)} dossier(s) après filtrage — ordre serveur : score de risque puis dernière alerte`
              : `${formatInt(total)} dossier(s) attribué(s) à ${user?.username ?? 'toi'}`
          }
        />

        <CaseFilters
          scope={scope}
          status={status}
          priority={priority}
          sort={sort}
          search={search}
          onScope={handleScope}
          onStatus={setStatus}
          onPriority={setPriority}
          onSort={setSort}
          onSearch={setSearch}
          onReset={reset}
        />

        {isEmpty ? (
          <EmptyState
            title={scope === 'MINE' ? 'Aucun dossier attribué' : 'Aucun dossier à traiter'}
            desc={
              received === 0
                ? scope === 'MINE'
                  ? 'Prends un dossier depuis la file d’attente pour le voir apparaître ici.'
                  : 'Aucune alerte n’a encore ouvert de dossier d’investigation.'
                : 'Aucun dossier ne correspond à ces filtres. Élargis le statut ou la priorité.'
            }
            action={
              received > 0 ? (
                <Button variant="secondary" size="sm" onClick={reset}>
                  Réinitialiser les filtres
                </Button>
              ) : undefined
            }
          />
        ) : (
          <CaseQueueTable
            cases={rows}
            isLoading={activeQuery.isLoading}
            currentUsername={user?.username ?? null}
            canWrite={canWrite && Boolean(user?.username)}
            assigningCaseId={assign.isPending ? (assign.variables?.caseId ?? null) : null}
            onAssign={handleAssign}
          />
        )}

        {truncated && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 text-xs"
            style={{ borderTop: `1px solid ${colors.borderSubtle}`, color: colors.textMuted }}
          >
            <span>
              Le serveur a renvoyé {formatInt(received)} dossiers, soit le plafond demandé. Il en
              existe peut-être davantage.
            </span>
            {limit < SERVER_MAX && (
              <Button variant="secondary" size="sm" onClick={() => setLimit(SERVER_MAX)}>
                Élargir à {SERVER_MAX} dossiers
              </Button>
            )}
          </div>
        )}

        {totalPages > 1 && (
          <div
            className="flex items-center justify-between gap-3 pt-4 mt-4"
            style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
          >
            <span className="text-xs" style={{ color: colors.textMuted }}>
              Page {safePage + 1} sur {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => prevPage()} disabled={safePage === 0}>
                Précédent
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => nextPage(totalPages)}
                disabled={safePage >= totalPages - 1}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/*
        Le dialogue n'a pas de prop `open`. Il est MONTE au clic et DEMONTE a la
        fermeture : le `key` remet a zero son etat (champ raison, plafonds, et la
        mutation elle-meme) sans `useEffect` qui appellerait `setState` — le motif
        que React signalait comme erreur.
      */}
      {scanClientId !== null && (
        <ManualScanDialog
          key={scanClientId}
          clientId={scanClientId}
          onClose={() => setScanClientId(null)}
        />
      )}
    </div>
  )
}