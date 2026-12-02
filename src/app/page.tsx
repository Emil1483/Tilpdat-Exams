"use client";

import Link from "next/link";
import { useRef } from "react";
import { FACTS, LECTURES, TOPICS } from "@/lib/data";
import { accuracy, computeStats, statusOf, weakness } from "@/lib/srs";
import { useProgress } from "@/lib/store";
import { Legend, MasteryBar, StreakPips } from "@/components/MasteryBar";
import { ProgressChart } from "@/components/ProgressChart";

export default function Dashboard() {
  const { progress, ready, reset, importJson } = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);

  if (!ready) return <div className="h-64 animate-pulse rounded-xl bg-panel" />;

  const stats = computeStats(progress);
  const weakest = FACTS.filter((f) => statusOf(progress.facts[f.id]) === "learning")
    .sort((a, b) => weakness(progress.facts[b.id]) - weakness(progress.facts[a.id]))
    .slice(0, 8);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `algdat-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const quick = [
    { href: "/practice?mode=unmastered&start=1", label: "Not mastered yet", n: stats.total - stats.mastered },
    { href: "/practice?mode=unseen&start=1", label: "Unseen only", n: stats.new },
    { href: "/practice?mode=weakest&start=1", label: "Weak spots", n: stats.learning },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="rounded-xl border border-line bg-panel p-6">
          <div className="text-sm text-muted">Mastery score</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="text-5xl font-semibold tracking-tight">{Math.round(stats.score * 100)}%</span>
            <span className="text-muted">{stats.mastered} of {stats.total} questions mastered</span>
          </div>
          <MasteryBar stats={stats} className="mt-5 h-3" />
          <div className="mt-3"><Legend /></div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {TOPICS.map((t) => {
              const s = computeStats(progress, FACTS.filter((f) => f.topic === t.id));
              return (
                <Link key={t.id} href={`/practice?t=${t.id}`} className="rounded-lg border border-line p-3 hover:bg-panel-2">
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{t.label}</span>
                    <span className="text-xs text-muted">{s.mastered}/{s.total}</span>
                  </div>
                  <MasteryBar stats={s} className="mt-2 h-1.5" />
                </Link>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted">A question is mastered when your last 3 answers to it were correct. A miss resets it. The score gives partial credit for 1–2 correct in a row.</p>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-6">
          <div className="text-sm text-muted">Practise</div>
          {quick.map((q) => (
            <Link key={q.href} href={q.href} className="flex items-center justify-between rounded-lg border border-line px-4 py-2.5 hover:bg-panel-2">
              <span className="font-medium">{q.label}</span>
              <span className="text-sm text-muted">{q.n}</span>
            </Link>
          ))}
          <Link href="/practice" className="mt-auto rounded-lg bg-accent px-4 py-2.5 text-center font-medium text-accent-ink hover:opacity-90">
            Choose exactly what to practise…
          </Link>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-panel p-6">
        <h2 className="mb-4 font-semibold">Progress over time</h2>
        <ProgressChart sessions={progress.sessions} />
      </section>

      <section className="rounded-xl border border-line bg-panel">
        <h2 className="px-6 pt-5 font-semibold">By lecture</h2>
        <ul className="mt-3 divide-y divide-line">
          {LECTURES.map((l) => {
            const s = computeStats(progress, FACTS.filter((f) => f.lecture === l.id));
            return (
              <li key={l.id} className="grid grid-cols-[2.5rem_1fr] items-center gap-x-3 gap-y-2 px-6 py-3 sm:grid-cols-[2.5rem_1fr_10rem_4rem_10rem]">
                <span className="math text-sm text-muted">F{l.no}</span>
                <div className="min-w-0">
                  <Link href={`/algorithms#lecture-${l.id}`} className="block truncate font-medium hover:text-accent">
                    {l.title}
                    {l.support && <span className="ml-2 rounded bg-panel-2 px-1.5 py-0.5 text-xs font-normal text-muted">støtte</span>}
                  </Link>
                  <div className="truncate text-xs text-muted">{l.en} · {l.clrs}</div>
                </div>
                <div className="col-start-2 sm:col-start-auto"><MasteryBar stats={s} /></div>
                <span className="col-start-2 text-sm text-muted sm:col-start-auto sm:text-right">{s.mastered}/{s.total}</span>
                <div className="col-start-2 flex gap-2 sm:col-start-auto sm:justify-end">
                  <Link href={`/algorithms#lecture-${l.id}`} className="rounded-md border border-line px-2.5 py-1 text-sm hover:bg-panel-2">Learn</Link>
                  <Link href={`/practice?l=${l.id}&start=1`} className="rounded-md border border-line px-2.5 py-1 text-sm hover:bg-panel-2">Practise</Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {weakest.length > 0 && (
        <section className="rounded-xl border border-line bg-panel p-6">
          <h2 className="mb-3 font-semibold">Weak spots</h2>
          <ul className="divide-y divide-line">
            {weakest.map((f) => {
              const st = progress.facts[f.id];
              const acc = accuracy(st);
              return (
                <li key={f.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`/algorithms/${f.algoId}`} className="min-w-0 hover:text-accent">
                    <div className="truncate font-medium">{f.algoName}</div>
                    <div className="truncate text-muted">{f.kind}</div>
                  </Link>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-muted">{acc !== null ? `${Math.round(acc * 100)}% correct` : ""}</span>
                    <StreakPips streak={st.streak} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-2 text-muted">Your data:</span>
        <button onClick={exportData} className="rounded-md border border-line px-3 py-1 hover:bg-panel-2">Export</button>
        <button onClick={() => fileRef.current?.click()} className="rounded-md border border-line px-3 py-1 hover:bg-panel-2">Import</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (!importJson(await file.text())) window.alert("That file isn't a valid progress export.");
            e.target.value = "";
          }}
        />
        <button onClick={() => window.confirm("Reset all progress? This can't be undone.") && reset()} className="rounded-md border border-line px-3 py-1 text-bad hover:bg-bad-soft">
          Reset
        </button>
      </section>
    </div>
  );
}
