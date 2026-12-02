"use client";

import Link from "next/link";
import { useState } from "react";
import { ALGORITHMS, FACTS, LECTURES } from "@/lib/data";
import { computeStats } from "@/lib/srs";
import { useProgress } from "@/lib/store";
import { MasteryBar } from "@/components/MasteryBar";
import { vizFor } from "@/viz/registry";

export default function AlgorithmsIndex() {
  const { progress, ready } = useProgress();
  const [hide, setHide] = useState(false);
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Algorithms</h1>
          <p className="mt-1 text-muted">
            {ALGORITHMS.length} topics, grouped by the lecture where they first appear. Each page has an animation you can step through, explanations and questions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search…"
            className="w-44 rounded-md border border-line bg-panel px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="accent-[var(--accent)]" />
            Hide running times
          </label>
        </div>
      </div>

      {LECTURES.map((l) => {
        const algos = ALGORITHMS.filter((a) => a.lecture === l.id && (!needle || a.name.toLowerCase().includes(needle) || a.about.toLowerCase().includes(needle)));
        if (!algos.length) return null;
        return (
          <section key={l.id} id={`lecture-${l.id}`} className="scroll-mt-4 rounded-xl border border-line bg-panel">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-4">
              <h2 className="font-semibold">
                <span className="math mr-2 text-muted">F{l.no}</span>
                {l.title}
                <span className="ml-2 text-sm font-normal text-muted">{l.en}</span>
                {l.support && <span className="ml-2 rounded bg-panel-2 px-1.5 py-0.5 text-xs font-normal text-muted">støttelitteratur</span>}
              </h2>
              <div className="flex items-center gap-4 text-xs text-muted">
                <span>{l.clrs}</span>
                <Link href={`/practice?l=${l.id}&start=1`} className="text-accent hover:underline">Practise lecture →</Link>
              </div>
            </header>
            <ul className="grid gap-px bg-line sm:grid-cols-2">
              {algos.map((a) => {
                const facts = FACTS.filter((f) => f.algoId === a.id);
                const s = computeStats(progress, facts);
                const times = facts.filter((f) => f.topic === "time").slice(0, 3);
                return (
                  <li key={a.id} className="bg-panel">
                    <Link href={`/algorithms/${a.id}`} className="block h-full px-5 py-4 hover:bg-panel-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium text-accent">{a.name}</span>
                        <span className="shrink-0 text-xs text-muted">{a.ref}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted">{a.about}</p>
                      {!hide && times.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          {times.map((f) => (
                            <span key={f.id}>
                              <span className="text-muted">{f.kind}:</span> <span className="math font-medium">{f.answer}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-3 flex items-center gap-3">
                        <MasteryBar stats={ready ? s : { ...s, mastered: 0, learning: 0, new: s.total }} className="h-1.5" />
                        <span className="shrink-0 text-xs text-muted">{ready ? s.mastered : 0}/{s.total}</span>
                        {vizFor(a.id) && <span className="shrink-0 rounded bg-panel-2 px-1.5 py-0.5 text-[10px] text-muted">animated</span>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
