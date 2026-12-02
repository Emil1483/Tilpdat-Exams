"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ALGORITHMS, buildOptions, isFormula, LECTURE_BY_ID, LECTURES, TOPICS, type Fact, type LectureId, type Topic } from "@/lib/data";
import { LEARN } from "@/lib/learn";
import { BOOK } from "@/lib/book";
import { BookEmbed } from "@/components/BookEmbed";
import { buildSession, computeStats, grade, selectFacts, type Mode } from "@/lib/srs";
import { useProgress } from "@/lib/store";
import { StreakPips } from "@/components/MasteryBar";
import { Player } from "@/viz/Player";
import { initialInputFor, vizFor } from "@/viz/registry";

interface Item { fact: Fact; options: string[]; retry: boolean }
interface Result { fact: Fact; chosen: string; correct: boolean; streak: number; retry: boolean }
interface Filters { lectures: LectureId[] | null; algos: string[] | null; topics: Topic[] | null; mode: Mode }

const MODES: { id: Mode; label: string; desc: string }[] = [
  { id: "unmastered", label: "Not mastered yet", desc: "Everything without 3 correct answers in a row, weakest first." },
  { id: "unseen", label: "Unseen", desc: "Questions you have never answered." },
  { id: "weakest", label: "Weak spots", desc: "Questions you have answered but not mastered, worst first." },
  { id: "all", label: "Everything", desc: "All questions in the selection, mastered or not." },
];
const SIZES: (number | "all")[] = [10, 20, 40, "all"];
const PREF_KEY = "algdat-trainer:practice-prefs";

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) ?? "{}") as { size?: number | "all"; shuffle?: boolean; repeat?: boolean; viz?: boolean };
  } catch {
    return {};
  }
}

