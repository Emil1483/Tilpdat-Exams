import {
  descArr, defineViz, mulberry32, parseLines, parseNumbers, randInt, randomArray,
  type ArrayScene, type Preset, type Rand, type Rec, type Scene, type Tone,
} from "../core";

// ───────────── shared helpers ─────────────

export const fmtArr = (a: number[]) => a.join(" ");
export const parseArr = (t: string) => parseNumbers(t, { min: 1, max: 64 });

export const arrayPresets: Preset<number[]>[] = [
  { label: "Random", make: (n, r) => randomArray(n, r) },
  { label: "Sorted", make: (n, r) => randomArray(n, r).sort((a, b) => a - b) },
  { label: "Reversed", make: (n, r) => randomArray(n, r).sort((a, b) => b - a) },
  { label: "All equal", make: (n) => Array(n).fill(5) },
];

const SIZES = [8, 16, 32, 64, 128, 256];
const ARR_SIZE = { min: 2, max: 32, default: 8 };

function arr(values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene {
  return { kind: "array", values: [...values], ...o };
}

// ───────────── INSERTION-SORT ─────────────
// Debugger semantics everywhere: rec.step(line, …) is recorded *before* that line executes,
// with the variables as they are at that moment. The message says what executing the line does.

const yes = (b: boolean) => (b ? "true" : "false");

export const insertionSort = defineViz<number[]>({
  id: "insertion-sort",
  title: "INSERTION-SORT",
  signature: "INSERTION-SORT(A, n)",
  describe: (A) => descArr(A),
  code: [
    "for i = 2 to n",
    "    key = A[i]",
    "    j = i − 1",
    "    while j > 0 and A[j] > key",
    "        A[j + 1] = A[j]",
    "        j = j − 1",
    "    A[j + 1] = key",
  ],
  counters: [
    { key: "cmp", label: "comparisons A[j] > key" },
    { key: "shift", label: "shifts" },
  ],
  inputHelp: "Numbers separated by spaces.",
  parse: parseArr,
  format: fmtArr,
  presets: arrayPresets,
  size: ARR_SIZE,
  run(A0, rec) {
    const A = [...A0];
    const n = A.length;
    let I = 0; // CLRS i (0 = loop not started)
    let j = 0; // CLRS j (0 = unset / before the array)
    let key: number | null = null;
    const view = (tones: Record<number, Tone> = {}) => (): Scene => {
      const ptr: { at: number; label: string }[] = [];
      if (I >= 2 && I <= n) ptr.push({ at: I - 1, label: "i" });
      if (j >= 1) ptr.push({ at: j - 1, label: "j" });
      const sorted = Math.min(n, Math.max(1, I - 1));
      return arr(A, { tones, pointers: ptr, ranges: [{ from: 0, to: sorted - 1, tone: "done", label: "sorted" }] });
    };
    rec.enter("INSERTION-SORT(A, n)", { n, i: null, key: null, j: null });
    for (;;) {
      const next = I === 0 ? 2 : I + 1;
      rec.step(1, next > n ? `for loop: i would become ${next} > n = ${n}, so the loop ends.` : `for loop: i = ${next}.`, view());
      I = next;
      if (I > n) break;
      rec.set({ i: I, key: null, j: null });
      j = 0;
      rec.step(2, `key = A[${I}] = ${A[I - 1]}.`, view({ [I - 1]: "active" }));
      key = A[I - 1];
      rec.set({ key });
      rec.step(3, `j = i − 1 = ${I - 1}.`, view({ [I - 1]: "active" }));
      j = I - 1;
      rec.set({ j });
      for (;;) {
        const cond = j > 0 && A[j - 1] > key;
        rec.step(4, j > 0 ? `Test j > 0 and A[${j}] > key: ${A[j - 1]} > ${key} is ${yes(cond)}.` : `Test j > 0: j = 0, so the loop ends.`, view(j > 0 ? { [j - 1]: "compare" } : {}));
        if (j > 0) rec.count("cmp");
        if (!cond) break;
        rec.step(5, `A[${j + 1}] = A[${j}] = ${A[j - 1]} (shift one step right).`, view({ [j - 1]: "swap", [j]: "swap" }));
        A[j] = A[j - 1];
        rec.count("shift");
        rec.step(6, `j = j − 1 = ${j - 1}.`, view());
        j--;
        rec.set({ j });
      }
      rec.step(7, `A[${j + 1}] = key = ${key}.`, view({ [j]: "good" }));
      A[j] = key;
    }
    rec.set({ i: I });
    j = 0;
    rec.leave();
    rec.step(null, `Done. ${rec.counters.cmp ?? 0} comparisons for n = ${n} (the worst case is n(n−1)/2 = ${(n * (n - 1)) / 2}).`, view());
  },
  measure: {
    sizes: SIZES,
    families: arrayPresets.slice(0, 3),
    curves: ["n", "n2"],
  },
});

// ───────────── MERGE ─────────────

const MERGE_CODE = [
  "nL = q − p + 1;  nR = r − q",
  "copy A[p:q] into L[0:nL−1] and A[q+1:r] into R[0:nR−1]",
  "i = 0;  j = 0;  k = p",
  "while i < nL and j < nR",
  "    if L[i] ≤ R[j]",
  "        A[k] = L[i];  i = i + 1",
  "    else A[k] = R[j];  j = j + 1",
  "    k = k + 1",
  "copy the rest of L or R into A[k:r]",
];

/** MERGE, stepped line by line. Body line k of MERGE is displayed as line o + k. */
function merge(A: number[], p: number, q: number, r: number, rec: Rec, o: number) {
  rec.enter(`MERGE(A, ${p + 1}, ${q + 1}, ${r + 1})`, { p: p + 1, q: q + 1, r: r + 1 });
  let L: number[] = [], R: number[] = [];
  let i = -1, j = -1, k = -1;
  const view = (tones: Record<number, Tone> = {}, lt: Record<number, Tone> = {}, rt: Record<number, Tone> = {}) => (): Scene => ({
    kind: "multi",
    parts: [
      arr(A, {
        tones: { ...Object.fromEntries(A.map((_, x) => [x, x < p || x > r ? "muted" : "none"])), ...tones } as Record<number, Tone>,
        pointers: k >= 0 && k <= r ? [{ at: k, label: "k" }] : [],
        ranges: [
          { from: p, to: r, tone: "c0", label: `A[${p + 1}:${r + 1}]` },
          ...(k > p ? [{ from: p, to: k - 1, tone: "good" as Tone, label: "merged" }] : []),
        ],
      }),
      {
        kind: "multi", row: true, parts: [
          arr(L, { label: "L", base: 0, tones: lt, pointers: i >= 0 && i < L.length ? [{ at: i, label: "i" }] : [] }),
          arr(R, { label: "R", base: 0, tones: rt, pointers: j >= 0 && j < R.length ? [{ at: j, label: "j" }] : [] }),
        ],
      },
    ],
  });
  const nL = q - p + 1, nR = r - q;
  rec.step(o + 1, `nL = ${nL}, nR = ${nR}.`, view());
  rec.set({ nL, nR });
  rec.step(o + 2, `Copy A[${p + 1}:${q + 1}] into L and A[${q + 2}:${r + 1}] into R.`, view());
  L = A.slice(p, q + 1);
  R = A.slice(q + 1, r + 1);
  rec.step(o + 3, `i = 0, j = 0, k = ${p + 1}.`, view());
  i = 0; j = 0; k = p;
  rec.set({ i, j, k: k + 1 });
  for (;;) {
    const cond = i < nL && j < nR;
    rec.step(o + 4, `Test i < nL and j < nR: ${i} < ${nL} and ${j} < ${nR} is ${yes(cond)}.`, view());
    if (!cond) break;
    const le = L[i] <= R[j];
    rec.step(o + 5, `Test L[${i}] ≤ R[${j}]: ${L[i]} ≤ ${R[j]} is ${yes(le)}.`, view({}, { [i]: "compare" }, { [j]: "compare" }));
    rec.count("cmp");
    if (le) {
      rec.step(o + 6, `A[${k + 1}] = L[${i}] = ${L[i]}, then i = ${i + 1}.`, view({ [k]: "swap" }, { [i]: "active" }));
      A[k] = L[i];
      i++;
    } else {
      rec.step(o + 7, `A[${k + 1}] = R[${j}] = ${R[j]}, then j = ${j + 1}.`, view({ [k]: "swap" }, {}, { [j]: "active" }));
      A[k] = R[j];
      j++;
    }
    rec.count("copy");
    rec.set({ i, j });
    rec.step(o + 8, `k = ${k + 2}.`, view());
    k++;
    rec.set({ k: k + 1 });
  }
  rec.step(o + 9, `Copy the remaining ${i < nL ? `${nL - i} element(s) of L` : `${nR - j} element(s) of R`} into A[${k + 1}:${r + 1}].`, view());
  while (i < nL) { A[k++] = L[i++]; rec.count("copy"); }
  while (j < nR) { A[k++] = R[j++]; rec.count("copy"); }
  rec.leave();
}

interface MergeIn { L: number[]; R: number[] }

export const mergeViz = defineViz<MergeIn>({
  id: "merge",
  title: "MERGE",
  signature: "MERGE(A, p, q, r)",
  describe: (x) => `A = ⟨${[...x.L, ...x.R].join(", ")}⟩, p = 1, q = ${x.L.length}, r = ${x.L.length + x.R.length}`,
  code: MERGE_CODE,
  counters: [
    { key: "cmp", label: "comparisons" },
    { key: "copy", label: "elements copied back" },
  ],
  inputHelp: "Two lists separated by |. Each half is sorted before merging, e.g. 1 4 7 9 | 2 3 8.",
  parse(t) {
    const parts = t.split("|");
    if (parts.length !== 2) throw new Error("Write two lists separated by |, e.g. 1 4 7 | 2 3 9");
    return { L: parseNumbers(parts[0], { max: 32 }).sort((a, b) => a - b), R: parseNumbers(parts[1], { max: 32 }).sort((a, b) => a - b) };
  },
  format: (x) => `${fmtArr(x.L)} | ${fmtArr(x.R)}`,
  presets: [
    { label: "Random", make: (n, r) => ({ L: randomArray(Math.ceil(n / 2), r).sort((a, b) => a - b), R: randomArray(Math.max(1, Math.floor(n / 2)), r).sort((a, b) => a - b) }) },
    { label: "L all smaller", make: (n) => ({ L: Array.from({ length: Math.ceil(n / 2) }, (_, i) => i + 1), R: Array.from({ length: Math.max(1, Math.floor(n / 2)) }, (_, i) => 50 + i) }) },
    { label: "Interleaved", make: (n) => ({ L: Array.from({ length: Math.ceil(n / 2) }, (_, i) => 2 * i + 1), R: Array.from({ length: Math.max(1, Math.floor(n / 2)) }, (_, i) => 2 * i + 2) }) },
  ],
  size: { min: 2, max: 24, default: 8 },
  run(x, rec) {
    const A = [...x.L, ...x.R];
    merge(A, 0, x.L.length - 1, A.length - 1, rec, 0);
    rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons and ${rec.counters.copy} copies for n = ${A.length}. Every element is copied back exactly once: Θ(n).`, () => arr(A, { ranges: [{ from: 0, to: A.length - 1, tone: "done", label: "merged" }] }));
  },
  measure: {
    sizes: SIZES,
    families: [{ label: "Random halves", make: (n, r) => ({ L: randomArray(n / 2, r).sort((a, b) => a - b), R: randomArray(n / 2, r).sort((a, b) => a - b) }) }],
    x: (i) => i.L.length + i.R.length,
    curves: ["n", "nlgn"],
  },
});

// ───────────── MERGE-SORT ─────────────

export const mergeSort = defineViz<number[]>({
  id: "merge-sort",
  title: "MERGE-SORT",
  describe: (A) => `${descArr(A)}; first call MERGE-SORT(A, 1, ${A.length})`,
  code: [
    "MERGE-SORT(A, p, r)",
    "    if p ≥ r                       // zero or one element",
    "        return",
    "    q = ⌊(p + r)/2⌋",
    "    MERGE-SORT(A, p, q)",
    "    MERGE-SORT(A, q + 1, r)",
    "    MERGE(A, p, q, r)",
    "MERGE(A, p, q, r)",
    ...MERGE_CODE.map((l) => "    " + l),
  ],
  counters: [
    { key: "cmp", label: "comparisons" },
    { key: "copy", label: "copies" },
    { key: "calls", label: "calls" },
  ],
  inputHelp: "Numbers separated by spaces.",
  parse: parseArr,
  format: fmtArr,
  presets: arrayPresets,
  size: ARR_SIZE,
  run(A0, rec) {
    const A = [...A0];
    const n = A.length;
    const view = (p: number, r: number, d: number, split?: number) => (): Scene => arr(A, {
      tones: Object.fromEntries(A.map((_, i) => [i, i < p || i > r ? "muted" : "none"])) as Record<number, Tone>,
      ranges: split === undefined
        ? [{ from: p, to: r, tone: "active", label: `depth ${d}` }]
        : [{ from: p, to: split, tone: "c0", label: "left" }, ...(split < r ? [{ from: split + 1, to: r, tone: "c4" as Tone, label: "right" }] : [])],
    });
    const ms = (p: number, r: number, d: number) => {
      rec.count("calls");
      rec.enter(`MERGE-SORT(A, ${p + 1}, ${r + 1})`, { p: p + 1, r: r + 1, q: null });
      rec.step(2, `Test p ≥ r: ${p + 1} ≥ ${r + 1} is ${yes(p >= r)}.`, view(p, r, d));
      if (p >= r) {
        rec.step(3, `return: a single element is already sorted.`, view(p, r, d));
        rec.leave();
        return;
      }
      const q = Math.floor((p + r) / 2);
      rec.step(4, `q = ⌊(${p + 1} + ${r + 1})/2⌋ = ${q + 1}.`, view(p, r, d));
      rec.set({ q: q + 1 });
      rec.step(5, `Call MERGE-SORT(A, ${p + 1}, ${q + 1}) on the left half.`, view(p, r, d, q));
      ms(p, q, d + 1);
      rec.step(5, `MERGE-SORT(A, ${p + 1}, ${q + 1}) returned: the left half is sorted.`, view(p, r, d, q));
      rec.step(6, `Call MERGE-SORT(A, ${q + 2}, ${r + 1}) on the right half.`, view(p, r, d, q));
      ms(q + 1, r, d + 1);
      rec.step(6, `MERGE-SORT(A, ${q + 2}, ${r + 1}) returned: the right half is sorted.`, view(p, r, d, q));
      rec.step(7, `Call MERGE(A, ${p + 1}, ${q + 1}, ${r + 1}).`, view(p, r, d, q));
      merge(A, p, q, r, rec, 8);
      rec.step(7, `MERGE returned: A[${p + 1}:${r + 1}] is sorted.`, view(p, r, d));
      rec.leave();
    };
    rec.step(null, `Call MERGE-SORT(A, 1, ${n}).`, view(0, n - 1, 0));
    ms(0, n - 1, 0);
    rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons. The recursion has ⌈lg n⌉ = ${Math.ceil(Math.log2(n))} levels, and each level merges n = ${n} elements in total.`, () => arr(A, { ranges: [{ from: 0, to: n - 1, tone: "done", label: "sorted" }] }));
  },
  measure: { sizes: SIZES, families: arrayPresets.slice(0, 3), curves: ["nlgn", "n2"] },
});

