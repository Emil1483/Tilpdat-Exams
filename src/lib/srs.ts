// Mastery tracking. No scheduling: you decide what to practise and when.
// A fact counts as mastered when your last MASTERY_STREAK answers to it were all correct.

import { FACTS, type Fact, type LectureId, type Topic, shuffle } from "./data";

export const MASTERY_STREAK = 3;

export interface FactState {
  seen: number;
  correct: number;
  streak: number; // consecutive correct answers, most recent first
  last: number; // epoch ms of last answer
  history: boolean[]; // last 10 answers, oldest first
}

export interface SessionRecord {
  t: number;
  asked: number;
  correct: number;
  mastery: number; // 0..1 score after the session
  mastered: number;
}

export interface Progress {
  version: 2;
  facts: Record<string, FactState>;
  sessions: SessionRecord[];
}

export const emptyProgress = (): Progress => ({ version: 2, facts: {}, sessions: [] });

/** Accepts the current format and the older v1 (spaced-repetition) format. */
export function migrate(raw: unknown): Progress | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as { version?: number; facts?: Record<string, Record<string, unknown>>; sessions?: SessionRecord[] };
  if (!p.facts || !Array.isArray(p.sessions)) return null;
  if (p.version === 2) return p as unknown as Progress;
  if (p.version === 1) {
    const facts: Record<string, FactState> = {};
    for (const [id, s] of Object.entries(p.facts)) {
      const level = Number(s.level ?? 0);
      const lastCorrect = Boolean(s.lastCorrect);
      facts[id] = {
        seen: Number(s.seen ?? 0),
        correct: Number(s.correct ?? 0),
        streak: lastCorrect ? (level >= 4 ? 3 : level >= 2 ? 2 : 1) : 0,
        last: Number(s.last ?? 0),
        history: [],
      };
    }
    return { version: 2, facts, sessions: p.sessions };
  }
  return null;
}

export type Status = "new" | "learning" | "mastered";

export function statusOf(s: FactState | undefined): Status {
  if (!s || s.seen === 0) return "new";
  return s.streak >= MASTERY_STREAK ? "mastered" : "learning";
}

export function grade(prev: FactState | undefined, correct: boolean, now: number): FactState {
  const b = prev ?? { seen: 0, correct: 0, streak: 0, last: 0, history: [] };
  return {
    seen: b.seen + 1,
    correct: b.correct + (correct ? 1 : 0),
    streak: correct ? b.streak + 1 : 0,
    last: now,
    history: [...b.history, correct].slice(-10),
  };
}

export interface Stats {
  total: number;
  new: number;
  learning: number;
  mastered: number;
  score: number; // 0..1: average of min(streak, 3)/3
}

export function computeStats(p: Progress, facts: Fact[] = FACTS): Stats {
  let n = 0, l = 0, m = 0, sum = 0;
  for (const f of facts) {
    const s = p.facts[f.id];
    const st = statusOf(s);
    if (st === "new") n++;
    else if (st === "learning") l++;
    else m++;
    sum += Math.min(s?.streak ?? 0, MASTERY_STREAK) / MASTERY_STREAK;
  }
  return { total: facts.length, new: n, learning: l, mastered: m, score: facts.length ? sum / facts.length : 0 };
}

export type Mode = "unmastered" | "unseen" | "weakest" | "all";

export interface SessionOptions {
  size: number | "all";
  lectures: LectureId[] | null; // null = all
  algos: string[] | null; // null = all
  topics: Topic[] | null; // null = all
  mode: Mode;
  shuffle: boolean;
}

export function selectFacts(opts: Pick<SessionOptions, "lectures" | "algos" | "topics">): Fact[] {
  return FACTS.filter(
    (f) =>
      (!opts.lectures || opts.lectures.includes(f.lecture)) &&
      (!opts.algos || opts.algos.includes(f.algoId)) &&
      (!opts.topics || opts.topics.includes(f.topic)),
  );
}

export function buildSession(p: Progress, opts: SessionOptions): Fact[] {
  const pool = selectFacts(opts);
  const st = (f: Fact) => p.facts[f.id];
  let chosen: Fact[];
  switch (opts.mode) {
    case "unseen":
      chosen = pool.filter((f) => statusOf(st(f)) === "new");
      break;
    case "weakest":
      chosen = pool.filter((f) => statusOf(st(f)) === "learning").sort((a, b) => weakness(st(b)) - weakness(st(a)));
      break;
    case "unmastered":
      chosen = pool.filter((f) => statusOf(st(f)) !== "mastered").sort((a, b) => weakness(st(b)) - weakness(st(a)));
      break;
    default:
      chosen = [...pool];
  }
  if (opts.size !== "all") chosen = chosen.slice(0, opts.size);
  return opts.shuffle ? shuffle(chosen) : chosen;
}

/** Higher = weaker. Unseen facts rank between shaky and nearly-mastered ones. */
export function weakness(s: FactState | undefined): number {
  if (!s || s.seen === 0) return 3;
  const acc = s.correct / s.seen;
  return (MASTERY_STREAK - Math.min(s.streak, MASTERY_STREAK)) * 2 + (1 - acc) * 3;
}

export function accuracy(s: FactState | undefined) {
  return s && s.seen ? s.correct / s.seen : null;
}
