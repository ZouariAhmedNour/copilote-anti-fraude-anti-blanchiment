import { useMemo, useState } from "react";
import type { ClientResponseDto } from "@/modules/clients/types";
import { useClients, useClientSearch } from "@/modules/clients/hooks/useClients";
import { pageWrap, actionRow, filterRow } from "@/styles/layouts";
import { colors } from "@/theme/tokens";
import BehaviorClientsTable from "../components/BehaviorClientsTable";
import BehaviorStatusSummary from "../components/BehaviorStatusSummary";
import { useBehaviorProfiles } from "../hooks/useBehaviorProfiles";
import { useRebuildAllProfiles } from "../hooks/useRebuildProfile";
import { BEHAVIOR_STATUS_RANK } from "../utils/severity";
import { useRebuildClientProfile } from "../hooks/useRebuildClientProfile";

/** Reference stable : evite de recreer un tableau vide a chaque rendu. */
const NO_CLIENTS: ClientResponseDto[] = [];

const PAGE_SIZE = 10;

export default function BehaviorClientsScreen() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [sortByUrgency, setSortByUrgency] = useState(false);

  const isSearching = search.trim().length > 1;
  const listQuery = useClients(page, PAGE_SIZE);
  const searchQuery = useClientSearch(search, 0, PAGE_SIZE);
  const activeQuery = isSearching ? searchQuery : listQuery;

  const clients = activeQuery.data?.content ?? NO_CLIENTS;
  const totalPages = activeQuery.data?.totalPages ?? 1;

  // Les clients viennent du module clients ; le comportement vient d'ici.
  const clientIds = useMemo(() => clients.map((client) => client.id), [clients]);
  const { byClientId, isLoading: profilesLoading } = useBehaviorProfiles(clientIds);

  const rebuildMutation = useRebuildClientProfile();
  const rebuildAllMutation = useRebuildAllProfiles();

  const orderedClients = useMemo(() => {
    if (!sortByUrgency) return clients;
    const rankOf = (clientId: number) => {
      const status = byClientId.get(clientId)?.profile?.behaviorStatus;
      return status ? BEHAVIOR_STATUS_RANK[status] : -1; // sans profil : en dernier
    };
    return [...clients].sort((a, b) => rankOf(b.id) - rankOf(a.id));
  }, [clients, byClientId, sortByUrgency]);

  const entries = clientIds
    .map((clientId) => byClientId.get(clientId))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return (
    <div className={pageWrap}>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Comportement client</h1>
          <p className="text-sm text-slate-500">
            Profils comportementaux : statut, échantillon analysé et recalcul des habitudes.
          </p>
        </div>

        <div className={actionRow}>
          {/* TODO: masquer ce bouton si l'utilisateur n'est pas ADMIN —
              POST /v1/behavior/profiles/rebuild-all est @PreAuthorize hasRole('ADMIN'),
              un ANALYST recevra un 403. */}
          <button
            onClick={() => rebuildAllMutation.mutate(undefined)}
            disabled={rebuildAllMutation.isPending}
            className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            style={{ backgroundColor: colors.teal }}
          >
            {rebuildAllMutation.isPending ? "Recalcul en cours..." : "Recalculer tous les profils"}
          </button>
        </div>
      </div>

      {rebuildAllMutation.isSuccess && (
        <p className="text-sm text-emerald-600">
          {rebuildAllMutation.data} profil(s) recalculé(s) avec succès.
        </p>
      )}
      {rebuildAllMutation.isError && (
        <p className="text-sm text-rose-600">
          Recalcul global refusé ou en échec. Cette action est réservée au rôle ADMIN.
        </p>
      )}
      {rebuildMutation.isError && (
        <p className="text-sm text-rose-600">
          Le recalcul de ce profil a échoué. Le client a-t-il des transactions terminées ?
        </p>
      )}

      <BehaviorStatusSummary entries={entries} />

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className={filterRow}>
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Rechercher par nom de famille..."
            className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:w-auto"
          />

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={sortByUrgency}
              onChange={(event) => setSortByUrgency(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Trier par urgence
            <span className="text-xs text-slate-400">(page courante)</span>
          </label>

          {profilesLoading && (
            <span className="text-xs text-slate-400">Chargement des profils...</span>
          )}
        </div>

        <div className="mt-4">
          {activeQuery.isLoading ? (
            <p className="py-8 text-center text-sm text-slate-400">Chargement...</p>
          ) : activeQuery.isError ? (
            <p className="py-8 text-center text-sm text-rose-600">
              Impossible de charger la liste des clients.
            </p>
          ) : (
            <BehaviorClientsTable
              clients={orderedClients}
              profiles={byClientId}
              rebuildingClientId={
                rebuildMutation.isPending ? rebuildMutation.variables?.clientId ?? null : null
              }
              onRebuild={(clientId) => rebuildMutation.mutate({ clientId })}
            />
          )}
        </div>

        {!isSearching && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
            <button
              disabled={page === 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40"
            >
              Précédent
            </button>
            <span>
              Page {page + 1} / {totalPages || 1}
            </span>
            <button
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40"
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}