// ───────────── PARTITION / QUICKSORT ─────────────

const PARTITION_CODE = [
  "x = A[r];  i = p − 1                // pivot",
  "for j = p to r − 1",
  "    if A[j] ≤ x",
  "        i = i + 1;  exchange A[i] with A[j]",
  "exchange A[i + 1] with A[r];  return i + 1",
];

/** Lomuto PARTITION, stepped line by line. Body line k is displayed as line o + k. Returns q (0-based). */
function partition(A: number[], p: number, r: number, rec: Rec, o: number, done: Set<number>) {
  rec.enter(`PARTITION(A, ${p + 1}, ${r + 1})`, { p: p + 1, r: r + 1, x: null, i: null, j: null });
  let x: number | null = null;
  let i = p - 1;
  let j = -1;
  const view = (extra: Record<number, Tone> = {}) => (): Scene => {
    const tones: Record<number, Tone> = {};
    A.forEach((_, k) => { if (done.has(k)) tones[k] = "done"; else if (k < p || k > r) tones[k] = "muted"; });
    tones[r] = "pivot";
    if (j >= 0 && j < r) tones[j] = "active";
    Object.assign(tones, extra);
    const ranges: { from: number; to: number; tone: Tone; label: string }[] = [];
    if (x !== null && i >= p) ranges.push({ from: p, to: i, tone: "c0", label: `≤ ${x}` });
    if (x !== null && j >= 0 && j - 1 >= i + 1) ranges.push({ from: i + 1, to: Math.min(j, r) - 1, tone: "c1", label: `> ${x}` });
    const pointers = [{ at: r, label: "r" }];
    if (j >= 0 && j < r) pointers.push({ at: j, label: "j" });
    if (x !== null && i >= p) pointers.push({ at: i, label: "i" });
    return arr(A, { tones, ranges, pointers });
  };
  rec.step(o + 1, `x = A[${r + 1}] = ${A[r]} (the pivot); i = p − 1 = ${p}.`, view());
  x = A[r];
  rec.set({ x, i: i + 1 });
  for (;;) {
    const next: number = j < 0 ? p : j + 1;
    rec.step(o + 2, next > r - 1 ? `for loop: j would become ${next + 1} > r − 1 = ${r}, so the loop ends.` : `for loop: j = ${next + 1}.`, view());
    j = next;
    if (j > r - 1) break;
    rec.set({ j: j + 1 });
    const le = A[j] <= x;
    rec.step(o + 3, `Test A[${j + 1}] ≤ x: ${A[j]} ≤ ${x} is ${yes(le)}.`, view({ [j]: "compare" }));
    rec.count("cmp");
    if (le) {
      rec.step(o + 4, `i = ${i + 2}; exchange A[${i + 2}] = ${A[i + 1]} and A[${j + 1}] = ${A[j]}.`, view({ [i + 1]: "swap", [j]: "swap" }));
      i++;
      [A[i], A[j]] = [A[j], A[i]];
      rec.count("swap");
      rec.set({ i: i + 1 });
    }
  }
  rec.step(o + 5, `Exchange A[${i + 2}] and A[${r + 1}]: the pivot ${A[r]} moves to its final place. Return ${i + 2}.`, view({ [i + 1]: "swap", [r]: "swap" }));
  [A[i + 1], A[r]] = [A[r], A[i + 1]];
  rec.count("swap");
  done.add(i + 1);
  rec.leave();
  return i + 1;
}

