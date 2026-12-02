import {
  descArr, defineViz, mulberry32, parseLines, parseNumbers, randInt, randomArray,
  type ArrayScene, type Rand, type Rec, type Scene, type Tone,
} from "../core";
import { fmtArr } from "./sorting";

// Debugger semantics: rec.step(line, …) is recorded before that line executes.

const arr = (values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene => ({ kind: "array", values: [...values], ...o });
const yes = (b: boolean) => (b ? "true" : "false");

// ───────────── COUNTING-SORT ─────────────

export const countingSort = defineViz<number[]>({
  id: "counting-sort",
  title: "COUNTING-SORT",
  signature: "COUNTING-SORT(A, n, k)",
  describe: (A) => `${descArr(A)}, k = ${Math.max(...A)}`,
  code: [
    "let B[1:n] and C[0:k] be new arrays",
    "for i = 0 to k:  C[i] = 0",
    "for j = 1 to n:  C[A[j]] = C[A[j]] + 1        // C[i] = #elements equal to i",
    "for i = 1 to k:  C[i] = C[i] + C[i − 1]        // C[i] = #elements ≤ i",
    "for j = n downto 1                              // backwards ⇒ stable",
    "    B[C[A[j]]] = A[j]",
    "    C[A[j]] = C[A[j]] − 1",
  ],
  counters: [{ key: "ops", label: "loop iterations" }],
  inputHelp: "Whole numbers from 0 to 20. k is the largest value.",
  parse(t) {
    const a = parseNumbers(t, { max: 24 });
    if (a.some((x) => x < 0 || x > 20)) throw new Error("Use whole numbers from 0 to 20.");
    return a;
  },
  format: fmtArr,
  presets: [
    { label: "Random (k = 5)", make: (n, r) => Array.from({ length: n }, () => randInt(r, 0, 5)) },
    { label: "Random (k = 9)", make: (n, r) => Array.from({ length: n }, () => randInt(r, 0, 9)) },
    { label: "Few values, big k", make: (n, r) => Array.from({ length: n }, () => (r() < 0.5 ? 0 : 20)) },
  ],
  size: { min: 2, max: 16, default: 8 },
  run(A, rec) {
    const n = A.length;
    const k = Math.max(...A);
    let B: (number | null)[] = [];
    let C: (number | null)[] = [];
    let jp = -1; // 0-based pointer into A
    const view = (o: { a?: Record<number, Tone>; c?: Record<number, Tone>; b?: Record<number, Tone> } = {}) => (): Scene => ({
      kind: "multi",
      parts: [
        arr(A, { label: "A", tones: o.a, pointers: jp >= 0 ? [{ at: jp, label: "j" }] : [] }),
        arr(C, { label: `C[0:${k}]`, base: 0, tones: o.c }),
        arr(B, { label: "B (output)", tones: o.b }),
      ],
    });
    rec.enter("COUNTING-SORT(A, n, k)", { n, k, i: null, j: null });
    rec.step(1, `Create B[1:${n}] and C[0:${k}].`, view());
    B = Array(n).fill(null);
    C = Array(k + 1).fill(null);
    for (let i = 0; i <= k; i++) {
      rec.set({ i, j: null });
      rec.step(2, `i = ${i}: C[${i}] = 0.`, view({ c: { [i]: "active" } }));
      C[i] = 0;
      rec.count("ops");
    }
    for (let j = 0; j < n; j++) {
      jp = j;
      rec.set({ i: null, j: j + 1 });
      rec.step(3, `j = ${j + 1}: A[${j + 1}] = ${A[j]}, so C[${A[j]}] = ${C[A[j]]} + 1 = ${C[A[j]]! + 1}.`, view({ a: { [j]: "active" }, c: { [A[j]]: "swap" } }));
      C[A[j]]!++;
      rec.count("ops");
    }
    jp = -1;
    for (let i = 1; i <= k; i++) {
      rec.set({ i, j: null });
      rec.step(4, `i = ${i}: C[${i}] = C[${i}] + C[${i - 1}] = ${C[i]} + ${C[i - 1]} = ${C[i]! + C[i - 1]!}.`, view({ c: { [i]: "swap", [i - 1]: "compare" } }));
      C[i]! += C[i - 1]!;
      rec.count("ops");
    }
    rec.set({ i: null });
    for (let j = n - 1; j >= 0; j--) {
      rec.step(5, `for loop: j = ${j + 1}.`, view());
      jp = j;
      rec.set({ j: j + 1 });
      const pos = C[A[j]]!;
      rec.step(6, `B[C[A[${j + 1}]]] = B[C[${A[j]}]] = B[${pos}] = ${A[j]}.`, view({ a: { [j]: "active" }, c: { [A[j]]: "compare" }, b: { [pos - 1]: "good" } }));
      B[pos - 1] = A[j];
      rec.step(7, `C[${A[j]}] = ${pos} − 1 = ${pos - 1}.`, view({ c: { [A[j]]: "swap" } }));
      C[A[j]] = pos - 1;
      rec.count("ops");
    }
    rec.step(5, `for loop: j would become 0, so the loop ends.`, view());
    jp = -1;
    rec.leave();
    rec.step(null, `Done: ${rec.counters.ops} iterations = (k + 1) + n + k + n = Θ(n + k). No two elements were ever compared.`, view({ b: Object.fromEntries(B.map((_, i) => [i, "done"])) as Record<number, Tone> }));
  },
  measure: {
    sizes: [16, 32, 64, 128, 256, 512],
    families: [
      { label: "k = 10", make: (n, r) => Array.from({ length: n }, () => randInt(r, 0, 10)) },
      { label: "k = n", make: (n, r) => Array.from({ length: n }, () => randInt(r, 0, n)) },
      { label: "k = n²/16", make: (n, r) => Array.from({ length: n }, (_, i) => (i === 0 ? (n * n) / 16 : randInt(r, 0, (n * n) / 16))) },
    ],
    curves: ["n", "n2"],
    note: "With k = O(n) the cost is linear. When k grows like n², the k-term dominates.",
  },
});

// ───────────── RADIX-SORT ─────────────

export const radixSort = defineViz<number[]>({
  id: "radix-sort",
  title: "RADIX-SORT",
  describe: (A) => `${descArr(A)}, d = ${Math.max(1, ...A.map((x) => String(x).length))} decimal digits`,
  code: [
    "RADIX-SORT(A, n, d)",
    "    for i = 1 to d                      // least significant digit first",
    "        STABLE-SORT-ON-DIGIT(A, i)      // e.g. COUNTING-SORT with k = 10",
    "STABLE-SORT-ON-DIGIT(A, i)",
    "    for each x in A, in order:  append x to bucket[digit i of x]",
    "    A = bucket[0] + bucket[1] + … + bucket[9]",
  ],
  counters: [{ key: "ops", label: "steps (n + k per pass)" }],
  inputHelp: "Non-negative whole numbers. d = number of decimal digits in the largest one, k = 10.",
  parse(t) {
    const a = parseNumbers(t, { max: 24 });
    if (a.some((x) => x < 0 || x > 99999)) throw new Error("Use numbers from 0 to 99999.");
    return a;
  },
  format: fmtArr,
  presets: [
    { label: "3 digits", make: (n, r) => Array.from({ length: n }, () => randInt(r, 100, 999)) },
    { label: "2 digits", make: (n, r) => Array.from({ length: n }, () => randInt(r, 10, 99)) },
    { label: "Binary-like", make: (n, r) => Array.from({ length: n }, () => Number([0, 0, 0].map(() => (r() < 0.5 ? 0 : 1)).join(""))) },
  ],
  size: { min: 2, max: 14, default: 8 },
  run(A0, rec) {
    let A = [...A0];
    const n = A.length;
    const d = Math.max(1, ...A.map((x) => String(x).length));
    const pad = (x: number) => String(x).padStart(d, "0");
    const digit = (x: number, i: number) => Math.floor(x / 10 ** i) % 10;
    let buckets: number[][] | null = null;
    let pass = -1;
    const view = (cur: number | null = null) => (): Scene => ({
      kind: "multi",
      parts: [
        arr(A.map(pad), { label: pass >= 0 ? `A — sorting on digit ${pass + 1} from the right` : "A", tones: cur !== null ? { [cur]: "active" } : {} }),
        ...(pass >= 0 ? [arr(A.map((x) => digit(x, pass)), { label: `digit ${pass + 1}`, hideIndex: true, tones: cur !== null ? { [cur]: "compare" as Tone } : {} })] : []),
        ...(buckets ? [{
          kind: "table" as const,
          label: "Buckets (stable: earlier elements stay first)",
          rowHeaders: buckets.map((_, b) => String(b)),
          cells: buckets.map((b) => (b.length ? b.map(pad) : ["·"])),
        }] : []),
      ],
    });
    rec.enter("RADIX-SORT(A, n, d)", { n, d, i: null });
    for (let i = 0; i < d; i++) {
      rec.step(2, `for loop: i = ${i + 1}.`, view());
      rec.set({ i: i + 1 });
      rec.step(3, `Call STABLE-SORT-ON-DIGIT(A, ${i + 1}).`, view());
      rec.enter(`STABLE-SORT-ON-DIGIT(A, ${i + 1})`, { i: i + 1, x: null, digit: null });
      pass = i;
      buckets = Array.from({ length: 10 }, () => []);
      for (let j = 0; j < n; j++) {
        const x = A[j];
        rec.set({ x: pad(x), digit: digit(x, i) });
        rec.step(5, `x = ${pad(x)} has digit ${digit(x, i)}: append it to bucket ${digit(x, i)}.`, view(j));
        buckets[digit(x, i)].push(x);
        rec.count("ops");
      }
      rec.set({ x: null, digit: null });
      rec.step(6, `Concatenate buckets 0 … 9.`, view());
      A = buckets.flat();
      rec.count("ops", 10);
      buckets = null;
      rec.leave();
      rec.step(3, `STABLE-SORT-ON-DIGIT returned: A is sorted on its last ${i + 1} digit${i ? "s" : ""}.`, () => arr(A.map(pad), { ranges: [{ from: 0, to: n - 1, tone: "done", label: `sorted on ${i + 1} digit${i ? "s" : ""}` }] }));
    }
    rec.step(2, `for loop: i would become ${d + 1} > d = ${d}, so the loop ends.`, view());
    rec.leave();
    pass = -1;
    rec.step(null, `Done after d = ${d} passes, each Θ(n + k): Θ(d(n + k)) = ${rec.counters.ops} steps.`, view());
  },
  measure: {
    sizes: [16, 32, 64, 128, 256, 512],
    families: [
      { label: "d = 3", make: (n, r) => Array.from({ length: n }, () => randInt(r, 100, 999)) },
      { label: "d = 5", make: (n, r) => Array.from({ length: n }, () => randInt(r, 10000, 99999)) },
    ],
    curves: ["n", "nlgn"],
  },
});

// ───────────── BUCKET-SORT ─────────────

export const bucketSort = defineViz<number[]>({
  id: "bucket-sort",
  title: "BUCKET-SORT",
  signature: "BUCKET-SORT(A, n)",
  describe: (A) => descArr(A),
  code: [
    "let B[0:n − 1] be a new array of empty lists",
    "for i = 1 to n:  insert A[i] into list B[⌊n · A[i]⌋]",
    "for i = 0 to n − 1:  sort list B[i] with INSERTION-SORT",
    "concatenate B[0], B[1], …, B[n − 1] in order",
  ],
  counters: [{ key: "ops", label: "steps (n + insertion-sort comparisons)" }],
  inputHelp: "Numbers in [0, 1), e.g. 0.78 0.17 0.39.",
  parse(t) {
    const a = parseNumbers(t, { max: 20, int: false });
    if (a.some((x) => x < 0 || x >= 1)) throw new Error("All numbers must be in [0, 1).");
    return a;
  },
  format: (a) => a.join(" "),
  presets: [
    { label: "Uniform", make: (n, r) => Array.from({ length: n }, () => Math.floor(r() * 100) / 100) },
    { label: "Clustered (bad)", make: (n, r) => Array.from({ length: n }, () => Math.floor(r() * 9) / 100 + 0.01) },
  ],
  size: { min: 2, max: 16, default: 10 },
  run(A, rec) {
    const n = A.length;
    let B: number[][] | null = null;
    let out: number[] | null = null;
    const view = (cur: number | null, hb: number | null) => (): Scene => ({
      kind: "multi",
      parts: [
        arr(A, { label: "A", tones: cur !== null ? { [cur]: "active" } : {} }),
        {
          kind: "table", label: "B[i] holds the values in [i/n, (i+1)/n)",
          rowHeaders: Array.from({ length: n }, (_, i) => `B[${i}]`),
          cells: Array.from({ length: n }, (_, i) => (B && B[i].length ? B[i] : [B ? "·" : ""])),
          tones: hb !== null && B ? B[hb].map((_, c) => ({ r: hb, c, tone: "compare" as Tone })) : [],
        },
        arr(out ?? [], { label: "Output" }),
      ],
    });
    rec.enter("BUCKET-SORT(A, n)", { n, i: null });
    rec.step(1, `Create ${n} empty buckets B[0] … B[${n - 1}].`, view(null, null));
    B = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      const b = Math.floor(n * A[i]);
      rec.set({ i: i + 1, "A[i]": A[i], "⌊n·A[i]⌋": b });
      rec.step(2, `i = ${i + 1}: ⌊${n} · ${A[i]}⌋ = ${b}, so insert ${A[i]} into B[${b}].`, view(i, b));
      B[b].push(A[i]);
      rec.count("ops");
    }
    rec.set({ "A[i]": null, "⌊n·A[i]⌋": null });
    for (let i = 0; i < n; i++) {
      rec.set({ i, "|B[i]|": B[i].length });
      rec.step(3, `i = ${i}: INSERTION-SORT the ${B[i].length} element${B[i].length === 1 ? "" : "s"} of B[${i}].`, view(null, i));
      const list = B[i];
      for (let a = 1; a < list.length; a++) {
        const key = list[a];
        let j = a - 1;
        while (j >= 0) {
          rec.count("ops");
          if (list[j] <= key) break;
          list[j + 1] = list[j];
          j--;
        }
        list[j + 1] = key;
      }
    }
    rec.set({ i: null, "|B[i]|": null });
    rec.step(4, `Concatenate the buckets in order.`, view(null, null));
    out = B.flat();
    rec.leave();
    rec.step(null, `Done. Bucket sizes: ${B.map((b) => b.length).join(", ")}. The insertion sorts cost Σ nᵢ², which is Θ(n) on average for uniform input but Θ(n²) if everything lands in one bucket.`, view(null, null));
  },
  measure: {
    sizes: [16, 32, 64, 128, 256, 512],
    families: [
      { label: "Uniform", make: (n, r) => Array.from({ length: n }, () => r()) },
      { label: "All in one bucket", make: (n, r) => Array.from({ length: n }, () => r() / n) },
    ],
    curves: ["n", "n2"],
  },
});

