import type { BehaviorStatus } from "../types";
import { BEHAVIOR_STATUS_CLASSES, BEHAVIOR_STATUS_LABELS } from "../utils/severity";

export default function BehaviorStatusBadge({ status }: { status: BehaviorStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${BEHAVIOR_STATUS_CLASSES[status]}`}
    >
      {BEHAVIOR_STATUS_LABELS[status]}
    </span>
  );
}