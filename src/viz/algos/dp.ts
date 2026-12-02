import {
  defineViz, fmtInf, parseLines, parseNumbers, randInt,
  type ArrayScene, type Rand, type Scene, type TableScene, type Tone, type TreeNode,
} from "../core";
import { PQ } from "../pq";

// Debugger semantics: rec.step(line, …) is recorded before that line executes.

const arr = (values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene => ({ kind: "array", values: [...values], ...o });
const yes = (b: boolean) => (b ? "true" : "false");
const sub = (k: number) => String(k).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).join("");

// ───────────── rod cutting ─────────────

interface RodIn { p: number[]; n: number }

const rodPrices = (n: number, r: Rand) => {
  const p: number[] = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    x += randInt(r, 1, 6);
    p.push(x);
  }
  return p;
};

function parseRod(t: string, maxN: number): RodIn {
  const { kv, rest } = parseLines(t);
  const p = parseNumbers(kv.p ?? rest.join(" "), { max: 300 });
  const n = kv.n ? Number(kv.n) : p.length;
  if (!Number.isInteger(n) || n < 1 || n > Math.min(maxN, p.length)) throw new Error(`n must be between 1 and ${Math.min(maxN, p.length)} (one price per length up to n).`);
  return { p, n };
}

const fmtRod = (x: RodIn) => `p = ${x.p.join(" ")}\nn = ${x.n}`;
const CLRS_P = [1, 5, 8, 9, 10, 17, 17, 20, 24, 30];

export const cutRod = defineViz<RodIn>({
  id: "cut-rod",
  title: "CUT-ROD (naive recursion)",
  describe: (x) => `p = ⟨${x.p.slice(0, x.n).join(", ")}⟩, n = ${x.n}`,
  code: [
    "CUT-ROD(p, n)",
    "    if n == 0  return 0",
    "    q = −∞",
    "    for i = 1 to n                   // length of the first piece",
    "        q = max(q, p[i] + CUT-ROD(p, n − i))",
    "    return q",
  ],
  counters: [{ key: "calls", label: "calls" }],
  inputHelp: "p = prices for lengths 1, 2, 3, … and n = rod length (at most 6 here; the call tree has 2ⁿ nodes).",
  parse: (t) => parseRod(t, 6),
  format: fmtRod,
  presets: [
    { label: "n = 3", make: () => ({ p: CLRS_P, n: 3 }) },
    { label: "n = 4", make: () => ({ p: CLRS_P, n: 4 }) },
    { label: "Random prices", make: (n, r) => ({ p: rodPrices(Math.min(n, 6), r), n: Math.min(n, 6) }) },
  ],
  size: { min: 1, max: 6, default: 4 },
  run(x, rec) {
    const nodes = new Map<string, TreeNode>();
    const seen = new Set<number>();
    const sc = (cur: string | null) => (): Scene => ({
      kind: "tree",
      label: "Call tree. Red = a subproblem that was already solved somewhere else (overlapping subproblems)",
      roots: ["r"],
      nodes: [...nodes.values()].map((n) => ({ ...n, tone: n.id === cur ? "active" : n.tone })),
    });
    const go = (n: number, id: string): number => {
      rec.count("calls");
      const repeat = seen.has(n);
      nodes.set(id, { id, label: `${n}`, children: [], tone: repeat ? "bad" : undefined });
      if (id !== "r") nodes.get(id.slice(0, id.lastIndexOf(".")))!.children.push(id);
      rec.enter(`CUT-ROD(p, ${n})`, { n, q: null, i: null });
      rec.step(2, `Test n == 0: ${n} == 0 is ${yes(n === 0)}.${n === 0 ? " Return 0." : ""}${repeat && n > 0 ? ` (CUT-ROD(p, ${n}) was already solved elsewhere, but it is computed again!)` : ""}`, sc(id));
      if (n === 0) {
        nodes.get(id)!.sub = "0";
        seen.add(0);
        rec.leave();
        return 0;
      }
      rec.step(3, `q = −∞.`, sc(id));
      let q = -Infinity;
      rec.set({ q });
      for (let i = 1; ; i++) {
        rec.step(4, i <= n ? `for loop: i = ${i}.` : `for loop: i would become ${i} > n = ${n}, so the loop ends.`, sc(id));
        if (i > n) break;
        rec.set({ i });
        rec.step(5, `Call CUT-ROD(p, ${n - i}): first piece of length ${i} (price ${x.p[i - 1]}), then cut the rest optimally.`, sc(id));
        const v = go(n - i, `${id}.${i}`);
        const nq = Math.max(q, x.p[i - 1] + v);
        rec.step(5, `CUT-ROD(p, ${n - i}) returned ${v}: q = max(${fmtInf(q)}, ${x.p[i - 1]} + ${v}) = ${nq}.`, sc(id));
        q = nq;
        rec.set({ q });
      }
      rec.step(6, `return q = ${q}.`, sc(id));
      seen.add(n);
      const node = nodes.get(id)!;
      node.sub = `r=${q}`;
      if (!repeat) node.tone = "done";
      rec.leave();
      return q;
    };
    rec.step(null, `Call CUT-ROD(p, ${x.n}).`, () => ({ kind: "tree", nodes: [], roots: [] }));
    const best = go(x.n, "r");
    rec.step(null, `Optimal revenue ${best}. ${rec.counters.calls} calls = 2^${x.n}: each length 0 … n − 1 is solved over and over. Memoization would need only n + 1 distinct subproblems.`, sc(null));
  },
  measure: {
    sizes: [2, 4, 6, 8, 10, 12, 14, 16],
    families: [{ label: "Random prices", make: (n, r) => ({ p: rodPrices(n, r), n }) }],
    x: (s) => s.n,
    curves: ["n2", "2n"],
  },
});