// ───────────── RANDOMIZED-SELECT ─────────────

interface SelIn { A: number[]; i: number; seed: number }

function randPartition(A: number[], p: number, r: number, rand: Rand, rec: Rec) {
  const k = randInt(rand, p, r);
  [A[k], A[r]] = [A[r], A[k]];
  const x = A[r];
  let i = p - 1;
  for (let j = p; j < r; j++) {
    rec.count("cmp");
    if (A[j] <= x) {
      i++;
      [A[i], A[j]] = [A[j], A[i]];
    }
  }
  [A[i + 1], A[r]] = [A[r], A[i + 1]];
  return i + 1;
}

export const randomizedSelect = defineViz<SelIn>({
  id: "randomized-select",
  title: "RANDOMIZED-SELECT",
  describe: (x) => `${descArr(x.A)}, i = ${x.i}, random seed ${x.seed}; first call RANDOMIZED-SELECT(A, 1, ${x.A.length}, ${x.i})`,
  code: [
    "RANDOMIZED-SELECT(A, p, r, i)",
    "    if p == r  return A[p]",
    "    q = RANDOMIZED-PARTITION(A, p, r)",
    "    k = q − p + 1                        // rank of the pivot in A[p:r]",
    "    if i == k  return A[q]",
    "    elseif i < k  return RANDOMIZED-SELECT(A, p, q − 1, i)",
    "    else  return RANDOMIZED-SELECT(A, q + 1, r, i − k)",
  ],
  counters: [{ key: "cmp", label: "comparisons" }],
  inputHelp: "Line 1: numbers. Then i = 3 (find the 3rd smallest) and optionally seed = 5.",
  parse(t) {
    const { kv, rest } = parseLines(t);
    const A = parseNumbers(rest.join(" "), { max: 32 });
    const i = kv.i ? Number(kv.i) : Math.ceil(A.length / 2);
    if (!Number.isInteger(i) || i < 1 || i > A.length) throw new Error(`i must be between 1 and ${A.length}.`);
    return { A, i, seed: kv.seed ? Number(kv.seed) : 1 };
  },
  format: (x) => `${fmtArr(x.A)}\ni = ${x.i}\nseed = ${x.seed}`,
  presets: [
    { label: "Median of random", make: (n, r) => ({ A: randomArray(n, r), i: Math.ceil(n / 2), seed: randInt(r, 1, 999) }) },
    { label: "Minimum", make: (n, r) => ({ A: randomArray(n, r), i: 1, seed: randInt(r, 1, 999) }) },
  ],
  size: { min: 2, max: 24, default: 11 },
  run(x, rec) {
    const A = [...x.A];
    const rand = mulberry32(x.seed);
    const view = (p: number, r: number, mark: Record<number, Tone> = {}) => () => arr(A, {
      tones: { ...Object.fromEntries(A.map((_, k) => [k, k < p || k > r ? "muted" : "none"])), ...mark } as Record<number, Tone>,
      ranges: [{ from: p, to: r, tone: "active", label: `A[${p + 1}:${r + 1}]` }],
    });
    const sel = (p: number, r: number, i: number): number => {
      rec.enter(`RANDOMIZED-SELECT(A, ${p + 1}, ${r + 1}, ${i})`, { p: p + 1, r: r + 1, i, q: null, k: null });
      rec.step(2, `Test p == r: ${p + 1} == ${r + 1} is ${yes(p === r)}.${p === r ? ` Return A[${p + 1}] = ${A[p]}.` : ""}`, view(p, r, p === r ? { [p]: "good" } : {}));
      if (p === r) { rec.leave(); return A[p]; }
      rec.step(3, `Partition A[${p + 1}:${r + 1}] around a random pivot.`, view(p, r));
      const q = randPartition(A, p, r, rand, rec);
      rec.set({ q: q + 1 });
      const k = q - p + 1;
      rec.step(4, `The pivot ${A[q]} landed at q = ${q + 1}: k = q − p + 1 = ${k}.`, view(p, r, { [q]: "pivot" }));
      rec.set({ k });
      rec.step(5, `Test i == k: ${i} == ${k} is ${yes(i === k)}.${i === k ? ` Return A[${q + 1}] = ${A[q]}.` : ""}`, view(p, r, { [q]: i === k ? "good" : "pivot" }));
      if (i === k) { rec.leave(); return A[q]; }
      let res: number;
      if (i < k) {
        rec.step(6, `Test i < k: ${i} < ${k} is true. Call RANDOMIZED-SELECT(A, ${p + 1}, ${q}, ${i}) on the left part.`, view(p, r, { [q]: "pivot" }));
        res = sel(p, q - 1, i);
        rec.step(6, `Returned ${res}; return it.`, view(p, r));
      } else {
        rec.step(6, `Test i < k: ${i} < ${k} is false.`, view(p, r, { [q]: "pivot" }));
        rec.step(7, `Call RANDOMIZED-SELECT(A, ${q + 2}, ${r + 1}, ${i - k}) on the right part.`, view(p, r, { [q]: "pivot" }));
        res = sel(q + 1, r, i - k);
        rec.step(7, `Returned ${res}; return it.`, view(p, r));
      }
      rec.leave();
      return res;
    };
    rec.step(null, `Call RANDOMIZED-SELECT(A, 1, ${A.length}, ${x.i}): find the ${x.i}. smallest element.`, view(0, A.length - 1));
    const v = sel(0, A.length - 1, x.i);
    rec.step(null, `Answer: ${v}. ${rec.counters.cmp ?? 0} comparisons for n = ${A.length}. Only one side is recursed into, so the work shrinks geometrically: expected Θ(n).`, () => arr(A));
  },
  measure: {
    sizes: [32, 64, 128, 256, 512, 1024],
    families: [{ label: "Random (median)", make: (n, r) => ({ A: randomArray(n, r, 1000), i: Math.ceil(n / 2), seed: randInt(r, 1, 9999) }) }],
    x: (s) => s.A.length,
    curves: ["n", "nlgn", "n2"],
  },
});

