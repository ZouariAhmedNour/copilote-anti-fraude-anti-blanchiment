import type { BehaviorSignalDto } from "../types";
import { DEVIATION_TYPE_LABELS } from "../utils/severity";
import SeverityBadge from "./SeverityBadge";

export default function DeviationSignalCard({ signal }: { signal: BehaviorSignalDto }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-900">
          {DEVIATION_TYPE_LABELS[signal.type]}
        </span>
        <SeverityBadge severity={signal.severity} />
      </div>
      <p className="text-sm text-slate-600">{signal.message}</p>
      <p className="mt-2 truncate text-xs text-slate-400" title={signal.evidence}>
        {signal.evidence}
      </p>
    </div>
  );
}