export const dpCutRod = defineViz<RodIn>({
  id: "dp-cut-rod",
  title: "BOTTOM-UP-CUT-ROD",
  signature: "BOTTOM-UP-CUT-ROD(p, n)",
  describe: (x) => `p = ⟨${x.p.slice(0, x.n).join(", ")}⟩, n = ${x.n}`,
  code: [
    "let r[0:n] and s[1:n] be new arrays;  r[0] = 0",
    "for j = 1 to n                      // solve subproblems in increasing size",
    "    q = −∞",
    "    for i = 1 to j                   // first piece has length i",
    "        if q < p[i] + r[j − i]",
    "            q = p[i] + r[j − i];  s[j] = i",
    "    r[j] = q",
    "reconstruct:  while n > 0:  print s[n];  n = n − s[n]",
  ],
  counters: [{ key: "ops", label: "inner-loop iterations" }],
  inputHelp: "p = prices for lengths 1, 2, 3, … and n = rod length (at most 12 here).",
  parse: (t) => parseRod(t, 12),
  format: fmtRod,
  presets: [
    { label: "n = 8", make: () => ({ p: CLRS_P, n: 8 }) },
    { label: "Random prices", make: (n, r) => ({ p: rodPrices(Math.min(n, 12), r), n: Math.min(n, 12) }) },
  ],
  size: { min: 1, max: 12, default: 6 },
  run(x, rec) {
    const n = x.n;
    let r: (number | null)[] = [];
    let s: (number | null)[] = [];
    const sc = (tones: { r: number; c: number; tone: Tone }[] = []) => (): TableScene => ({
      kind: "table",
      rowHeaders: ["length i", "price p[i]", "best r[i]", "first cut s[i]"],
      cells: [
        Array.from({ length: n + 1 }, (_, i) => i),
        Array.from({ length: n + 1 }, (_, i) => (i ? x.p[i - 1] : "")),
        Array.from({ length: n + 1 }, (_, i) => r[i] ?? ""),
        Array.from({ length: n + 1 }, (_, i) => (i ? s[i] ?? "" : "")),
      ],
      tones,
    });
    rec.enter("BOTTOM-UP-CUT-ROD(p, n)", { n, j: null, q: null, i: null });
    rec.step(1, "Create r and s; r[0] = 0 (a rod of length 0 earns nothing).", sc());
    r = Array(n + 1).fill(null);
    s = Array(n + 1).fill(null);
    r[0] = 0;
    for (let j = 1; ; j++) {
      rec.step(2, j <= n ? `for loop: j = ${j}.` : `for loop: j would become ${j} > n = ${n}, so the loop ends.`, sc(j <= n ? [{ r: 2, c: j, tone: "active" }] : []));
      if (j > n) break;
      rec.set({ j, i: null, q: null });
      rec.step(3, `q = −∞.`, sc([{ r: 2, c: j, tone: "active" }]));
      let q = -Infinity;
      rec.set({ q });
      for (let i = 1; ; i++) {
        rec.step(4, i <= j ? `for loop: i = ${i}.` : `for loop: i would become ${i} > j = ${j}, so the loop ends.`, sc([{ r: 2, c: j, tone: "active" }]));
        if (i > j) break;
        rec.set({ i });
        rec.count("ops");
        const cand = x.p[i - 1] + (r[j - i] as number);
        const better = q < cand;
        const hl: { r: number; c: number; tone: Tone }[] = [{ r: 1, c: i, tone: "compare" }, { r: 2, c: j - i, tone: "compare" }, { r: 2, c: j, tone: "active" }];
        rec.step(5, `Test q < p[${i}] + r[${j - i}]: ${fmtInf(q)} < ${x.p[i - 1]} + ${r[j - i]} = ${cand} is ${yes(better)}.`, sc(hl));
        if (better) {
          rec.step(6, `q = ${cand};  s[${j}] = ${i}.`, sc([...hl, { r: 3, c: j, tone: "swap" }]));
          q = cand;
          s[j] = i;
          rec.set({ q });
        }
      }
      rec.step(7, `r[${j}] = q = ${q}.`, sc([{ r: 2, c: j, tone: "good" }, { r: 3, c: j, tone: "good" }]));
      r[j] = q;
    }
    let m = n;
    const marks: { r: number; c: number; tone: Tone }[] = [];
    const pieces: number[] = [];
    rec.set({ j: null, i: null, q: null, "n (remaining)": m });
    while (m > 0) {
      const cut = s[m]!;
      marks.push({ r: 3, c: m, tone: "pivot" });
      const mk = [...marks];
      rec.step(8, `n = ${m} > 0: print s[${m}] = ${cut}; n = ${m} − ${cut} = ${m - cut}.`, sc(mk));
      pieces.push(cut);
      m -= cut;
      rec.set({ "n (remaining)": m });
    }
    rec.step(8, `n = 0: the loop ends.`, sc(marks));
    rec.leave();
    rec.step(null, `Pieces ${pieces.join(" + ")} = ${n}, revenue ${r[n]}. The table took ${rec.counters.ops} = n(n+1)/2 inner iterations: Θ(n²).`, sc(marks));
  },
  measure: {
    sizes: [8, 16, 32, 64, 128, 256],
    families: [{ label: "Random prices", make: (n, r) => ({ p: rodPrices(n, r), n }) }],
    x: (s) => s.n,
    curves: ["n", "n2"],
  },
});