// ───────────── SELECT (median of medians) ─────────────

interface DSelIn { A: number[]; i: number }

function insertionSortRange(A: number[], p: number, r: number, rec: Rec) {
  for (let a = p + 1; a <= r; a++) {
    const key = A[a];
    let j = a - 1;
    while (j >= p) {
      rec.count("cmp");
      if (A[j] <= key) break;
      A[j + 1] = A[j];
      j--;
    }
    A[j + 1] = key;
  }
}

export const select = defineViz<DSelIn>({
  id: "select",
  title: "SELECT (median of medians)",
  describe: (x) => `${descArr(x.A)}, i = ${x.i}`,
  code: [
    "SELECT(A, i)",
    "    if n ≤ 5:  sort A and return its i-th element",
    "    divide A into ⌈n/5⌉ groups of 5 and sort each group",
    "    x = SELECT(medians of the groups, ⌈#groups/2⌉)   // median of medians",
    "    partition A around x;  k = rank of x",
    "    if i == k  return x",
    "    elseif i < k  return SELECT(low side, i)",
    "    else  return SELECT(high side, i − k)",
  ],
  counters: [{ key: "cmp", label: "comparisons" }],
  inputHelp: "Line 1: numbers. Line 2: i = rank to find.",
  parse(t) {
    const { kv, rest } = parseLines(t);
    const A = parseNumbers(rest.join(" "), { max: 40 });
    const i = kv.i ? Number(kv.i) : Math.ceil(A.length / 2);
    if (!Number.isInteger(i) || i < 1 || i > A.length) throw new Error(`i must be between 1 and ${A.length}.`);
    return { A, i };
  },
  format: (x) => `${fmtArr(x.A)}\ni = ${x.i}`,
  presets: [
    { label: "Median of random", make: (n, r) => ({ A: randomArray(n, r), i: Math.ceil(n / 2) }) },
    { label: "Sorted input", make: (n, r) => ({ A: randomArray(n, r).sort((a, b) => a - b), i: Math.ceil(n / 2) }) },
  ],
  size: { min: 6, max: 30, default: 17 },
  run(x, rec) {
    const groupsOf = (n: number) => Array.from({ length: Math.ceil(n / 5) }, (_, g) => ({ from: g * 5, to: Math.min(g * 5 + 4, n - 1) }));
    /** One SELECT call on its own local array, which is what the animation shows. */
    const sel = (A: number[], i: number, what: string): number => {
      const n = A.length;
      rec.enter(`SELECT(${what}, ${i})`, { n, i, x: null, k: null });
      let meds: number[] = [];
      const view = (o: Partial<ArrayScene> = {}) => (): Scene => ({
        kind: "multi",
        parts: [
          arr(A, { label: `A in this call (${what})`, ...o }),
          ...(meds.length ? [arr(meds, { label: "medians", hideIndex: true })] : []),
        ],
      });
      rec.step(2, `Test n ≤ 5: n = ${n} is ${yes(n <= 5)}.${n <= 5 ? ` Sort A and return element ${i}.` : ""}`, view());
      if (n <= 5) {
        insertionSortRange(A, 0, n - 1, rec);
        rec.leave();
        return A[i - 1];
      }
      rec.step(3, `Divide A into ${Math.ceil(n / 5)} groups of 5 and sort each group (O(1) per group).`, view({ ranges: groupsOf(n).map((g, k) => ({ ...g, tone: (k % 2 ? "c4" : "c0") as Tone, label: `group ${k + 1}` })) }));
      const medIdx: number[] = [];
      for (const g of groupsOf(n)) {
        insertionSortRange(A, g.from, g.to, rec);
        const m = Math.floor((g.from + g.to) / 2);
        meds.push(A[m]);
        medIdx.push(m);
      }
      const mi = Math.ceil(meds.length / 2);
      rec.step(4, `Call SELECT(medians, ${mi}) to find the median of the ${meds.length} group medians.`, view({ tones: Object.fromEntries(medIdx.map((m) => [m, "compare"])) as Record<number, Tone>, ranges: groupsOf(n).map((g, k) => ({ ...g, tone: (k % 2 ? "c4" : "c0") as Tone })) }));
      const xv = sel([...meds], mi, "medians");
      rec.step(4, `SELECT returned x = ${xv}: at least ≈ 3n/10 elements are ≤ x and ≈ 3n/10 are ≥ x.`, view({ tones: Object.fromEntries(medIdx.map((m) => [m, A[m] === xv ? "pivot" : "compare"])) as Record<number, Tone> }));
      rec.set({ x: xv });
      const lo = A.filter((v) => v < xv), eq = A.filter((v) => v === xv), hi = A.filter((v) => v > xv);
      const k = lo.length + 1;
      rec.step(5, `Partition A around x = ${xv}: ${lo.length} smaller, ${hi.length} larger, so k = ${k}.`, view());
      rec.count("cmp", n);
      A.splice(0, n, ...lo, ...eq, ...hi);
      meds = [];
      rec.set({ k });
      const hit = i >= k && i < k + eq.length;
      const parts = { tones: { [lo.length]: "pivot" as Tone }, ranges: [...(lo.length ? [{ from: 0, to: lo.length - 1, tone: "c0" as Tone, label: `< ${xv}` }] : []), ...(hi.length ? [{ from: lo.length + eq.length, to: n - 1, tone: "c1" as Tone, label: `> ${xv}` }] : [])] };
      rec.step(6, `Test i == k: ${i} == ${k} is ${yes(hit)}.${hit ? ` Return x = ${xv}.` : ""}`, view(parts));
      if (hit) { rec.leave(); return xv; }
      let res: number;
      if (i < k) {
        rec.step(7, `Test i < k: ${i} < ${k} is true. Call SELECT on the ${lo.length} smaller elements.`, view(parts));
        res = sel(lo, i, "low side");
        rec.step(7, `Returned ${res}; return it.`, view(parts));
      } else {
        const i2 = i - lo.length - eq.length;
        rec.step(7, `Test i < k: ${i} < ${k} is false.`, view(parts));
        rec.step(8, `Call SELECT on the ${hi.length} larger elements with rank ${i2}.`, view(parts));
        res = sel(hi, i2, "high side");
        rec.step(8, `Returned ${res}; return it.`, view(parts));
      }
      rec.leave();
      return res;
    };
    const A = [...x.A];
    rec.step(null, `Call SELECT(A, ${x.i}).`, () => arr(A));
    const v = sel(A, x.i, "A");
    rec.step(null, `Answer: ${v}. ${rec.counters.cmp} comparisons. T(n) ≤ T(n/5) + T(7n/10) + Θ(n); since 1/5 + 7/10 < 1 this solves to Θ(n) in the worst case.`, () => arr([...x.A].sort((a, b) => a - b), { tones: { [x.i - 1]: "good" } }));
  },
  measure: {
    sizes: [32, 64, 128, 256, 512, 1024],
    families: [
      { label: "Random", make: (n, r) => ({ A: randomArray(n, r, 1000), i: Math.ceil(n / 2) }) },
      { label: "Sorted", make: (n, r) => ({ A: randomArray(n, r, 1000).sort((a, b) => a - b), i: Math.ceil(n / 2) }) },
    ],
    x: (s) => s.A.length,
    curves: ["n", "nlgn"],
  },
});
