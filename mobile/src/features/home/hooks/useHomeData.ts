import { useCallback, useEffect, useState } from "react";
import { getCurrentClient, getClientAccounts, Client, Account } from "../services/homeApi";
import { getErrorMessage } from "../../../common/utils/errorHandler";

export function useHomeData() {
  const [client, setClient] = useState<Client | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const clientData = await getCurrentClient();
      setClient(clientData);

      const accountsData = await getClientAccounts(clientData.id);
      setAccount(accountsData.content[0] ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { client, account, loading, error, refetch: fetchData };
}