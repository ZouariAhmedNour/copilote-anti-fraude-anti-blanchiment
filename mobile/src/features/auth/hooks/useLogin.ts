import { useState } from "react";
import { login as loginApi } from "../api/authApi";
import { tokenStorage } from "../../../common/services/tokenStorage";
import { getErrorMessage } from "../../../common/utils/errorHandler";

export function useLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      const tokens = await loginApi(email, password);
      console.log("Token reçu (20 premiers chars):", tokens.accessToken?.substring(0, 20));
      await tokenStorage.save(tokens.accessToken, tokens.refreshToken);

      return true;
    } catch (err: any) {
  console.log("🔍 [DEBUG] err.message:", err.message);
  console.log("🔍 [DEBUG] err.code:", err.code);
  console.log("🔍 [DEBUG] err.response?.status:", err.response?.status);
  console.log("🔍 [DEBUG] err.response?.data:", JSON.stringify(err.response?.data));
  setError(getErrorMessage(err));
  return false;
    } finally {
      setLoading(false);
    }
  };

  return { login, loading, error };
}
