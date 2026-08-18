import axios from "axios";
import { tokenStorage } from "./tokenStorage";

export const api = axios.create({
  baseURL: "http://192.168.11.138:8080/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

const AUTH_EXCLUDED_PATHS = ["/auth/login", "/auth/refresh"];

// N'attache le token QUE si ce n'est pas une route d'authentification
api.interceptors.request.use(async (config) => {
  const isAuthEndpoint = AUTH_EXCLUDED_PATHS.some((path) => config.url?.includes(path));

  if (!isAuthEndpoint) {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

if (__DEV__) {
  api.interceptors.request.use((config) => {
    console.log("➡️ [API]", config.method?.toUpperCase(), config.url, "Auth:", config.headers.Authorization);
    return config;
  });
}

let isRefreshing = false;
let pendingQueue: Array<{ resolve: (v: any) => void; reject: (e: any) => void }> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthEndpoint = AUTH_EXCLUDED_PATHS.some((path) =>
      originalRequest?.url?.includes(path)
    );

    if (error.response?.status === 401 && !isAuthEndpoint && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then(() => api(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshTokenValue = await tokenStorage.getRefreshToken();
        if (!refreshTokenValue) throw error;

        const { refreshToken: doRefresh } = await import("../../features/auth/api/authApi");
        const tokens = await doRefresh(refreshTokenValue);

        await tokenStorage.save(tokens.accessToken, tokens.refreshToken);

        pendingQueue.forEach(({ resolve }) => resolve(null));
        pendingQueue = [];

        return api(originalRequest);
      } catch (refreshError) {
        pendingQueue.forEach(({ reject }) => reject(refreshError));
        pendingQueue = [];

        await tokenStorage.clear();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);