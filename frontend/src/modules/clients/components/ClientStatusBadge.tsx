import type { ClientStatus } from "../types";
import { CLIENT_STATUS_CLASSES, CLIENT_STATUS_LABELS } from "../utils/clientStatus";

export default function ClientStatusBadge({ status }: { status: ClientStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${CLIENT_STATUS_CLASSES[status]}`}
    >
      {CLIENT_STATUS_LABELS[status] ?? status}
    </span>
  );
}