export const partitionViz = defineViz<number[]>({
  id: "partition",
  title: "PARTITION",
  signature: "PARTITION(A, p, r)",
  describe: (A) => `${descArr(A)}, p = 1, r = ${A.length}`,
  code: PARTITION_CODE,
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "Numbers separated by spaces. The last number is the pivot.",
  parse: (t) => parseNumbers(t, { min: 2, max: 64 }),
  format: fmtArr,
  presets: arrayPresets,
  size: ARR_SIZE,
  run(A0, rec) {
    const A = [...A0];
    const q = partition(A, 0, A.length - 1, rec, 0, new Set());
    rec.step(null, `Done: returned q = ${q + 1}. Exactly n − 1 = ${A.length - 1} comparisons: one pass, Θ(n).`, () => arr(A, { tones: { [q]: "done" } }));
  },
  measure: { sizes: SIZES, families: arrayPresets.slice(0, 1), curves: ["n", "nlgn"] },
});

function quicksortRun(A: number[], rec: Rec, rand: Rand | null) {
  const done = new Set<number>();
  const name = rand ? "RANDOMIZED-QUICKSORT" : "QUICKSORT";
  const o = rand ? 7 : 6; // header line of PARTITION in the code listing
  const ln = rand ? { call: 4, left: 5, right: 6 } : { call: 3, left: 4, right: 5 };
  const n = A.length;
  let maxDepth = 0;
  const view = (p: number, r: number, d: number, extra: Record<number, Tone> = {}) => (): Scene => arr(A, {
    tones: { ...Object.fromEntries(A.map((_, k) => [k, done.has(k) ? "done" : k < p || k > r ? "muted" : "none"])), ...extra } as Record<number, Tone>,
    ranges: p <= r ? [{ from: p, to: r, tone: "active", label: `depth ${d}` }] : [],
  });
  const qs = (p: number, r: number, d: number) => {
    maxDepth = Math.max(maxDepth, d);
    rec.enter(`${name}(A, ${p + 1}, ${r + 1})`, rand ? { p: p + 1, r: r + 1, i: null, q: null } : { p: p + 1, r: r + 1, q: null });
    rec.step(2, `Test p < r: ${p + 1} < ${r + 1} is ${yes(p < r)}.${p < r ? "" : " Nothing to do; return."}`, view(p, r, d));
    if (!(p < r)) {
      if (p === r) done.add(p);
      rec.leave();
      return;
    }
    if (rand) {
      const k = randInt(rand, p, r);
      rec.step(3, `i = RANDOM(${p + 1}, ${r + 1}) = ${k + 1}; exchange A[${r + 1}] and A[${k + 1}] so the random pivot is last.`, view(p, r, d, { [k]: "swap", [r]: "swap" }));
      [A[k], A[r]] = [A[r], A[k]];
      rec.set({ i: k + 1 });
    }
    rec.step(ln.call, `Call PARTITION(A, ${p + 1}, ${r + 1}).`, view(p, r, d));
    const q = partition(A, p, r, rec, o, done);
    rec.step(ln.call, `PARTITION returned ${q + 1}: q = ${q + 1}.`, view(p, r, d, { [q]: "done" }));
    rec.set({ q: q + 1 });
    rec.step(ln.left, `Call ${name}(A, ${p + 1}, ${q}) on the left part.`, view(p, q - 1, d));
    qs(p, q - 1, d + 1);
    rec.step(ln.left, `${name}(A, ${p + 1}, ${q}) returned.`, view(p, r, d));
    rec.step(ln.right, `Call ${name}(A, ${q + 2}, ${r + 1}) on the right part.`, view(q + 1, r, d));
    qs(q + 1, r, d + 1);
    rec.step(ln.right, `${name}(A, ${q + 2}, ${r + 1}) returned: A[${p + 1}:${r + 1}] is sorted.`, view(p, r, d));
    rec.leave();
  };
  rec.step(null, `Call ${name}(A, 1, ${n}).`, view(0, n - 1, 0));
  qs(0, n - 1, 0);
  rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons, recursion depth ${maxDepth}. Balanced splits give depth ≈ lg n = ${Math.log2(n).toFixed(1)}; bad splits give depth ≈ n.`, () => arr(A, { ranges: [{ from: 0, to: n - 1, tone: "done", label: "sorted" }] }));
}

export const quicksort = defineViz<number[]>({
  id: "quicksort",
  title: "QUICKSORT",
  describe: (A) => `${descArr(A)}; first call QUICKSORT(A, 1, ${A.length})`,
  code: [
    "QUICKSORT(A, p, r)",
    "    if p < r",
    "        q = PARTITION(A, p, r)",
    "        QUICKSORT(A, p, q − 1)",
    "        QUICKSORT(A, q + 1, r)",
    "PARTITION(A, p, r)",
    ...PARTITION_CODE.map((l) => "    " + l),
  ],
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "Numbers separated by spaces. Pivot = last element of each subarray.",
  parse: parseArr,
  format: fmtArr,
  presets: arrayPresets,
  size: ARR_SIZE,
  run: (A0, rec) => quicksortRun([...A0], rec, null),
  measure: { sizes: SIZES, families: [arrayPresets[0], arrayPresets[1], arrayPresets[3]], curves: ["nlgn", "n2"] },
});

interface SeededArr { A: number[]; seed: number }

export const randomizedQuicksort = defineViz<SeededArr>({
  id: "randomized-quicksort",
  title: "RANDOMIZED-QUICKSORT",
  describe: (x) => `${descArr(x.A)}, random seed ${x.seed}; first call RANDOMIZED-QUICKSORT(A, 1, ${x.A.length})`,
  code: [
    "RANDOMIZED-QUICKSORT(A, p, r)",
    "    if p < r",
    "        i = RANDOM(p, r);  exchange A[r] with A[i]",
    "        q = PARTITION(A, p, r)",
    "        RANDOMIZED-QUICKSORT(A, p, q − 1)",
    "        RANDOMIZED-QUICKSORT(A, q + 1, r)",
    "PARTITION(A, p, r)",
    ...PARTITION_CODE.map((l) => "    " + l),
  ],
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "First line: numbers. Optional line seed = 7 picks a different sequence of random pivots.",
  parse: parseSeeded,
  format: (x) => `${fmtArr(x.A)}\nseed = ${x.seed}`,
  presets: [
    { label: "Random", make: (n, r) => ({ A: randomArray(n, r), seed: randInt(r, 1, 999) }) },
    { label: "Sorted", make: (n, r) => ({ A: randomArray(n, r).sort((a, b) => a - b), seed: randInt(r, 1, 999) }) },
    { label: "All equal", make: (n, r) => ({ A: Array(n).fill(5), seed: randInt(r, 1, 999) }) },
  ],
  size: ARR_SIZE,
  run: (x, rec) => quicksortRun([...x.A], rec, mulberry32(x.seed)),
  measure: {
    sizes: SIZES,
    families: [
      { label: "Random", make: (n, r) => ({ A: randomArray(n, r), seed: randInt(r, 1, 999) }) },
      { label: "Sorted", make: (n, r) => ({ A: randomArray(n, r).sort((a, b) => a - b), seed: randInt(r, 1, 999) }) },
      { label: "All equal", make: (n, r) => ({ A: Array(n).fill(5), seed: randInt(r, 1, 999) }) },
    ],
    curves: ["nlgn", "n2"],
    note: "Sorted input is no longer a bad case, but all-equal input still is: with A[j] ≤ x every element goes left.",
  },
});

export function parseSeeded(t: string): SeededArr {
  const { kv, rest } = parseLines(t);
  const A = parseArr(rest.join(" "));
  const seed = kv.seed ? Number(kv.seed) : 1;
  if (!Number.isInteger(seed)) throw new Error("seed must be a whole number.");
  return { A, seed };
}

// ───────────── BISECT ─────────────

interface SearchIn { A: number[]; v: number }

export const bisect = defineViz<SearchIn>({
  id: "bisect",
  title: "BISECT",
  describe: (x) => `A = ⟨${x.A.join(", ")}⟩ (sorted), v = ${x.v}; first call BISECT(A, 1, ${x.A.length}, ${x.v})`,
  code: [
    "BISECT(A, p, r, v)",
    "    if p ≤ r",
    "        q = ⌊(p + r)/2⌋",
    "        if v == A[q]  return q",
    "        elseif v < A[q]  return BISECT(A, p, q − 1, v)",
    "        else  return BISECT(A, q + 1, r, v)",
    "    else return NIL",
  ],
  counters: [{ key: "probe", label: "probes A[q]" }],
  inputHelp: "First line: numbers (sorted automatically). Second line: v = value to look for.",
  parse(t) {
    const { kv, rest } = parseLines(t);
    const A = parseNumbers(rest.join(" "), { max: 64 }).sort((a, b) => a - b);
    const v = Number(kv.v);
    if (kv.v === undefined || Number.isNaN(v)) throw new Error("Add a line like v = 9.");
    return { A, v };
  },
  format: (x) => `${fmtArr(x.A)}\nv = ${x.v}`,
  presets: [
    { label: "Present", make: (n, r) => { const A = distinctSorted(n, r); return { A, v: A[randInt(r, 0, n - 1)] }; } },
    { label: "Missing (worst)", make: (n, r) => { const A = distinctSorted(n, r); return { A, v: A[n - 1] + 1 }; } },
    { label: "First midpoint (best)", make: (n, r) => { const A = distinctSorted(n, r); return { A, v: A[Math.floor((n - 1) / 2)] }; } },
  ],
  size: { min: 1, max: 32, default: 15 },
  run(x, rec) {
    const { A, v } = x;
    const view = (p: number, r: number, q?: number, found = false) => () =>
      arr(A, {
        tones: Object.fromEntries(A.map((_, k) => [k, k === q ? (found ? "good" : "compare") : k < p || k > r ? "muted" : "none"])) as Record<number, Tone>,
        ranges: p <= r ? [{ from: p, to: r, tone: "active", label: `${r - p + 1} left` }] : [],
        pointers: q !== undefined ? [{ at: q, label: "q" }] : [],
      });
    const go = (p: number, r: number): number | null => {
      rec.enter(`BISECT(A, ${p + 1}, ${r + 1}, ${v})`, { p: p + 1, r: r + 1, v, q: null });
      rec.step(2, `Test p ≤ r: ${p + 1} ≤ ${r + 1} is ${yes(p <= r)}.`, view(p, r));
      if (p > r) {
        rec.step(7, `The range is empty: return NIL.`, view(p, r));
        rec.leave();
        return null;
      }
      const q = Math.floor((p + r) / 2);
      rec.step(3, `q = ⌊(${p + 1} + ${r + 1})/2⌋ = ${q + 1}.`, view(p, r));
      rec.set({ q: q + 1 });
      const eq = A[q] === v;
      rec.step(4, `Test v == A[${q + 1}]: ${v} == ${A[q]} is ${yes(eq)}.${eq ? ` Return ${q + 1}.` : ""}`, view(p, r, q, eq));
      rec.count("probe");
      if (eq) {
        rec.leave();
        return q;
      }
      const lt = v < A[q];
      if (lt) {
        rec.step(5, `Test v < A[${q + 1}]: ${v} < ${A[q]} is true. Call BISECT(A, ${p + 1}, ${q}, ${v}) on the left half.`, view(p, r, q));
        const res = go(p, q - 1);
        rec.step(5, `BISECT returned ${res === null ? "NIL" : res + 1}; return it.`, view(p, r, q));
        rec.leave();
        return res;
      }
      rec.step(5, `Test v < A[${q + 1}]: ${v} < ${A[q]} is false.`, view(p, r, q));
      rec.step(6, `Call BISECT(A, ${q + 2}, ${r + 1}, ${v}) on the right half.`, view(p, r, q));
      const res = go(q + 1, r);
      rec.step(6, `BISECT returned ${res === null ? "NIL" : res + 1}; return it.`, view(p, r, q));
      rec.leave();
      return res;
    };
    rec.step(null, `Call BISECT(A, 1, ${A.length}, ${v}).`, view(0, A.length - 1));
    const res = go(0, A.length - 1);
    rec.step(null, `Result: ${res === null ? "NIL" : `index ${res + 1}`}. ${rec.counters.probe ?? 0} probes; each halves the range, so at most ⌊lg n⌋ + 1 = ${Math.floor(Math.log2(A.length)) + 1} for n = ${A.length}.`, view(0, A.length - 1, res ?? undefined, res !== null));
  },
  measure: {
    sizes: [8, 32, 128, 512, 2048, 8192],
    families: [
      { label: "v missing (worst)", make: (n, r) => { const A = distinctSorted(n, r); return { A, v: A[n - 1] + 1 }; } },
      { label: "v at first midpoint (best)", make: (n, r) => { const A = distinctSorted(n, r); return { A, v: A[Math.floor((n - 1) / 2)] }; } },
    ],
    curves: ["lgn", "n"],
  },
});

function distinctSorted(n: number, r: Rand) {
  const out: number[] = [];
  let x = randInt(r, 1, 5);
  for (let i = 0; i < n; i++) {
    out.push(x);
    x += randInt(r, 1, 4);
  }
  return out;
}

// ───────────── recursion tree for recurrences ─────────────

interface RecIn { a: number; b: number; sub: boolean; f: string; n: number }

const F: Record<string, { label: string; f: (m: number) => number; k: number; log: number }> = {
  "1": { label: "1", f: () => 1, k: 0, log: 0 },
  "lg n": { label: "lg n", f: (m) => Math.max(1, Math.log2(m)), k: 0, log: 1 },
  "sqrt n": { label: "√n", f: (m) => Math.sqrt(m), k: 0.5, log: 0 },
  n: { label: "n", f: (m) => m, k: 1, log: 0 },
  "n lg n": { label: "n lg n", f: (m) => m * Math.max(1, Math.log2(m)), k: 1, log: 1 },
  "n^2": { label: "n²", f: (m) => m * m, k: 2, log: 0 },
  "n^3": { label: "n³", f: (m) => m ** 3, k: 3, log: 0 },
};

function normF(s: string): string {
  const t = s.replace(/Θ|\(|\)|\s+/g, (m) => (m.trim() === "" ? " " : "")).trim().replace("²", "^2").replace("³", "^3").replace("√n", "sqrt n").replace(/\s+/g, " ");
  const alias: Record<string, string> = { "nlgn": "n lg n", "n lgn": "n lg n", "nlg n": "n lg n", "lgn": "lg n", sqrtn: "sqrt n", "n^1": "n" };
  const k = alias[t.replace(/ /g, "")] ?? alias[t] ?? t;
  if (!F[k]) throw new Error(`f(n) must be one of: ${Object.keys(F).join(", ")}.`);
  return k;
}

export const recurrenceTree = defineViz<RecIn>({
  id: "recurrences",
  title: "Recursion tree",
  signature: "RECURSION-TREE(T, n)",
  describe: (x) => `T(n) = ${x.a === 1 ? "" : x.a}T(n${x.sub ? "−" : "/"}${x.b}) + ${F[x.f].label}, n = ${x.n}`,
  code: [
    "the root is the original problem: cost f(n)",
    "a node of size m has a children of size m/b  (or m − b)",
    "level d has a^d nodes, each costing f(size at level d)",
    "stop when the size reaches 1: each leaf costs Θ(1)",
    "T(n) = sum over all levels",
  ],
  counters: [{ key: "work", label: "total work so far" }, { key: "nodes", label: "nodes" }],
  inputHelp: "A recurrence like T(n) = 2T(n/2) + n or T(n) = T(n-1) + n, and a line n = 16. f(n) can be 1, lg n, sqrt n, n, n lg n, n^2, n^3.",
  parse(t) {
    const { kv, rest } = parseLines(t.replace(/T\(n\)\s*=/i, "rec ="));
    const src = kv.rec ?? rest[0] ?? "";
    const m = src.replace(/\s+/g, "").match(/^(\d*)T\(n([/\-−])(\d+)\)\+(.+)$/i);
    if (!m) throw new Error("Write it like T(n) = 2T(n/2) + n.");
    const a = m[1] ? Number(m[1]) : 1;
    const sub = m[2] !== "/";
    const b = Number(m[3]);
    const f = normF(m[4]);
    const n = kv.n ? Number(kv.n) : 16;
    if (a < 1 || a > 8) throw new Error("a must be between 1 and 8.");
    if (!sub && b < 2) throw new Error("b must be at least 2.");
    if (!Number.isInteger(n) || n < 1 || n > 4096) throw new Error("n must be a whole number from 1 to 4096.");
    if (sub && a > 1 && n > 12) throw new Error("With a ≥ 2 and T(n − b), use n ≤ 12: the tree grows exponentially.");
    return { a, b, sub, f, n };
  },
  format: (x) => `T(n) = ${x.a === 1 ? "" : x.a}T(n${x.sub ? "-" : "/"}${x.b}) + ${x.f}\nn = ${x.n}`,
  presets: [
    { label: "2T(n/2) + n", make: () => ({ a: 2, b: 2, sub: false, f: "n", n: 16 }) },
    { label: "T(n/2) + 1", make: () => ({ a: 1, b: 2, sub: false, f: "1", n: 64 }) },
    { label: "4T(n/2) + n", make: () => ({ a: 4, b: 2, sub: false, f: "n", n: 8 }) },
    { label: "2T(n/2) + n²", make: () => ({ a: 2, b: 2, sub: false, f: "n^2", n: 16 }) },
    { label: "T(n−1) + n", make: () => ({ a: 1, b: 1, sub: true, f: "n", n: 8 }) },
    { label: "2T(n−1) + 1", make: () => ({ a: 2, b: 1, sub: true, f: "1", n: 5 }) },
  ],
  run(x, rec) {
    const fn = F[x.f];
    const levels: { d: number; count: number; size: number; per: number; total: number }[] = [];
    let size = x.n, count = 1, d = 0;
    for (;;) {
      const leaf = size <= 1;
      const per = leaf ? 1 : fn.f(size);
      levels.push({ d, count, size, per, total: per * count });
      if (leaf || d > 60) break;
      size = x.sub ? Math.max(1, size - x.b) : Math.max(1, Math.floor(size / x.b));
      count *= x.a;
      d++;
    }
    const totalNodes = levels.reduce((s, l) => s + l.count, 0);
    const showTree = totalNodes <= 80;
    const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
    const sc = (upto: number) => (): Scene => {
      const table: Scene = {
        kind: "table",
        label: "Cost per level",
        colHeaders: ["depth", "nodes", "size", "cost/node", "level total"],
        cells: [
          ...levels.slice(0, upto + 1).map((l) => [l.d, l.count, l.size, fmt(l.per), fmt(l.total)]),
          ["", "", "", "sum", fmt(levels.slice(0, upto + 1).reduce((s, l) => s + l.total, 0))],
        ],
        tones: [{ r: upto, c: 4, tone: "active" }],
      };
      if (!showTree) return table;
      const nodes: { id: string; label: string; sub?: string; children: string[] }[] = [];
      const build = (id: string, lvl: number) => {
        const l = levels[lvl];
        const kids = lvl < upto ? Array.from({ length: x.a }, (_, i) => `${id}.${i}`) : [];
        nodes.push({ id, label: `T(${l.size})`, sub: fmt(l.per), children: kids });
        kids.forEach((k) => build(k, lvl + 1));
      };
      build("r", 0);
      return { kind: "multi", parts: [{ kind: "tree", nodes, roots: ["r"] }, table] };
    };
    rec.enter("RECURSION-TREE", { a: x.a, b: x.b, n: x.n });
    levels.forEach((l, i) => {
      rec.count("work", l.total);
      rec.count("nodes", l.count);
      rec.set({ depth: l.d, nodes: l.count, size: l.size, "cost/node": +l.per.toFixed(2), "level total": +l.total.toFixed(2), "sum so far": +(rec.counters.work ?? 0).toFixed(2) });
      rec.step(i === 0 ? 1 : i === levels.length - 1 ? 4 : 3,
        i === levels.length - 1
          ? `Leaves at depth ${l.d}: ${l.count} leaves × Θ(1) = ${fmt(l.total)}.`
          : `Depth ${l.d}: ${l.count} node${l.count > 1 ? "s" : ""} of size ${l.size}, each costing f(${l.size}) = ${fmt(l.per)} → ${fmt(l.total)} in total.`,
        sc(i));
    });
    rec.step(5, analyse(x, levels.map((l) => l.total)), sc(levels.length - 1));
    rec.leave();
  },
});

function analyse(x: RecIn, totals: number[]): string {
  const f = F[x.f];
  const first = totals[0], last = totals[totals.length - 1];
  const trend = last > first * 1.5 ? "Level totals grow towards the leaves: the leaves dominate." : first > last * 1.5 ? "Level totals shrink as we go down: the root dominates." : "Every level costs about the same: total = (cost per level) × (number of levels).";
  if (x.sub) {
    if (x.a === 1) return `${trend} n levels with f summed over sizes n, n−${x.b}, …: T(n) = Θ(${x.f === "1" ? "n" : x.f === "n" ? "n²" : `n·${f.label}`}).`;
    return `${trend} The number of nodes doubles (×${x.a}) each level, for n levels: T(n) = Θ(${x.a}ⁿ).`;
  }
  const crit = Math.log(x.a) / Math.log(x.b);
  const c = Number.isInteger(crit) ? String(crit) : `log_${x.b} ${x.a} ≈ ${crit.toFixed(2)}`;
  const nc = crit === 0 ? "1" : crit === 1 ? "n" : `n^${Number.isInteger(crit) ? crit : crit.toFixed(2)}`;
  let res: string;
  if (Math.abs(f.k - crit) < 1e-9) res = `f(n) = Θ(n^${c}${f.log ? " lg n" : ""}) matches n^log_b a: case 2 → Θ(${nc} lg${f.log ? "²" : ""} n).`;
  else if (f.k < crit) res = `f(n) is polynomially smaller than n^log_b a = ${nc}: case 1 → Θ(${nc}).`;
  else res = `f(n) is polynomially larger than n^log_b a = ${nc}: case 3 → Θ(${f.label}).`;
  return `${trend} Master theorem: a = ${x.a}, b = ${x.b}, log_b a = ${c}. ${res}`;
}

// ───────────── decision tree (lower bound) ─────────────

export const decisionTree = defineViz<number[]>({
  id: "comparison-lower-bound",
  title: "Decision tree for INSERTION-SORT",
  signature: "DECISION-TREE(INSERTION-SORT, n)",
  describe: (a) => `a = ⟨${a.join(", ")}⟩, n = ${a.length}`,
  code: [
    "each internal node i:j compares a_i with a_j",
    "left branch: a_i ≤ a_j;  right branch: a_i > a_j",
    "each leaf is an output order; all n! orders must appear as leaves",
    "one run of the algorithm = one root-to-leaf path",
    "worst case = height h, and 2^h ≥ n!  ⇒  h ≥ lg(n!) = Ω(n lg n)",
  ],
  counters: [{ key: "cmp", label: "comparisons on this path" }],
  inputHelp: "3 or 4 distinct numbers. The tree is the same for every input of that length; the input picks the path.",
  parse(t) {
    const a = parseNumbers(t, { min: 3, max: 4 });
    if (new Set(a).size !== a.length) throw new Error("Use distinct numbers.");
    return a;
  },
  format: fmtArr,
  presets: [
    { label: "Random (n = 3)", make: (_, r) => shuffleNums([1, 2, 3], r) },
    { label: "Random (n = 4)", make: (_, r) => shuffleNums([1, 2, 3, 4], r) },
    { label: "Reversed (n = 3)", make: () => [3, 2, 1] },
  ],
  run(input, rec) {
    const n = input.length;
    // Build the decision tree by running insertion sort on every permutation and recording comparisons.
    type DNode = { id: string; label: string; kids: [string | null, string | null] };
    const nodes = new Map<string, DNode>();
    const perms = permutations(Array.from({ length: n }, (_, i) => i + 1));
    const runSort = (vals: number[], visit?: (id: string, i: number, j: number, le: boolean) => void) => {
      const idx = vals.map((_, i) => i); // positions hold original element indices
      let path = "r";
      for (let i = 1; i < n; i++) {
        const key = idx[i];
        let j = i - 1;
        while (j >= 0) {
          const a = idx[j], b = key; // compare a_(a+1) with a_(b+1): is A[j] > key?
          const le = vals[a] <= vals[b];
          if (!nodes.has(path)) nodes.set(path, { id: path, label: `${a + 1}:${b + 1}`, kids: [null, null] });
          visit?.(path, a, b, le);
          const next = path + (le ? "L" : "R");
          nodes.get(path)!.kids[le ? 0 : 1] = next;
          path = next;
          if (le) break;
          idx[j + 1] = idx[j];
          j--;
        }
        idx[j + 1] = key;
      }
      if (!nodes.has(path)) nodes.set(path, { id: path, label: `⟨${idx.map((k) => k + 1).join(",")}⟩`, kids: [null, null] });
      return path;
    };
    for (const p of perms) runSort(p);
    const path: string[] = [];
    const leaf = runSort(input, (id) => path.push(id));
    const height = Math.max(...[...nodes.keys()].map((k) => k.length - 1));
    const sc = (upto: number) => (): Scene => ({
      kind: "tree",
      roots: ["r"],
      nodes: [...nodes.values()].map((d) => ({
        id: d.id,
        label: d.label,
        children: d.kids,
        tone: d.id === leaf && upto >= path.length ? "good" : path.indexOf(d.id) >= 0 && path.indexOf(d.id) < upto ? "done" : path[upto] === d.id ? "active" : undefined,
      })),
      binary: false,
      edgeLabels: Object.fromEntries([...nodes.values()].flatMap((d) => [d.kids[0] ? [`${d.id}>${d.kids[0]}`, "≤"] : null, d.kids[1] ? [`${d.id}>${d.kids[1]}`, ">"] : null].filter((e): e is [string, string] => !!e))),
    });
    rec.enter("DECISION-TREE", { n, leaves: perms.length, height });
    rec.step(3, `The decision tree of INSERTION-SORT for n = ${n} has ${perms.length} = ${n}! leaves and height ${height}.`, sc(-1));
    path.forEach((id, k) => {
      rec.count("cmp");
      const [i, j] = nodes.get(id)!.label.split(":").map(Number);
      const le = input[i - 1] <= input[j - 1];
      rec.set({ depth: k + 1, compare: `a${i} = ${input[i - 1]} vs a${j} = ${input[j - 1]}`, outcome: le ? "≤ (left)" : "> (right)" });
      rec.step(2, `Compare a${i} = ${input[i - 1]} with a${j} = ${input[j - 1]}: ${le ? "≤ → go left" : "> → go right"}.`, sc(k));
    });
    rec.leave();
    rec.step(null, `Reached leaf ${nodes.get(leaf)!.label}, the sorted order of indices, after ${path.length} comparisons. Height ${height} ≥ lg(${perms.length}) ≈ ${Math.log2(perms.length).toFixed(2)}.`, sc(path.length));
  },
});

function permutations(a: number[]): number[][] {
  if (a.length <= 1) return [a];
  return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}

function shuffleNums(a: number[], r: Rand) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