export function Practice({ initial, autoStart }: { initial: Filters; autoStart: boolean }) {
  const { progress, ready, answer, recordSession } = useProgress();
  const [phase, setPhase] = useState<"setup" | "quiz" | "done">("setup");
  const [f, setF] = useState<Filters>(initial);
  const [size, setSize] = useState<number | "all">(20);
  const [shuffle, setShuffle] = useState(true);
  const [repeat, setRepeat] = useState(true);
  const [showViz, setShowViz] = useState(true);
  const [queue, setQueue] = useState<Item[]>([]);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [startScore, setStartScore] = useState(0);
  const [emptyMsg, setEmptyMsg] = useState(false);
  const recorded = useRef(false);
  const autoStarted = useRef(false);

  useEffect(() => {
    const p = loadPrefs();
    /* eslint-disable react-hooks/set-state-in-effect -- restore saved preferences after mount */
    if (p.size !== undefined) setSize(p.size);
    if (p.shuffle !== undefined) setShuffle(p.shuffle);
    if (p.repeat !== undefined) setRepeat(p.repeat);
    if (p.viz !== undefined) setShowViz(p.viz);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const savePrefs = (patch: object) => {
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ ...loadPrefs(), ...patch })); } catch {}
  };

  const start = useCallback(() => {
    const facts = buildSession(progress, { ...f, size, shuffle });
    if (facts.length === 0) {
      setEmptyMsg(true);
      setPhase("setup");
      return;
    }
    setEmptyMsg(false);
    setQueue(facts.map((fact) => ({ fact, options: buildOptions(fact), retry: false })));
    setIdx(0);
    setChosen(null);
    setResults([]);
    setStartScore(computeStats(progress).score);
    recorded.current = false;
    setPhase("quiz");
    window.scrollTo({ top: 0 });
  }, [progress, f, size, shuffle]);

  useEffect(() => {
    if (ready && autoStart && !autoStarted.current) {
      autoStarted.current = true;
      start();
    }
  }, [ready, autoStart, start]);

  const item = queue[idx];

  const choose = useCallback(
    (opt: string) => {
      if (!item || chosen) return;
      const correct = opt === item.fact.answer;
      const next = grade(progress.facts[item.fact.id], correct, Date.now());
      setChosen(opt);
      answer(item.fact.id, correct);
      setResults((r) => [...r, { fact: item.fact, chosen: opt, correct, streak: next.streak, retry: item.retry }]);
      if (!correct && !item.retry && repeat) setQueue((q) => [...q, { fact: item.fact, options: buildOptions(item.fact), retry: true }]);
    },
    [item, chosen, progress, answer, repeat],
  );

  const next = useCallback(() => {
    if (!chosen) return;
    setChosen(null);
    if (idx + 1 >= queue.length) setPhase("done");
    else setIdx(idx + 1);
    window.scrollTo({ top: 0 });
  }, [chosen, idx, queue.length]);

  useEffect(() => {
    if (phase !== "quiz") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      const n = Number(e.key);
      if (!chosen && n >= 1 && item && n <= item.options.length) {
        e.preventDefault();
        choose(item.options[n - 1]);
      } else if (chosen && e.key === "Enter") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, chosen, item, choose, next]);

  useEffect(() => {
    if (phase !== "done" || recorded.current) return;
    recorded.current = true;
    const first = results.filter((r) => !r.retry);
    if (!first.length) return;
    const s = computeStats(progress);
    recordSession({ t: Date.now(), asked: first.length, correct: first.filter((r) => r.correct).length, mastery: s.score, mastered: s.mastered });
  }, [phase, progress, results, recordSession]);

  if (!ready) return <div className="h-64 animate-pulse rounded-xl bg-panel" />;

  // ───────────── Setup ─────────────
  if (phase === "setup") {
    const sel = selectFacts(f);
    const st = computeStats(progress, sel);
    const toggleIn = <T,>(cur: T[] | null, all: T[], v: T): T[] | null => {
      const base = cur ?? [];
      const nxt = base.includes(v) ? base.filter((x) => x !== v) : [...base, v];
      return nxt.length === 0 || nxt.length === all.length ? null : nxt;
    };
    const lectureAlgos = ALGORITHMS.filter((a) => !f.lectures || f.lectures.includes(a.lecture));
    const chip = (on: boolean) => `rounded-full border px-3 py-1 text-sm transition-colors ${on ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:text-ink"}`;
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Practice</h1>
          <p className="mt-1 text-muted">Pick what to practise. A question counts as mastered after 3 correct answers in a row.</p>
        </div>

        <section className="rounded-xl border border-line bg-panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">Lectures</h2>
            <button onClick={() => setF({ ...f, lectures: null, algos: null })} className="text-sm text-accent hover:underline">All</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {LECTURES.map((l) => (
              <button
                key={l.id}
                title={l.en}
                onClick={() => setF({ ...f, algos: null, lectures: f.lectures ? toggleIn(f.lectures, LECTURES.map((x) => x.id), l.id) : [l.id] })}
                className={chip(!f.lectures || f.lectures.includes(l.id))}
              >
                F{l.no} {l.title}
              </button>
            ))}
          </div>
          <details className="mt-4" open={!!f.algos}>
            <summary className="cursor-pointer text-sm font-medium">
              Algorithms {f.algos ? `(${f.algos.length} selected)` : "(all in the selected lectures)"}
            </summary>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {lectureAlgos.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setF({ ...f, algos: f.algos ? toggleIn(f.algos, lectureAlgos.map((x) => x.id), a.id) : [a.id] })}
                  className={`${chip(!f.algos || f.algos.includes(a.id))} !px-2.5 !py-0.5 !text-xs`}
                >
                  {a.name}
                </button>
              ))}
            </div>
            {f.algos && <button onClick={() => setF({ ...f, algos: null })} className="mt-2 text-xs text-accent hover:underline">Clear algorithm selection</button>}
          </details>
        </section>

        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="mb-3 font-medium">Topics</h2>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <button key={t.id} onClick={() => setF({ ...f, topics: f.topics ? toggleIn(f.topics, TOPICS.map((x) => x.id), t.id) : [t.id] })} className={chip(!f.topics || f.topics.includes(t.id))}>
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="mb-3 font-medium">Which questions</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {MODES.map((m) => (
              <button key={m.id} onClick={() => setF({ ...f, mode: m.id })} className={`rounded-lg border p-3 text-left transition-colors ${f.mode === m.id ? "border-accent bg-panel-2" : "border-line hover:bg-panel-2"}`}>
                <div className="font-medium">{m.label}</div>
                <div className="text-sm text-muted">{m.desc}</div>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">How many:</span>
            {SIZES.map((s) => (
              <button key={s} onClick={() => { setSize(s); savePrefs({ size: s }); }} className={`rounded-md border px-3 py-1 ${size === s ? "border-accent bg-panel-2" : "border-line"}`}>
                {s === "all" ? "All" : s}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={shuffle} onChange={(e) => { setShuffle(e.target.checked); savePrefs({ shuffle: e.target.checked }); }} className="accent-[var(--accent)]" /> Shuffle</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={repeat} onChange={(e) => { setRepeat(e.target.checked); savePrefs({ repeat: e.target.checked }); }} className="accent-[var(--accent)]" /> Ask missed questions again at the end</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={showViz} onChange={(e) => { setShowViz(e.target.checked); savePrefs({ viz: e.target.checked }); }} className="accent-[var(--accent)]" /> Show animations</label>
          </div>
        </section>

        <p className="text-sm text-muted">
          Selection: {st.total} questions · {st.mastered} mastered · {st.learning} in progress · {st.new} unseen
        </p>
        {emptyMsg && <p className="rounded-lg bg-panel-2 p-3 text-sm">No questions match. Try another mode, or select more lectures or topics.</p>}
        <button onClick={start} className="w-full rounded-lg bg-accent px-4 py-3 font-medium text-accent-ink hover:opacity-90">Start</button>
      </div>
    );
  }

  // ───────────── Done ─────────────
  if (phase === "done") {
    const first = results.filter((r) => !r.retry);
    const correct = first.filter((r) => r.correct).length;
    const missed = first.filter((r) => !r.correct);
    const endScore = computeStats(progress).score;
    const delta = Math.round((endScore - startScore) * 100);
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="rounded-xl border border-line bg-panel p-6 text-center">
          <div className="text-sm text-muted">Session complete</div>
          <div className="mt-2 text-5xl font-semibold tracking-tight">{correct}/{first.length}</div>
          <div className="mt-2 text-muted">
            Mastery score {Math.round(startScore * 100)}% → <b className="text-ink">{Math.round(endScore * 100)}%</b>
            {delta !== 0 && <span className={delta > 0 ? "text-good" : "text-bad"}> ({delta > 0 ? "+" : ""}{delta})</span>}
          </div>
        </section>
        {missed.length > 0 && (
          <section className="rounded-xl border border-line bg-panel p-5">
            <h2 className="mb-3 font-medium">Your misses</h2>
            <ul className="divide-y divide-line">
              {missed.map((r, i) => (
                <li key={i} className="py-3 text-sm">
                  <Link href={`/algorithms/${r.fact.algoId}`} className="text-xs font-medium text-accent hover:underline">{r.fact.algoName}</Link>
                  <div className="font-medium">{r.fact.question}</div>
                  <div className="mt-1"><span className={isFormula(r.fact) ? "math text-good" : "text-good"}>✓ {r.fact.answer}</span></div>
                  <div><span className={isFormula(r.fact) ? "math text-bad" : "text-bad"}>✗ {r.chosen}</span></div>
                  <p className="mt-1 text-muted">{r.fact.explain}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="flex gap-3">
          <button onClick={start} className="flex-1 rounded-lg bg-accent px-4 py-3 font-medium text-accent-ink hover:opacity-90">Same settings again</button>
          <button onClick={() => setPhase("setup")} className="flex-1 rounded-lg border border-line px-4 py-3 font-medium hover:bg-panel-2">Change settings</button>
          <Link href="/" className="flex-1 rounded-lg border border-line px-4 py-3 text-center font-medium hover:bg-panel-2">Dashboard</Link>
        </div>
      </div>
    );
  }

  // ───────────── Quiz ─────────────
  const fact = item.fact;
  const lec = LECTURE_BY_ID.get(fact.lecture)!;
  const res = chosen ? results[results.length - 1] : null;
  const st = progress.facts[fact.id];
  const right = results.filter((r) => r.correct).length;
  const def = vizFor(fact.algoId);
  const learn = LEARN[fact.algoId];
  const formula = isFormula(fact);
  const topicLabel = TOPICS.find((t) => t.id === fact.topic)!.label;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center gap-3 text-sm text-muted">
        <button onClick={() => setPhase(results.length ? "done" : "setup")} className="hover:text-ink" title="End session">✕</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-2">
          <div className="h-full bg-accent transition-all" style={{ width: `${((idx + (chosen ? 1 : 0)) / queue.length) * 100}%` }} />
        </div>
        <span className="math">{idx + 1}/{queue.length}</span>
        <span className="math text-good">✓{right}</span>
        <span className="math text-bad">✗{results.length - right}</span>
      </div>

      <section className="rounded-xl border border-line bg-panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            F{lec.no} · {lec.title} · {topicLabel}
            {item.retry && <span className="ml-2 rounded bg-learn px-1.5 py-0.5 text-black">again</span>}
          </span>
          {st && st.seen > 0 ? <StreakPips streak={st.streak} /> : <span className="rounded bg-panel-2 px-1.5 py-0.5">first time</span>}
        </div>
        <Link href={`/algorithms/${fact.algoId}`} target="_blank" className="mt-3 inline-block font-medium text-accent hover:underline">{fact.algoName}</Link>
        <h1 className="mt-1 text-xl font-medium leading-snug">{fact.question}</h1>

        <div className={`mt-6 grid gap-2 ${formula ? "sm:grid-cols-2" : ""}`}>
          {item.options.map((opt, i) => {
            const isAnswer = opt === fact.answer;
            const isChosen = opt === chosen;
            let cls = "border-line hover:border-accent hover:bg-panel-2";
            if (chosen) cls = isAnswer ? "border-good bg-good-soft" : isChosen ? "border-bad bg-bad-soft" : "border-line opacity-50";
            return (
              <button key={opt} disabled={!!chosen} onClick={() => choose(opt)} className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${cls}`}>
                <span className="math w-5 shrink-0 text-xs text-muted">{i + 1}</span>
                <span className={formula ? "math text-lg" : "text-[15px]"}>{opt}</span>
                {chosen && isAnswer && <span className="ml-auto text-good">✓</span>}
                {chosen && isChosen && !isAnswer && <span className="ml-auto text-bad">✗</span>}
              </button>
            );
          })}
        </div>

        {res && (
          <div className={`mt-5 rounded-lg p-4 ${res.correct ? "bg-good-soft" : "bg-bad-soft"}`}>
            <div className={`font-medium ${res.correct ? "text-good" : "text-bad"}`}>
              {res.correct ? "Correct" : <>Not quite. The answer is <span className={formula ? "math" : ""}>{fact.answer}</span></>}
            </div>
            <p className="mt-1 text-sm">{fact.explain}</p>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted">
              <StreakPips streak={res.streak} /> {res.streak >= 3 ? "Mastered" : `${Math.min(res.streak, 3)}/3 correct in a row`}
            </div>
          </div>
        )}
        {res && learn && (
          <details className="mt-3 rounded-lg border border-line p-4" open={!res.correct}>
            <summary className="cursor-pointer text-sm font-medium">
              {fact.topic === "memory" ? "Memory use" : fact.topic === "concept" ? "Background" : "Why this running time?"} — {fact.algoName}
            </summary>
            {fact.topic === "memory" ? (
              <p className="mt-2 text-sm">{learn.space}</p>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{learn.why.map((w, i) => <li key={i}>{w}</li>)}</ul>
            )}
            <Link href={`/algorithms/${fact.algoId}`} target="_blank" className="mt-2 inline-block text-sm text-accent hover:underline">Open the algorithm page →</Link>
          </details>
        )}
        {res && BOOK[fact.algoId] && <BookPanel key={fact.id} algoId={fact.algoId} />}
      </section>

      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>{chosen ? "Enter for the next question" : `Keys 1–${item.options.length} to answer`}</span>
        {chosen && (
          <button onClick={next} className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-ink hover:opacity-90">
            {idx + 1 >= queue.length ? "Finish" : "Next"}
          </button>
        )}
      </div>

      {def && (
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-medium">Animation: {def.title}</h2>
            <button onClick={() => { setShowViz(!showViz); savePrefs({ viz: !showViz }); }} className="text-xs text-accent hover:underline">{showViz ? "Hide" : "Show"}</button>
          </div>
          {showViz && <Player key={fact.id} def={def} compact initialText={initialInputFor(fact.id, fact.kind, fact.algoId)} />}
        </section>
      )}
    </div>
  );
}

/** Collapsed by default; the PDF only loads once opened. */
function BookPanel({ algoId }: { algoId: string }) {
  const [open, setOpen] = useState(false);
  const refs = BOOK[algoId];
  return (
    <details className="mt-3 rounded-lg border border-line p-4" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-medium">Read in the book — CLRS {refs.map((r) => r.label.split(" ")[0]).filter((v, i, a) => a.indexOf(v) === i).join(", ")}</summary>
      {open && <div className="mt-3"><BookEmbed algoId={algoId} height={600} /></div>}
    </details>
  );
}
