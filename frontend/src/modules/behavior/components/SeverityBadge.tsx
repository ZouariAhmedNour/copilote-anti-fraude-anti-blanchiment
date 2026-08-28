import type { DeviationSeverity } from "../types";
import { SEVERITY_CLASSES } from "../utils/severity";

export default function SeverityBadge({ severity }: { severity: DeviationSeverity }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${SEVERITY_CLASSES[severity]}`}
    >
      {severity}
    </span>
  );
}