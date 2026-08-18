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
      await tokenStorage.save(tokens.accessToken, tokens.refreshToken);

      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { login, loading, error };
}