// ───────────── LCS ─────────────

interface LcsIn { X: string; Y: string }

const randStr = (n: number, r: Rand, alpha = "ABCD") => Array.from({ length: n }, () => alpha[randInt(r, 0, alpha.length - 1)]).join("");

export const lcs = defineViz<LcsIn>({
  id: "lcs",
  title: "LCS-LENGTH / PRINT-LCS",
  signature: "LCS-LENGTH(X, Y, m, n)",
  describe: (x) => `X = ${x.X}, Y = ${x.Y}, m = ${x.X.length}, n = ${x.Y.length}`,
  code: [
    "for i = 0 to m:  c[i, 0] = 0;   for j = 0 to n:  c[0, j] = 0",
    "for i = 1 to m",
    "    for j = 1 to n",
    "        if x_i == y_j:  c[i, j] = c[i − 1, j − 1] + 1;  b[i, j] = \"↖\"",
    "        elseif c[i − 1, j] ≥ c[i, j − 1]:  c[i, j] = c[i − 1, j];  b[i, j] = \"↑\"",
    "        else  c[i, j] = c[i, j − 1];  b[i, j] = \"←\"",
    "PRINT-LCS: start at (m, n) and follow the arrows; print x_i at every \"↖\"",
  ],
  counters: [{ key: "cells", label: "table cells filled" }, { key: "trace", label: "PRINT-LCS steps" }],
  inputHelp: "X = … and Y = … (letters, at most 10 each).",
  parse(t) {
    const { kv } = parseLines(t);
    const X = (kv.x ?? "").replace(/\s/g, ""), Y = (kv.y ?? "").replace(/\s/g, "");
    if (!X || !Y) throw new Error("Write two lines: X = ABCBDAB and Y = BDCABA.");
    if (X.length > 10 || Y.length > 10) throw new Error("At most 10 characters each.");
    return { X, Y };
  },
  format: (x) => `X = ${x.X}\nY = ${x.Y}`,
  presets: [
    { label: "Classic", make: () => ({ X: "ABCBDAB", Y: "BDCABA" }) },
    { label: "Random", make: (n, r) => ({ X: randStr(Math.min(n, 10), r), Y: randStr(Math.max(1, Math.min(n, 10) - 1), r) }) },
    { label: "Identical", make: (n) => ({ X: "ABCDEFGHIJ".slice(0, Math.min(n, 10)), Y: "ABCDEFGHIJ".slice(0, Math.min(n, 10)) }) },
  ],
  size: { min: 2, max: 10, default: 6 },
  run(x, rec) {
    const m = x.X.length, n = x.Y.length;
    const c: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    const b: string[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(""));
    const filled = Array.from({ length: m + 1 }, () => Array(n + 1).fill(false));
    let out = "";
    const sc = (tones: { r: number; c: number; tone: Tone }[] = [], showOut = false) => (): Scene => ({
      kind: "multi",
      parts: [
        {
          kind: "table",
          colHeaders: ["", "", ...x.Y.split("").map((ch, j) => `${ch}${sub(j + 1)}`)],
          rowHeaders: ["", "", ...x.X.split("").map((ch, i) => `${ch}${sub(i + 1)}`)],
          cells: [
            ["j →", ...Array.from({ length: n + 1 }, (_, j) => j)],
            ...c.map((row, i) => [i, ...row.map((v, j) => (filled[i][j] ? `${b[i][j]}${v}` : ""))]),
          ],
          tones: tones.map((t) => ({ ...t, r: t.r + 1, c: t.c + 1 })),
        },
        ...(showOut ? [{ kind: "note" as const, text: `printed so far: ${out || "(nothing)"}` }] : []),
      ],
    });
    rec.enter("LCS-LENGTH(X, Y, m, n)", { m, n, i: null, j: null });
    rec.step(1, `First column and first row = 0: an empty prefix has an empty LCS.`, sc());
    for (let i = 0; i <= m; i++) filled[i][0] = true;
    for (let j = 0; j <= n; j++) filled[0][j] = true;
    for (let i = 1; ; i++) {
      rec.step(2, i <= m ? `for loop: i = ${i} (x${sub(i)} = ${x.X[i - 1]}).` : `for loop: i would become ${i} > m = ${m}, so the loop ends.`, sc());
      if (i > m) break;
      rec.set({ i, j: null, x_i: x.X[i - 1], y_j: null });
      for (let j = 1; ; j++) {
        rec.step(3, j <= n ? `for loop: j = ${j} (y${sub(j)} = ${x.Y[j - 1]}).` : `for loop: j would become ${j} > n = ${n}, so the loop ends.`, sc(j <= n ? [{ r: i, c: j, tone: "active" }] : []));
        if (j > n) break;
        rec.set({ j, y_j: x.Y[j - 1] });
        rec.count("cells");
        const eq = x.X[i - 1] === x.Y[j - 1];
        rec.step(4, `Test x${sub(i)} == y${sub(j)}: ${x.X[i - 1]} == ${x.Y[j - 1]} is ${yes(eq)}.${eq ? ` c[${i},${j}] = c[${i - 1},${j - 1}] + 1 = ${c[i - 1][j - 1] + 1}, b = ↖.` : ""}`, sc([{ r: i, c: j, tone: "active" }, ...(eq ? [{ r: i - 1, c: j - 1, tone: "compare" as Tone }] : [])]));
        if (eq) {
          c[i][j] = c[i - 1][j - 1] + 1; b[i][j] = "↖"; filled[i][j] = true;
          continue;
        }
        const up = c[i - 1][j] >= c[i][j - 1];
        rec.step(5, `Test c[${i - 1},${j}] ≥ c[${i},${j - 1}]: ${c[i - 1][j]} ≥ ${c[i][j - 1]} is ${yes(up)}.${up ? ` c[${i},${j}] = ${c[i - 1][j]}, b = ↑.` : ""}`, sc([{ r: i, c: j, tone: "active" }, { r: i - 1, c: j, tone: "compare" }, { r: i, c: j - 1, tone: "compare" }]));
        if (up) {
          c[i][j] = c[i - 1][j]; b[i][j] = "↑"; filled[i][j] = true;
          continue;
        }
        rec.step(6, `c[${i},${j}] = c[${i},${j - 1}] = ${c[i][j - 1]}, b = ←.`, sc([{ r: i, c: j, tone: "active" }, { r: i, c: j - 1, tone: "compare" }]));
        c[i][j] = c[i][j - 1]; b[i][j] = "←"; filled[i][j] = true;
      }
    }
    rec.leave();
    rec.enter(`PRINT-LCS(b, X, ${m}, ${n})`, { i: m, j: n });
    let i = m, j = n;
    const path: { r: number; c: number; tone: Tone }[] = [];
    while (i > 0 && j > 0) {
      const a = b[i][j];
      path.push({ r: i, c: j, tone: a === "↖" ? "good" : "pivot" });
      const snap = [...path];
      rec.step(7, a === "↖" ? `b[${i},${j}] = ↖: x${sub(i)} = ${x.X[i - 1]} is part of the LCS. Go to (${i - 1}, ${j - 1}).` : `b[${i},${j}] = ${a}: go to (${a === "↑" ? `${i - 1}, ${j}` : `${i}, ${j - 1}`}).`, sc(snap, true));
      rec.count("trace");
      if (a === "↖") { out = x.X[i - 1] + out; i--; j--; } else if (a === "↑") i--; else j--;
      rec.set({ i, j });
    }
    rec.step(7, `Reached row or column 0: stop.`, sc(path, true));
    rec.leave();
    rec.step(null, `LCS length ${c[m][n]}: "${out}". Filling the table took m·n = ${m * n} constant-time steps: Θ(mn). PRINT-LCS took ${rec.counters.trace ?? 0} ≤ m + n steps.`, sc(path, true));
  },
  measure: {
    sizes: [8, 16, 32, 64, 128, 256],
    families: [{ label: "Random, m = n", make: (n, r) => ({ X: randStr(n, r), Y: randStr(n, r) }) }],
    x: (s) => s.X.length,
    counter: "cells",
    curves: ["n", "n2"],
  },
});

