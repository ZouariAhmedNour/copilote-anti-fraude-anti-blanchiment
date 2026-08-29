import type { BehaviorStatus, DeviationSeverity, DeviationType } from "../types";

export const DEVIATION_TYPE_LABELS: Record<DeviationType, string> = {
  AMOUNT_ANOMALY: "Montant inhabituel",
  NEW_COUNTRY: "Nouveau pays",
  NEW_BENEFICIARY: "Nouveau bénéficiaire",
  UNUSUAL_HOUR: "Heure inhabituelle",
  FREQUENCY_ANOMALY: "Fréquence anormale",
  BURST_ACTIVITY: "Rafale d'activité",
};

export const SEVERITY_CLASSES: Record<DeviationSeverity, string> = {
  NONE: "bg-slate-100 text-slate-600 ring-slate-200",
  LOW: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  MEDIUM: "bg-amber-50 text-amber-700 ring-amber-200",
  HIGH: "bg-orange-50 text-orange-700 ring-orange-200",
  CRITICAL: "bg-rose-50 text-rose-700 ring-rose-200",
};

export const BEHAVIOR_STATUS_LABELS: Record<BehaviorStatus, string> = {
  INSUFFICIENT_DATA: "Données insuffisantes",
  STABLE: "Stable",
  CHANGING: "En évolution",
  UNUSUAL: "Inhabituel",
  HIGH_RISK: "Risque élevé",
};

export const BEHAVIOR_STATUS_CLASSES: Record<BehaviorStatus, string> = {
  INSUFFICIENT_DATA: "bg-slate-100 text-slate-600 ring-slate-200",
  STABLE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CHANGING: "bg-amber-50 text-amber-700 ring-amber-200",
  UNUSUAL: "bg-orange-50 text-orange-700 ring-orange-200",
  HIGH_RISK: "bg-rose-50 text-rose-700 ring-rose-200",
};

/** Ordre de gravite croissante, pour trier une liste de clients par urgence. */
export const BEHAVIOR_STATUS_RANK: Record<BehaviorStatus, number> = {
  INSUFFICIENT_DATA: 0,
  STABLE: 1,
  CHANGING: 2,
  UNUSUAL: 3,
  HIGH_RISK: 4,
};