import { useParams, useNavigate } from "react-router-dom";
import { useClient } from "@/modules/clients/hooks/useClient";
import { useBehaviorProfile } from "../hooks/useBehaviorProfile";
import { useRebuildProfile } from "../hooks/useRebuildProfile";
import BehaviorStatusBadge from "../components/BehaviorStatusBadge";
import ProfileStatsGrid from "../components/ProfileStatsGrid";
import HabitList from "../components/HabitList";
import { pageWrap, actionRow, grid3 } from "@/styles/layouts";
import { colors } from "@/theme/tokens";

export default function BehaviorProfileScreen() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const id = clientId ? Number(clientId) : null;

  const clientQuery = useClient(id);
  const profileQuery = useBehaviorProfile(id);
  const rebuildMutation = useRebuildProfile(id ?? 0);

  const notFound = profileQuery.isError;
  const insufficientData = profileQuery.data?.behaviorStatus === "INSUFFICIENT_DATA";

  return (
    <div className={pageWrap}>
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate("/clients")}
            className="mb-1 text-xs font-medium text-slate-400 hover:text-slate-600"
          >
            ← Retour aux clients
          </button>
          <h1 className="text-xl font-semibold text-slate-900">
            Profil comportemental
            {clientQuery.data && (
              <span className="ml-2 font-normal text-slate-400">
                — {clientQuery.data.firstName} {clientQuery.data.lastName}
              </span>
            )}
          </h1>
          {profileQuery.data && <div className="mt-2"><BehaviorStatusBadge status={profileQuery.data.behaviorStatus} /></div>}
        </div>

        <div className={actionRow}>
          <button
            onClick={() => rebuildMutation.mutate(undefined)}
            disabled={rebuildMutation.isPending}
            className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            style={{ backgroundColor: colors.teal }}
          >
            {rebuildMutation.isPending ? "Recalcul..." : "Recalculer le profil"}
          </button>
        </div>
      </div>

      {profileQuery.isLoading && <p className="text-sm text-slate-400">Chargement du profil...</p>}

      {notFound && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">
            Aucun profil disponible pour ce client pour le moment.
          </p>
          <button
            onClick={() => rebuildMutation.mutate(undefined)}
            disabled={rebuildMutation.isPending}
            className="mt-4 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            style={{ backgroundColor: colors.teal }}
          >
            Construire le profil maintenant
          </button>
        </div>
      )}

      {profileQuery.data && insufficientData && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          Historique de transactions insuffisant pour établir un profil fiable.
        </div>
      )}

      {profileQuery.data && !insufficientData && (
        <>
          <ProfileStatsGrid profile={profileQuery.data} />

          <div className={grid3}>
            <HabitList
              title="Pays"
              rows={profileQuery.data.usualCountries.map((c) => ({
                label: c.country,
                occurrenceCount: c.occurrenceCount,
                share: c.share,
                usual: c.usual,
              }))}
            />
            <HabitList
              title="Bénéficiaires"
              rows={profileQuery.data.usualBeneficiaries.map((b) => ({
                label: b.beneficiaryName ?? `#${b.beneficiaryId}`,
                occurrenceCount: b.occurrenceCount,
                share: b.share,
                usual: b.usual,
              }))}
            />
            <HabitList
              title="Heures"
              rows={profileQuery.data.usualHours.map((h) => ({
                label: `${h.hour}h`,
                occurrenceCount: h.occurrenceCount,
                share: h.share,
                usual: h.usual,
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}