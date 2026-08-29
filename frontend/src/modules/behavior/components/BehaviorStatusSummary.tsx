import type { BehaviorProfileEntry } from "../hooks/useBehaviorProfiles";
import type { BehaviorStatus } from "../types";
import { BEHAVIOR_STATUS_LABELS } from "../utils/severity";

/** Du plus urgent au plus sain : c'est l'ordre de lecture utile pour un analyste. */
const TRACKED_STATUSES: BehaviorStatus[] = ["HIGH_RISK", "UNUSUAL", "CHANGING", "STABLE"];

const COUNTER_ACCENTS: Record<BehaviorStatus, string> = {
  HIGH_RISK: "text-rose-600",
  UNUSUAL: "text-orange-600",
  CHANGING: "text-amber-600",
  STABLE: "text-emerald-600",
  INSUFFICIENT_DATA: "text-slate-500",
};

interface BehaviorStatusSummaryProps {
  entries: BehaviorProfileEntry[];
}

export default function BehaviorStatusSummary({ entries }: BehaviorStatusSummaryProps) {
  const countOf = (status: BehaviorStatus) =>
    entries.filter((entry) => entry.profile?.behaviorStatus === status).length;

  const withoutProfile = entries.filter((entry) => !entry.profile && !entry.isLoading).length;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {TRACKED_STATUSES.map((status) => (
        <div key={status} className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">{BEHAVIOR_STATUS_LABELS[status]}</p>
          <p className={`mt-1 text-2xl font-semibold ${COUNTER_ACCENTS[status]}`}>
            {countOf(status)}
          </p>
        </div>
      ))}

      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
        <p className="text-xs font-medium text-slate-500">Sans profil</p>
        <p className="mt-1 text-2xl font-semibold text-slate-400">{withoutProfile}</p>
      </div>
    </div>
  );
}