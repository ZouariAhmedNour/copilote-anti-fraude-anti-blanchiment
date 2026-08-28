import { useState } from "react";
import { useAnalyzeTransaction } from "../hooks/useAnalyzeTransaction";
import BehaviorStatusBadge from "../components/BehaviorStatusBadge";
import DeviationSignalCard from "../components/DeviationSignalCard";
import { pageWrap, singleCol } from "@/styles/layouts";
import { colors } from "@/theme/tokens";

export default function TransactionAnalysisScreen() {
  const [transactionId, setTransactionId] = useState("");
  const analyzeMutation = useAnalyzeTransaction();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId) return;
    analyzeMutation.mutate(Number(transactionId));
  };

  const result = analyzeMutation.data;

  return (
    <div className={pageWrap}>
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Analyse comportementale</h1>
        <p className="text-sm text-slate-500">
          Analysez une transaction par rapport au profil comportemental de son client.
        </p>
      </div>

      <div className={singleCol}>
        <form onSubmit={handleSubmit} className="flex gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <input
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            placeholder="ID de la transaction"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={!transactionId || analyzeMutation.isPending}
            className="shrink-0 rounded-lg px-5 py-2 text-sm font-medium text-white disabled:opacity-60"
            style={{ backgroundColor: colors.teal }}
          >
            {analyzeMutation.isPending ? "Analyse..." : "Analyser"}
          </button>
        </form>

        {analyzeMutation.isError && (
          <p className="mt-4 text-sm text-rose-600">
            Transaction introuvable ou erreur lors de l'analyse.
          </p>
        )}

        {result && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="text-xs text-slate-400">Transaction #{result.transactionId}</p>
                <p className="text-sm font-medium text-slate-900">Client #{result.clientId}</p>
              </div>
              {result.behaviorStatus ? (
                <BehaviorStatusBadge status={result.behaviorStatus} />
              ) : (
                <span className="text-xs text-slate-400">Profil non disponible</span>
              )}
            </div>

            {result.signals.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Aucun écart détecté par rapport au comportement habituel du client.
              </div>
            ) : (
              <div className="space-y-3">
                {result.signals.map((signal, i) => (
                  <DeviationSignalCard key={i} signal={signal} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}