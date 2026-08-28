
import apiClient from "@/api/client";
import type {
  BehaviorAnalysisResponseDto,
  BehaviorProfileResponseDto,
  ProfileRebuildRequestDto,
} from "../types";

const BASE = "/v1/behavior";

export async function fetchBehaviorProfile(clientId: number): Promise<BehaviorProfileResponseDto> {
  const { data } = await apiClient.get(`${BASE}/profiles/${clientId}`);
  return data;
}

export async function rebuildBehaviorProfile(
  clientId: number,
  body?: ProfileRebuildRequestDto
): Promise<BehaviorProfileResponseDto> {
  const { data } = await apiClient.post(`${BASE}/profiles/${clientId}/rebuild`, body ?? {});
  return data;
}

export async function rebuildAllBehaviorProfiles(body?: ProfileRebuildRequestDto): Promise<number> {
  const { data } = await apiClient.post(`${BASE}/profiles/rebuild-all`, body ?? {});
  return data;
}

export async function analyzeTransaction(transactionId: number): Promise<BehaviorAnalysisResponseDto> {
  const { data } = await apiClient.post(`${BASE}/analysis/transactions/${transactionId}`);
  return data;
}