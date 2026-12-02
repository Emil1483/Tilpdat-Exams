import type { Stats } from "@/lib/srs";

export function MasteryBar({ stats, className = "h-2.5" }: { stats: Stats; className?: string }) {
  const pct = (n: number) => (stats.total ? (n / stats.total) * 100 : 0);
  return (
    <div
      className={`flex w-full overflow-hidden rounded-full bg-new ${className}`}
      role="img"
      aria-label={`${stats.mastered} mastered, ${stats.learning} learning, ${stats.new} new`}
    >
      <div className="bg-good transition-all" style={{ width: `${pct(stats.mastered)}%` }} />
      <div className="bg-learn transition-all" style={{ width: `${pct(stats.learning)}%` }} />
    </div>
  );
}

export function Legend() {
  const item = (cls: string, label: string) => (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-2.5 w-2.5 rounded-sm ${cls}`} />
      {label}
    </span>
  );
  return (
    <div className="flex gap-4 text-xs text-muted">
      {item("bg-good", "Mastered")}
      {item("bg-learn", "Learning")}
      {item("bg-new", "Not seen")}
    </div>
  );
}

/** Shows the current streak of correct answers; 3 in a row = mastered. */
export function StreakPips({ streak, max = 3 }: { streak: number; max?: number }) {
  const s = Math.min(streak, max);
  return (
    <span className="inline-flex gap-0.5" aria-label={`${s} of ${max} correct in a row`} title={`${s}/${max} correct in a row`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`inline-block h-2 w-2 rounded-full ${i < s ? (s >= max ? "bg-good" : "bg-learn") : "bg-new"}`} />
      ))}
    </span>
  );
}
