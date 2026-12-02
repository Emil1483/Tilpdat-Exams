"use client";

import Link from "next/link";
import { useState } from "react";
import { ALGORITHMS, ALGO_BY_ID, buildOptions, FACTS, isFormula, LECTURE_BY_ID, type Fact } from "@/lib/data";
import { LEARN } from "@/lib/learn";
import { BOOK } from "@/lib/book";
import { BookEmbed } from "@/components/BookEmbed";
import { computeStats, statusOf } from "@/lib/srs";
import { useProgress } from "@/lib/store";
import { MasteryBar, StreakPips } from "@/components/MasteryBar";
import { Player } from "@/viz/Player";
import { GrowthChart } from "@/viz/GrowthChart";
import { vizFor } from "@/viz/registry";

export function AlgorithmView({ id }: { id: string }) {
  const { progress, ready } = useProgress();
  const algo = ALGO_BY_ID.get(id);
  const [hide, setHide] = useState(false);
  if (!algo) {
    return (
      <div className="text-center">
        <p className="text-muted">No algorithm called “{id}”.</p>
        <Link href="/algorithms" className="text-accent hover:underline">All algorithms</Link>
      </div>
    );
  }
  const lec = LECTURE_BY_ID.get(algo.lecture)!;
  const facts = FACTS.filter((f) => f.algoId === id);
  const timeFacts = facts.filter((f) => f.topic === "time");
  const memFacts = facts.filter((f) => f.topic === "memory");
  const concepts = facts.filter((f) => f.topic === "concept");
  const learn = LEARN[id];
  const def = vizFor(id);
  const stats = computeStats(progress, facts);
  const i = ALGORITHMS.findIndex((a) => a.id === id);
  const prev = ALGORITHMS[i - 1], next = ALGORITHMS[i + 1];

  const factRow = (f: Fact) => {
    const st = ready ? progress.facts[f.id] : undefined;
    return (
      <tr key={f.id} className="border-t border-line align-top">
        <td className="py-2 pr-3 text-muted">{f.kind}</td>
        <td className="py-2 pr-3">
          {hide ? <span className="text-xs text-muted">hidden</span> : <span className="math font-medium" title={f.explain}>{f.answer}</span>}
        </td>
        <td className="hidden py-2 pr-3 text-xs text-muted md:table-cell">{hide ? "" : f.explain}</td>
        <td className="py-2 text-right">{statusOf(st) === "new" ? <span className="text-xs text-muted">unseen</span> : <StreakPips streak={st!.streak} />}</td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      <nav className="text-sm text-muted">
        <Link href="/algorithms" className="hover:text-ink">Algorithms</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/algorithms#lecture-${lec.id}`} className="hover:text-ink">F{lec.no} {lec.title}</Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight">{algo.name}</h1>
          <p className="mt-1 max-w-2xl text-muted">{algo.about}</p>
          <p className="mt-1 text-sm text-muted">{algo.ref} · Lecture {lec.no}: {lec.en}</p>
        </div>
        <div className="w-full max-w-xs rounded-xl border border-line bg-panel p-4 sm:w-64">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-muted">Mastered</span>
            <span><b>{ready ? stats.mastered : 0}</b> / {stats.total}</span>
          </div>
          <MasteryBar stats={ready ? stats : { ...stats, mastered: 0, learning: 0, new: stats.total }} className="mt-2 h-2" />
          <Link href={`/practice?a=${id}&mode=all&start=1`} className="mt-3 block rounded-lg bg-accent px-3 py-2 text-center text-sm font-medium text-accent-ink hover:opacity-90">
            Practise these {stats.total} questions
          </Link>
        </div>
      </header>

      {(timeFacts.length > 0 || memFacts.length > 0) && (
        <section className="rounded-xl border border-line bg-panel p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">At a glance</h2>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="accent-[var(--accent)]" /> Hide answers
            </label>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {timeFacts.length > 0 && (
                <tr><td colSpan={4} className="pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-muted">Running time</td></tr>
              )}
              {timeFacts.map(factRow)}
              {memFacts.length > 0 && (
                <tr><td colSpan={4} className="pb-1 pt-4 text-xs font-medium uppercase tracking-wide text-muted">Memory</td></tr>
              )}
              {memFacts.map(factRow)}
            </tbody>
          </table>
        </section>
      )}

      {def && (
        <section>
          <h2 className="mb-2 font-semibold">Animation</h2>
          <Player def={def} />
        </section>
      )}

      {learn && (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-panel p-5">
            <h2 className="mb-2 font-semibold">Why these running times?</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">{learn.why.map((w, k) => <li key={k}>{w}</li>)}</ul>
            {learn.tips && (
              <div className="mt-4 rounded-lg bg-panel-2 p-3 text-sm">
                {learn.tips.map((t, k) => <p key={k}>💡 {t}</p>)}
              </div>
            )}
          </div>
          <div className="self-start rounded-xl border border-line bg-panel p-5">
            <h2 className="mb-2 font-semibold">Memory</h2>
            <p className="text-sm leading-relaxed">{learn.space}</p>
          </div>
        </section>
      )}

      {BOOK[id] && (
        <section>
          <h2 className="mb-2 font-semibold">In the book <span className="text-sm font-normal text-muted">(CLRS, 4th ed.)</span></h2>
          <BookEmbed algoId={id} />
        </section>
      )}

      {def?.measure && (
        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="font-semibold">Growth experiment</h2>
          <p className="mb-3 mt-1 text-sm text-muted">
            The algorithm is run on bigger and bigger inputs and its operations are counted. Compare the measured lines with the dashed reference curves.
          </p>
          <GrowthChart def={def} />
        </section>
      )}

      {concepts.length > 0 && (
        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="font-semibold">Check yourself</h2>
          <p className="mb-3 mt-1 text-sm text-muted">Exam-style questions. Your answers here count towards mastery, just like in Practice.</p>
          <div className="space-y-3">
            {concepts.map((f) => <InlineQuestion key={f.id} fact={f} />)}
          </div>
        </section>
      )}

      <nav className="flex justify-between gap-3 border-t border-line pt-4 text-sm">
        {prev ? <Link href={`/algorithms/${prev.id}`} className="text-accent hover:underline">← {prev.name}</Link> : <span />}
        {next ? <Link href={`/algorithms/${next.id}`} className="text-right text-accent hover:underline">{next.name} →</Link> : <span />}
      </nav>
    </div>
  );
}

function InlineQuestion({ fact }: { fact: Fact }) {
  const { progress, answer, ready } = useProgress();
  const [options, setOptions] = useState<string[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const st = ready ? progress.facts[fact.id] : undefined;
  const formula = isFormula(fact);
  return (
    <div className="rounded-lg border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{fact.question}</p>
        {st && st.seen > 0 && <StreakPips streak={st.streak} />}
      </div>
      {!options ? (
        <button onClick={() => setOptions(buildOptions(fact))} className="mt-2 text-sm text-accent hover:underline">Answer this →</button>
      ) : (
        <div className="mt-3 grid gap-1.5">
          {options.map((o) => {
            const isAns = o === fact.answer;
            const cls = !chosen ? "border-line hover:border-accent hover:bg-panel-2" : isAns ? "border-good bg-good-soft" : o === chosen ? "border-bad bg-bad-soft" : "border-line opacity-50";
            return (
              <button
                key={o}
                disabled={!!chosen}
                onClick={() => { setChosen(o); answer(fact.id, o === fact.answer); }}
                className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${cls} ${formula ? "math" : ""}`}
              >
                {o}
              </button>
            );
          })}
          {chosen && <p className="mt-1 text-sm text-muted">{chosen === fact.answer ? "✓ " : "✗ "}{fact.explain}</p>}
          {chosen && (
            <button onClick={() => { setChosen(null); setOptions(buildOptions(fact)); }} className="justify-self-start text-xs text-accent hover:underline">Try again</button>
          )}
        </div>
      )}
    </div>
  );
}
