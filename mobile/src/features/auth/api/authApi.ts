import { api } from "../../../common/services/api";

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  tokenType: string;
}

// Le backend renvoie du snake_case (access_token, refresh_token, ...)
function mapTokenResponse(data: any): TokenResponse {
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
    refreshExpiresIn: data.refresh_expires_in,
    tokenType: data.token_type,
  };
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  const response = await api.post("/auth/login", { email, password });
  return mapTokenResponse(response.data);
}

export async function refreshToken(refreshToken: string): Promise<TokenResponse> {
  const response = await api.post("/auth/refresh", { refreshToken });
  return mapTokenResponse(response.data);
}

export async function getCurrentUser() {
  const response = await api.get("/users/me");
  return response.data;
}