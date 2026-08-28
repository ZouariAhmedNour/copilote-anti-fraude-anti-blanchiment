import { useNavigate } from "react-router-dom";
import type { ClientResponseDto } from "@/modules/clients/types";
import { colors } from "@/theme/tokens";
import type { BehaviorProfileEntry } from "../hooks/useBehaviorProfiles";
import BehaviorStatusBadge from "./BehaviorStatusBadge";
import { formatDateTime, formatRelativeDays } from "../utils/format";

interface BehaviorClientsTableProps {
  clients: ClientResponseDto[];
  /** Profils indexes par clientId, fournis par useBehaviorProfiles. */
  profiles: Map<number, BehaviorProfileEntry>;
  rebuildingClientId: number | null;
  onRebuild: (clientId: number) => void;
}

export default function BehaviorClientsTable({
  clients,
  profiles,
  rebuildingClientId,
  onRebuild,
}: BehaviorClientsTableProps) {
  const navigate = useNavigate();

  if (clients.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">Aucun client trouvé.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
            <th className="py-2 pr-4 font-medium">Client</th>
            <th className="py-2 pr-4 font-medium">Comportement</th>
            <th className="py-2 pr-4 font-medium">Échantillon</th>
            <th className="py-2 pr-4 font-medium">Habitudes</th>
            <th className="py-2 pr-4 font-medium">Dernier calcul</th>
            <th className="py-2 pr-4 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => {
            const entry = profiles.get(client.id);
            const profile = entry?.profile ?? null;
            const isRebuilding = rebuildingClientId === client.id;

            return (
              <tr key={client.id} className="border-b border-slate-50 last:border-0">
                <td className="py-3 pr-4">
                  <p className="font-medium text-slate-900">
                    {client.firstName} {client.lastName}
                  </p>
                  <p className="text-xs text-slate-400">#{client.id}</p>
                </td>

                <td className="py-3 pr-4">
                  {entry?.isLoading ? (
                    <span className="text-xs text-slate-300">chargement…</span>
                  ) : profile ? (
                    <BehaviorStatusBadge status={profile.behaviorStatus} />
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                      Aucun profil
                    </span>
                  )}
                </td>

                <td className="py-3 pr-4 text-slate-500">
                  {profile ? (
                    <>
                      <span className="font-medium text-slate-700">{profile.sampleSize}</span> tx
                      <span className="text-xs text-slate-400"> / {profile.windowDays} j</span>
                    </>
                  ) : (
                    "—"
                  )}
                </td>

                <td className="py-3 pr-4 text-xs text-slate-500">
                  {profile ? (
                    <>
                      {profile.usualCountries.length} pays · {profile.usualBeneficiaries.length} bénéf. ·{" "}
                      {profile.usualHours.length} h
                    </>
                  ) : (
                    "—"
                  )}
                </td>

                <td className="py-3 pr-4 text-slate-500" title={formatDateTime(profile?.lastUpdated)}>
                  {profile ? formatRelativeDays(profile.lastUpdated) : "—"}
                </td>

                <td className="py-3 pr-4">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => navigate(`/behavior/${client.id}`)}
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Profil comportemental
                    </button>
                    <button
                      onClick={() => onRebuild(client.id)}
                      disabled={isRebuilding}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                      style={{ backgroundColor: colors.teal }}
                    >
                      {isRebuilding ? "Recalcul..." : profile ? "Recalculer" : "Construire"}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}