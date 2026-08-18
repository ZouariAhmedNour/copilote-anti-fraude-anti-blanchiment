import { useState } from "react";

import { getErrorMessage } from "../../../common/utils/errorHandler";
import { getCurrentUser } from "../api/authApi";

interface LoginResult {
  accessToken: string;
  user: unknown;
}

export function useLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (
    accessToken: string
  ): Promise<LoginResult | null> => {
    try {
      setLoading(true);
      setError(null);

      const user = await getCurrentUser(accessToken);

      return {
        accessToken,
        user,
      };
    } catch (err) {
      const message = getErrorMessage(err);

      setError(message);

      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    login,
    loading,
    error,
  };
}