// ───────────── 0-1 knapsack ─────────────

interface KnapIn { W: number; items: { w: number; v: number }[] }

function parseKnap(t: string, maxW: number, maxN: number): KnapIn {
  const { kv, rest } = parseLines(t);
  const W = Number(kv.w);
  if (!Number.isInteger(W) || W < 1 || W > maxW) throw new Error(`Add a line W = capacity (1 to ${maxW}).`);
  const items = rest.map((l) => {
    const [w, v] = l.split(/[\s,]+/).map(Number);
    if (!Number.isFinite(w) || !Number.isFinite(v) || w < 1) throw new Error(`Item lines look like "weight value", got "${l}".`);
    return { w, v };
  });
  if (!items.length || items.length > maxN) throw new Error(`Give between 1 and ${maxN} items.`);
  return { W, items };
}
const fmtKnap = (x: KnapIn) => `W = ${x.W}\n# weight value\n${x.items.map((i) => `${i.w} ${i.v}`).join("\n")}`;
const randItems = (n: number, r: Rand, maxW: number) => Array.from({ length: n }, () => ({ w: randInt(r, 1, maxW), v: randInt(r, 1, 30) }));

export const knapsack = defineViz<KnapIn>({
  id: "knapsack",
  title: "KNAPSACK (0-1, bottom-up)",
  signature: "KNAPSACK(w, v, n, W)",
  describe: (x) => `w = ⟨${x.items.map((i) => i.w).join(", ")}⟩, v = ⟨${x.items.map((i) => i.v).join(", ")}⟩, n = ${x.items.length}, W = ${x.W}`,
  code: [
    "for w = 0 to W:  K[0, w] = 0              // no items: value 0",
    "for i = 1 to n",
    "    for w = 0 to W",
    "        K[i, w] = K[i − 1, w]                  // skip item i",
    "        if w_i ≤ w:  K[i, w] = max(K[i, w], K[i − 1, w − w_i] + v_i)   // take item i",
    "reconstruct: for i = n downto 1, item i is taken if K[i, w] ≠ K[i − 1, w]",
  ],
  counters: [{ key: "cells", label: "table cells" }],
  inputHelp: "W = capacity (≤ 10), then one item per line: weight value (≤ 5 items).",
  parse: (t) => parseKnap(t, 10, 5),
  format: fmtKnap,
  presets: [
    { label: "Example", make: () => ({ W: 7, items: [{ w: 1, v: 1 }, { w: 3, v: 4 }, { w: 4, v: 5 }, { w: 5, v: 7 }] }) },
    { label: "Random", make: (n, r) => ({ W: 8, items: randItems(Math.min(n, 5), r, 5) }) },
  ],
  size: { min: 1, max: 5, default: 4 },
  run(x, rec) {
    const n = x.items.length, W = x.W;
    const K: (number | null)[][] = Array.from({ length: n + 1 }, () => Array(W + 1).fill(null));
    const sc = (tones: { r: number; c: number; tone: Tone }[] = [], note = "") => (): Scene => ({
      kind: "multi",
      parts: [
        {
          kind: "table",
          colHeaders: Array.from({ length: W + 1 }, (_, w) => `w=${w}`),
          rowHeaders: ["i=0", ...x.items.map((it, i) => `i=${i + 1} (w${sub(i + 1)}=${it.w}, v${sub(i + 1)}=${it.v})`)],
          cells: K.map((row) => row.map((v) => v ?? "")),
          tones,
        },
        ...(note ? [{ kind: "note" as const, text: note }] : []),
      ],
    });
    rec.enter("KNAPSACK(w, v, n, W)", { n, W, i: null, w: null });
    rec.step(1, "Row 0: with no items the value is 0 for every capacity.", sc());
    K[0].fill(0);
    for (let i = 1; ; i++) {
      rec.step(2, i <= n ? `for loop: i = ${i} (weight ${x.items[i - 1].w}, value ${x.items[i - 1].v}).` : `for loop: i would become ${i} > n = ${n}, so the loop ends.`, sc());
      if (i > n) break;
      const { w: wi, v: vi } = x.items[i - 1];
      rec.set({ i, w: null, w_i: wi, v_i: vi });
      for (let w = 0; ; w++) {
        rec.step(3, w <= W ? `for loop: w = ${w}.` : `for loop: w would become ${w} > W = ${W}, so the loop ends.`, sc(w <= W ? [{ r: i, c: w, tone: "active" }] : []));
        if (w > W) break;
        rec.set({ w });
        rec.count("cells");
        rec.step(4, `Skip item ${i}: K[${i},${w}] = K[${i - 1},${w}] = ${K[i - 1][w]}.`, sc([{ r: i, c: w, tone: "active" }, { r: i - 1, c: w, tone: "compare" }]));
        K[i][w] = K[i - 1][w];
        const fits = wi <= w;
        const take = fits ? K[i - 1][w - wi]! + vi : null;
        rec.step(5, fits ? `Test w${sub(i)} ≤ w: ${wi} ≤ ${w} is true. Take item ${i}: K[${i - 1},${w - wi}] + ${vi} = ${take}; K[${i},${w}] = max(${K[i][w]}, ${take}) = ${Math.max(K[i][w]!, take!)}.` : `Test w${sub(i)} ≤ w: ${wi} ≤ ${w} is false (item ${i} doesn't fit).`, sc([{ r: i, c: w, tone: "active" }, ...(fits ? [{ r: i - 1, c: w - wi, tone: "c4" as Tone }] : [])]));
        if (fits) K[i][w] = Math.max(K[i][w]!, take!);
      }
    }
    let w = W;
    const taken: number[] = [];
    const marks: { r: number; c: number; tone: Tone }[] = [];
    rec.set({ w: null, w_i: null, v_i: null });
    for (let i = n; i >= 1; i--) {
      const t = K[i][w] !== K[i - 1][w];
      marks.push({ r: i, c: w, tone: t ? "good" : "pivot" });
      const mk = [...marks];
      rec.set({ i, w });
      rec.step(6, `i = ${i}: K[${i},${w}] = ${K[i][w]} ${t ? "≠" : "="} K[${i - 1},${w}] = ${K[i - 1][w]}, so item ${i} is ${t ? `taken (w = ${w} − ${x.items[i - 1].w})` : "not taken"}.`, sc(mk));
      if (t) { taken.push(i); w -= x.items[i - 1].w; }
    }
    rec.leave();
    rec.step(null, `Best value ${K[n][W]} using items ${[...taken].reverse().join(", ") || "none"}. The table has (n + 1)(W + 1) cells → Θ(nW): pseudopolynomial, because W can be exponential in the number of bits used to write it.`, sc(marks, `Taken: ${[...taken].reverse().join(", ") || "none"}`));
  },
  measure: {
    sizes: [16, 32, 64, 128, 256, 512, 1024],
    families: [{ label: "n = 10 items", make: (W, r) => ({ W, items: randItems(10, r, Math.max(1, Math.floor(W / 3))) }) }],
    x: (s) => s.W,
    xLabel: "W",
    counter: "cells",
    curves: ["n", "n2"],
    note: "Doubling W doubles the work. But W needs only lg W bits of input, so as a function of the input size this is exponential.",
  },
});

