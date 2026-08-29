import type { ClientStatus } from "../types";

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  ACTIVE: "Actif",
  SUSPENDED: "Suspendu",
  BLOCKED: "Bloqué",
  CLOSED: "Clôturé",
};

export const CLIENT_STATUS_CLASSES: Record<ClientStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  SUSPENDED: "bg-amber-50 text-amber-700 ring-amber-200",
  BLOCKED: "bg-rose-50 text-rose-700 ring-rose-200",
  CLOSED: "bg-slate-100 text-slate-600 ring-slate-200",
};