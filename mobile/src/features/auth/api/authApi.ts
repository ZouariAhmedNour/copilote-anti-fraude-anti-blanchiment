import { api } from "../../../common/services/api";

export interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

export async function getCurrentUser(accessToken: string) {
  const response = await api.get("/users/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}