// ───────────── greedy: activity selection ─────────────

interface Act { s: number; f: number }

function parseActs(t: string): Act[] {
  const acts = t.split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean).map((l) => {
    const [s, f] = l.split(/[\s,]+/).map(Number);
    if (!Number.isFinite(s) || !Number.isFinite(f) || f <= s || s < 0) throw new Error(`Activity lines look like "start finish" with start < finish, got "${l}".`);
    return { s, f };
  });
  if (!acts.length || acts.length > 20) throw new Error("Give between 1 and 20 activities.");
  return acts;
}

export const activitySelector = defineViz<Act[]>({
  id: "activity-selector",
  title: "GREEDY-ACTIVITY-SELECTOR",
  signature: "GREEDY-ACTIVITY-SELECTOR(s, f, n)",
  describe: (a) => `n = ${a.length} activities (s, f): ${a.map((x) => `(${x.s}, ${x.f})`).join(" ")}`,
  code: [
    "sort the activities by finish time (unless they already are)",
    "A = {a₁};  k = 1                        // a₁ finishes first",
    "for m = 2 to n",
    "    if s[m] ≥ f[k]                       // compatible with the last chosen",
    "        A = A ∪ {a_m};  k = m",
    "return A",
  ],
  counters: [{ key: "checks", label: "compatibility checks" }],
  inputHelp: "One activity per line: start finish.",
  parse: parseActs,
  format: (a) => a.map((x) => `${x.s} ${x.f}`).join("\n"),
  presets: [
    { label: "Textbook-style", make: () => [[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [5, 9], [6, 10], [7, 11], [8, 12], [2, 14], [12, 16]].map(([s, f]) => ({ s, f })) },
    { label: "Random", make: (n, r) => Array.from({ length: n }, () => { const s = randInt(r, 0, 16); return { s, f: s + randInt(r, 1, 5) }; }) },
  ],
  size: { min: 2, max: 20, default: 10 },
  run(acts0, rec) {
    let acts = [...acts0];
    const chosen = new Set<number>();
    const rejected = new Set<number>();
    const sc = (cur: number | null, last: number | null = null) => (): Scene => ({
      kind: "intervals",
      items: acts.map((a, i) => ({ label: `a${sub(i + 1)}`, start: a.s, end: a.f, tone: i === cur ? "active" : i === last ? "pivot" : chosen.has(i) ? "good" : rejected.has(i) ? "muted" : undefined })),
    });
    rec.enter("GREEDY-ACTIVITY-SELECTOR(s, f, n)", { n: acts.length, k: null, m: null, "|A|": 0 });
    rec.step(1, `Sort the ${acts.length} activities by finish time (Θ(n lg n) if needed).`, sc(null));
    acts = [...acts].sort((a, b) => a.f - b.f);
    rec.step(2, `A = {a₁} (it finishes first, at ${acts[0].f}); k = 1.`, sc(0));
    chosen.add(0);
    let k = 0;
    rec.set({ k: 1, "|A|": 1 });
    for (let m = 1; ; m++) {
      rec.step(3, m < acts.length ? `for loop: m = ${m + 1}.` : `for loop: m would become ${m + 1} > n = ${acts.length}, so the loop ends.`, sc(m < acts.length ? m : null, k));
      if (m >= acts.length) break;
      rec.set({ m: m + 1, "s[m]": acts[m].s, "f[k]": acts[k].f });
      const ok = acts[m].s >= acts[k].f;
      rec.step(4, `Test s[${m + 1}] ≥ f[${k + 1}]: ${acts[m].s} ≥ ${acts[k].f} is ${yes(ok)}.${ok ? "" : " It overlaps the last chosen activity; skip it."}`, sc(m, k));
      rec.count("checks");
      if (ok) {
        rec.step(5, `Add a${sub(m + 1)} to A; k = ${m + 1}.`, sc(m, k));
        chosen.add(m);
        k = m;
        rec.set({ k: m + 1, "|A|": chosen.size, "f[k]": acts[k].f });
      } else rejected.add(m);
    }
    rec.step(6, `return A: ${chosen.size} activities.`, sc(null));
    rec.leave();
    rec.step(null, `Chose ${chosen.size} activities with one pass: Θ(n) after sorting.`, sc(null));
  },
  measure: {
    sizes: [16, 64, 256, 1024, 4096],
    families: [{ label: "Random", make: (n, r) => Array.from({ length: n }, () => { const s = randInt(r, 0, n); return { s, f: s + randInt(r, 1, 10) }; }) }],
    curves: ["n", "nlgn"],
  },
});

// ───────────── greedy: fractional knapsack ─────────────

export const fractionalKnapsack = defineViz<KnapIn>({
  id: "fractional-knapsack",
  title: "Fractional knapsack",
  signature: "FRACTIONAL-KNAPSACK(w, v, n, W)",
  describe: (x) => `w = ⟨${x.items.map((i) => i.w).join(", ")}⟩, v = ⟨${x.items.map((i) => i.v).join(", ")}⟩, W = ${x.W}`,
  code: [
    "sort the items by value per weight v_i / w_i, highest first",
    "for each item i in that order",
    "    if w_i ≤ remaining capacity:  take all of item i",
    "    else  take the fraction (remaining / w_i) of item i and stop",
  ],
  counters: [{ key: "steps", label: "items considered" }],
  inputHelp: "W = capacity, then one item per line: weight value.",
  parse: (t) => parseKnap(t, 1000, 12),
  format: fmtKnap,
  presets: [
    { label: "Example", make: () => ({ W: 50, items: [{ w: 10, v: 60 }, { w: 20, v: 100 }, { w: 30, v: 120 }] }) },
    { label: "Random", make: (n, r) => ({ W: 20, items: randItems(Math.min(n, 12), r, 10) }) },
  ],
  size: { min: 1, max: 12, default: 5 },
  run(x, rec) {
    let items = x.items.map((it, i) => ({ ...it, i: i + 1, ratio: it.v / it.w, frac: 0 }));
    let cap = x.W, value = 0;
    const sc = (cur: number | null) => (): Scene => ({
      kind: "table",
      label: `Remaining capacity: ${+cap.toFixed(2)}, value so far: ${+value.toFixed(2)}`,
      colHeaders: ["item", "w", "v", "v/w", "taken"],
      cells: items.map((it) => [it.i, it.w, it.v, it.ratio.toFixed(2), it.frac === 0 ? "" : it.frac === 1 ? "all" : it.frac.toFixed(2)]),
      tones: items.flatMap((it, r) => (r === cur ? [0, 1, 2, 3, 4].map((c) => ({ r, c, tone: "active" as Tone })) : it.frac > 0 ? [{ r, c: 4, tone: "good" as Tone }] : [])),
    });
    rec.enter("FRACTIONAL-KNAPSACK(w, v, n, W)", { W: x.W, remaining: cap, value: 0 });
    rec.step(1, `Sort by value per weight, highest first.`, sc(null));
    items = [...items].sort((a, b) => b.ratio - a.ratio);
    for (let k = 0; ; k++) {
      rec.step(2, k < items.length ? `Next item: ${items[k].i} (v/w = ${items[k].ratio.toFixed(2)}).` : "No items left: the loop ends.", sc(k < items.length ? k : null));
      if (k >= items.length) break;
      const it = items[k];
      rec.set({ item: it.i, "w_i": it.w, remaining: +cap.toFixed(2), value: +value.toFixed(2) });
      rec.count("steps");
      const fits = it.w <= cap;
      rec.step(3, `Test w${sub(it.i)} ≤ remaining: ${it.w} ≤ ${+cap.toFixed(2)} is ${yes(fits)}.${fits ? ` Take all of item ${it.i} (+${it.v}).` : ""}`, sc(k));
      if (fits) {
        it.frac = 1; cap -= it.w; value += it.v;
        rec.set({ remaining: +cap.toFixed(2), value: +value.toFixed(2) });
        continue;
      }
      const f = cap / it.w;
      rec.step(4, `Take ${(f * 100).toFixed(0)}% of item ${it.i} (+${(it.v * f).toFixed(2)}); the knapsack is full, so stop.`, sc(k));
      it.frac = f; value += it.v * f; cap = 0;
      rec.set({ remaining: 0, value: +value.toFixed(2) });
      break;
    }
    rec.leave();
    rec.step(null, `Total value ${+value.toFixed(2)}. Sorting dominates: Θ(n lg n). (The greedy choice is safe here only because items can be split.)`, sc(null));
  },
});

// ───────────── greedy: Huffman ─────────────

interface Sym { c: string; f: number }

export const huffman = defineViz<Sym[]>({
  id: "huffman",
  title: "HUFFMAN",
  signature: "HUFFMAN(C)",
  describe: (s) => `C = {${s.map((x) => `${x.c}:${x.f}`).join(", ")}}, n = ${s.length}`,
  code: [
    "n = |C|;  Q = C                        // min-priority queue keyed on freq",
    "for i = 1 to n − 1",
    "    x = EXTRACT-MIN(Q);  y = EXTRACT-MIN(Q)",
    "    z = new node:  z.left = x,  z.right = y,  z.freq = x.freq + y.freq",
    "    INSERT(Q, z)",
    "return EXTRACT-MIN(Q)                   // the root of the code tree",
  ],
  counters: [{ key: "pq", label: "heap comparisons" }, { key: "ops", label: "queue operations" }],
  inputHelp: "Symbols with frequencies, e.g. a:45 b:13 c:12 d:16 e:9 f:5.",
  parse(t) {
    const syms = t.split(/[\s,]+/).filter(Boolean).map((p) => {
      const m = p.match(/^([^:]+):(\d+)$/);
      if (!m) throw new Error(`Write symbols like a:45, got "${p}".`);
      return { c: m[1], f: Number(m[2]) };
    });
    if (syms.length < 2 || syms.length > 12) throw new Error("Give between 2 and 12 symbols.");
    if (new Set(syms.map((s) => s.c)).size !== syms.length) throw new Error("Symbols must be distinct.");
    return syms;
  },
  format: (s) => s.map((x) => `${x.c}:${x.f}`).join(" "),
  presets: [
    { label: "Textbook-style", make: () => [["a", 45], ["b", 13], ["c", 12], ["d", 16], ["e", 9], ["f", 5]].map(([c, f]) => ({ c: c as string, f: f as number })) },
    { label: "Random", make: (n, r) => Array.from({ length: Math.min(n, 12) }, (_, i) => ({ c: "abcdefghijkl"[i], f: randInt(r, 1, 40) })) },
    { label: "Powers of two", make: (n) => Array.from({ length: Math.min(n, 8) }, (_, i) => ({ c: "abcdefgh"[i], f: 2 ** i })) },
  ],
  size: { min: 2, max: 12, default: 6 },
  run(syms, rec) {
    const nodes = new Map<string, TreeNode & { f: number }>();
    const Q = new PQ(rec, "pq");
    let floating: string[] = [];
    const roots = () => [...Q.sorted().map((e) => e.id), ...floating];
    const edgeLabels = () => Object.fromEntries([...nodes.values()].flatMap((n) => n.children.filter((c): c is string => !!c).map((c, k) => [`${n.id}>${c}`, String(k)])));
    const sc = (hl: Record<string, Tone> = {}) => (): Scene => ({
      kind: "multi",
      parts: [
        arr(Q.sorted().map((e) => nodes.get(e.id)!.label), { label: "Q (sorted by freq)", hideIndex: true }),
        { kind: "tree", roots: roots(), nodes: [...nodes.values()].map((n) => ({ ...n, tone: hl[n.id] ?? n.tone })), edgeLabels: edgeLabels() },
      ],
    });
    rec.enter("HUFFMAN(C)", { n: syms.length, i: null, x: null, y: null, "|Q|": null });
    rec.step(1, `n = ${syms.length}; Q = C: every symbol is a one-node tree in the queue.`, sc());
    for (const s of syms) {
      nodes.set(s.c, { id: s.c, label: `${s.c}:${s.f}`, children: [], f: s.f });
      Q.insert(s.c, s.f);
      rec.count("ops");
    }
    rec.set({ "|Q|": Q.size });
    for (let i = 1; ; i++) {
      rec.step(2, i <= syms.length - 1 ? `for loop: i = ${i}.` : `for loop: i would become ${i} > n − 1 = ${syms.length - 1}, so the loop ends.`, sc());
      if (i > syms.length - 1) break;
      rec.set({ i, x: null, y: null, "z.freq": null });
      const peek = Q.sorted().slice(0, 2).map((e) => e.id);
      rec.step(3, `Extract the two least frequent trees: ${nodes.get(peek[0])!.label} and ${nodes.get(peek[1])!.label}.`, sc({ [peek[0]]: "compare", [peek[1]]: "compare" }));
      const x = Q.extractMin(), y = Q.extractMin();
      rec.count("ops", 2);
      floating = [x.id, y.id];
      rec.set({ x: nodes.get(x.id)!.label, y: nodes.get(y.id)!.label, "|Q|": Q.size });
      const z = `z${i}`;
      rec.step(4, `New node z with z.left = x, z.right = y, z.freq = ${x.key} + ${y.key} = ${x.key + y.key}.`, sc({ [x.id]: "compare", [y.id]: "compare" }));
      nodes.set(z, { id: z, label: String(x.key + y.key), children: [x.id, y.id], f: x.key + y.key });
      floating = [z];
      rec.set({ "z.freq": x.key + y.key });
      rec.step(5, `INSERT(Q, z).`, sc({ [z]: "active" }));
      floating = [];
      Q.insert(z, x.key + y.key);
      rec.count("ops");
      rec.set({ "|Q|": Q.size });
    }
    const root = Q.sorted()[0].id;
    rec.step(6, `return EXTRACT-MIN(Q): the root of the code tree.`, sc({ [root]: "good" }));
    rec.leave();
    const codes: [string, string][] = [];
    const walk = (id: string, code: string) => {
      const n = nodes.get(id)!;
      if (!n.children.length) codes.push([id, code || "0"]);
      n.children.forEach((c, i) => c && walk(c, code + i));
    };
    walk(root, "");
    const bits = codes.reduce((s, [c, code]) => s + code.length * syms.find((x) => x.c === c)!.f, 0);
    rec.step(null, `Done: ${syms.length - 1} merges, each with O(lg n) heap work → O(n lg n). Codes: ${codes.map(([c, code]) => `${c}=${code}`).join(", ")}. Total cost Σ f·depth = ${bits} bits.`, sc());
  },
  measure: {
    sizes: [16, 64, 256, 512, 1024],
    families: [{ label: "Random freqs", make: (n, r) => Array.from({ length: n }, (_, i) => ({ c: `s${i}`, f: randInt(r, 1, 1000) })) }],
    curves: ["n", "nlgn"],
  },
});
