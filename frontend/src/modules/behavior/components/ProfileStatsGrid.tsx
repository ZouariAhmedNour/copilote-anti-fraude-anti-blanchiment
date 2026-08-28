import type { BehaviorProfileResponseDto } from "../types";
import { grid4 } from "@/styles/layouts";

function StatBlock({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-slate-900">{value ?? "—"}</p>
    </div>
  );
}

export default function ProfileStatsGrid({ profile }: { profile: BehaviorProfileResponseDto }) {
  return (
    <div className={grid4}>
      <StatBlock label="Montant moyen" value={profile.averageAmount} />
      <StatBlock label="Montant médian" value={profile.medianAmount} />
      <StatBlock label="Écart-type" value={profile.standardDeviation} />
      <StatBlock label="Transactions / mois" value={profile.transactionCountMonth} />
      <StatBlock label="Intervalle moyen (h)" value={profile.avgIntervalHours} />
      <StatBlock label="Max transactions / jour" value={profile.maxDailyCount} />
      <StatBlock label="Taille d'échantillon" value={profile.sampleSize} />
      <StatBlock label="Fenêtre (jours)" value={profile.windowDays} />
    </div>
  );
}