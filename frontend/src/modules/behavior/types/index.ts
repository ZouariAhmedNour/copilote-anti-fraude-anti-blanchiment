// Aligne sur com.copilote.antifraud.backend.behavior.models.enums.BehaviorStatus
// (5 valeurs : HIGH_RISK etait manquant cote TS)
export type BehaviorStatus =
  | "INSUFFICIENT_DATA"
  | "STABLE"
  | "CHANGING"
  | "UNUSUAL"
  | "HIGH_RISK";

export interface UsualCountryDto {
  country: string;
  occurrenceCount: number;
  share: number;
  usual: boolean;
  firstSeen: string | null;
  lastSeen: string | null;
}

export interface UsualBeneficiaryDto {
  beneficiaryId: number;
  beneficiaryName: string | null;
  occurrenceCount: number;
  share: number;
  usual: boolean;
  firstSeen: string | null;
  lastSeen: string | null;
}

export interface UsualHourDto {
  hour: number;
  occurrenceCount: number;
  share: number;
  usual: boolean;
}

export interface BehaviorProfileResponseDto {
  id: number;
  clientId: number;
  behaviorStatus: BehaviorStatus;
  averageAmount: number | null;
  medianAmount: number | null;
  standardDeviation: number | null;
  minAmount: number | null;
  maxAmount: number | null;
  percentile95: number | null;
  percentile99: number | null;
  totalAmount: number | null;
  coefficientVariation: number | null;
  transactionCount: number;
  transactionCountMonth: number | null;
  avgIntervalHours: number | null;
  maxDailyCount: number | null;
  windowDays: number;
  windowStart: string;
  windowEnd: string;
  sampleSize: number;
  lastUpdated: string;
  usualCountries: UsualCountryDto[];
  usualBeneficiaries: UsualBeneficiaryDto[];
  usualHours: UsualHourDto[];
}

export interface ProfileRebuildRequestDto {
  windowDays?: number;
}

export type DeviationType =
  | "AMOUNT_ANOMALY"
  | "NEW_COUNTRY"
  | "NEW_BENEFICIARY"
  | "UNUSUAL_HOUR"
  | "FREQUENCY_ANOMALY"
  | "BURST_ACTIVITY";

export type DeviationSeverity = "NONE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface BehaviorSignalDto {
  type: DeviationType;
  severity: DeviationSeverity;
  score: number;
  message: string;
  evidence: string;
}

export interface BehaviorAnalysisResponseDto {
  transactionId: number;
  clientId: number;
  profileAvailable: boolean;
  behaviorStatus: BehaviorStatus | null;
  signals: BehaviorSignalDto[];
  analyzedAt: string;
}