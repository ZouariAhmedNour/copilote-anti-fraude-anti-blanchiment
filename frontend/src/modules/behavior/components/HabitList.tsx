interface HabitRow {
  label: string;
  occurrenceCount: number;
  share: number;
  usual: boolean;
}

export default function HabitList({ title, rows }: { title: string; rows: HabitRow[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h4 className="mb-3 text-sm font-semibold text-slate-900">{title}</h4>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">Aucune donnée.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="flex items-center justify-between text-sm">
              <span className="text-slate-700">{r.label}</span>
              <span className="flex items-center gap-2 text-slate-400">
                {r.occurrenceCount}x · {(r.share * 100).toFixed(0)}%
                {r.usual && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    habituel
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}