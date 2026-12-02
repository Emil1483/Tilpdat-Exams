import {
  descArr, defineViz, fmtInf, parseLines, parseNumbers, randInt, randomArray, Rec, shuffleArr,
  type ArrayScene, type Scene, type Tone, type TreeNode,
} from "../core";
import { arrayPresets, fmtArr, parseArr } from "./sorting";

// Debugger semantics: rec.step(line, …) is recorded before that line executes.

const arr = (values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene => ({ kind: "array", values: [...values], ...o });
const yes = (b: boolean) => (b ? "true" : "false");

// ───────────── binary heaps ─────────────

function heapScene(A: number[], size: number, tones: Record<number, Tone> = {}, extra: Scene[] = []): Scene {
  const nodes: TreeNode[] = [];
  for (let i = 0; i < size; i++) {
    nodes.push({
      id: String(i),
      label: fmtInf(A[i]),
      sub: `[${i + 1}]`,
      tone: tones[i],
      children: [2 * i + 1 < size ? String(2 * i + 1) : null, 2 * i + 2 < size ? String(2 * i + 2) : null],
    });
  }
  const arrTones: Record<number, Tone> = { ...tones };
  for (let i = size; i < A.length; i++) if (!arrTones[i]) arrTones[i] = "done";
  return {
    kind: "multi",
    parts: [
      { kind: "tree", nodes, roots: size ? ["0"] : [], binary: true },
      arr(A.map(fmtInf), { label: `A (heap-size = ${size})`, tones: arrTones, ranges: size ? [{ from: 0, to: size - 1, tone: "c0", label: "heap" }] : [] }),
      ...extra,
    ],
  };
}

const HEAPIFY_CODE = [
  "MAX-HEAPIFY(A, i)",
  "    l = LEFT(i);  r = RIGHT(i)",
  "    if l ≤ A.heap-size and A[l] > A[i]  largest = l  else largest = i",
  "    if r ≤ A.heap-size and A[r] > A[largest]  largest = r",
  "    if largest ≠ i",
  "        exchange A[i] with A[largest]",
  "        MAX-HEAPIFY(A, largest)",
];

/** MAX-HEAPIFY stepped line by line. Line k of HEAPIFY_CODE is displayed as line o + k. */
function heapify(A: number[], i: number, size: number, rec: Rec, o: number, extra: () => Scene[] = () => []) {
  const sc = (t: Record<number, Tone>) => () => heapScene(A, size, t, extra());
  rec.enter(`MAX-HEAPIFY(A, ${i + 1})`, { i: i + 1, "heap-size": size, l: null, r: null, largest: null });
  const l = 2 * i + 1, r = 2 * i + 2;
  rec.step(o + 2, `l = LEFT(${i + 1}) = ${l + 1};  r = RIGHT(${i + 1}) = ${r + 1}.`, sc({ [i]: "active" }));
  rec.set({ l: l + 1, r: r + 1 });
  const lOk = l < size && A[l] > A[i];
  rec.step(o + 3, l < size ? `Test A[l] > A[i]: ${A[l]} > ${A[i]} is ${yes(lOk)}, so largest = ${lOk ? l + 1 : i + 1}.` : `l = ${l + 1} > heap-size = ${size} (no left child), so largest = ${i + 1}.`, sc({ [i]: "active", ...(l < size ? { [l]: "compare" as Tone } : {}) }));
  if (l < size) rec.count("cmp");
  let largest = lOk ? l : i;
  rec.set({ largest: largest + 1 });
  const rOk = r < size && A[r] > A[largest];
  rec.step(o + 4, r < size ? `Test A[r] > A[largest]: ${A[r]} > ${A[largest]} is ${yes(rOk)}.${rOk ? ` largest = ${r + 1}.` : ""}` : `r = ${r + 1} > heap-size = ${size}: no right child.`, sc({ [largest]: "active", ...(r < size ? { [r]: "compare" as Tone } : {}) }));
  if (r < size) rec.count("cmp");
  if (rOk) largest = r;
  rec.set({ largest: largest + 1 });
  rec.step(o + 5, `Test largest ≠ i: ${largest + 1} ≠ ${i + 1} is ${yes(largest !== i)}.${largest === i ? " The heap property holds here, so return." : ""}`, sc({ [i]: largest === i ? "good" : "active", [largest]: largest === i ? "good" : "compare" }));
  if (largest !== i) {
    rec.step(o + 6, `Exchange A[${i + 1}] = ${A[i]} and A[${largest + 1}] = ${A[largest]}.`, sc({ [i]: "swap", [largest]: "swap" }));
    [A[i], A[largest]] = [A[largest], A[i]];
    rec.count("swap");
    rec.step(o + 7, `Call MAX-HEAPIFY(A, ${largest + 1}): the key ${A[largest]} may still be too small there.`, sc({ [largest]: "active" }));
    heapify(A, largest, size, rec, o, extra);
    rec.step(o + 7, `MAX-HEAPIFY(A, ${largest + 1}) returned.`, sc({}));
  }
  rec.leave();
}

const BUILD_CODE = [
  "BUILD-MAX-HEAP(A, n)",
  "    A.heap-size = n",
  "    for i = ⌊n/2⌋ downto 1",
  "        MAX-HEAPIFY(A, i)",
];

/** BUILD-MAX-HEAP stepped line by line; its code is lines 1–4 and MAX-HEAPIFY follows at offset 4. */
function buildHeap(A: number[], rec: Rec) {
  const n = A.length;
  let size = 0;
  rec.enter("BUILD-MAX-HEAP(A, n)", { n, "heap-size": null, i: null });
  rec.step(2, `A.heap-size = n = ${n}.`, () => heapScene(A, n));
  size = n;
  rec.set({ "heap-size": size });
  for (let i = Math.floor(n / 2) - 1; ; i--) {
    rec.step(3, i >= 0 ? `for loop: i = ${i + 1}.` : `for loop: i would become 0, so the loop ends.`, () => heapScene(A, size, i >= 0 ? { [i]: "active" } : {}));
    if (i < 0) break;
    rec.set({ i: i + 1 });
    rec.step(4, `Call MAX-HEAPIFY(A, ${i + 1}). Both subtrees of node ${i + 1} are already max-heaps.`, () => heapScene(A, size, { [i]: "active" }));
    heapify(A, i, size, rec, 4);
    rec.step(4, `MAX-HEAPIFY(A, ${i + 1}) returned: the subtree rooted at ${i + 1} is a max-heap.`, () => heapScene(A, size, { [i]: "good" }));
  }
  rec.leave();
}

function heapRootSmall(n: number, r: () => number) {
  const A = randomArray(n, r).sort((a, b) => b - a); // sorted descending is a max-heap
  A[0] = 0;
  return A;
}

export const maxHeapify = defineViz<{ A: number[]; i: number }>({
  id: "max-heapify",
  title: "MAX-HEAPIFY",
  describe: (x) => `A = ⟨${x.A.join(", ")}⟩, heap-size = ${x.A.length}; call MAX-HEAPIFY(A, ${x.i})`,
  code: HEAPIFY_CODE,
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "Line 1: the array. Line 2: i = node to fix (1-based). The subtrees of i should already be max-heaps.",
  parse(t) {
    const { kv, rest } = parseLines(t);
    const A = parseNumbers(rest.join(" "), { max: 31 });
    const i = kv.i ? Number(kv.i) : 1;
    if (!Number.isInteger(i) || i < 1 || i > A.length) throw new Error(`i must be between 1 and ${A.length}.`);
    return { A, i };
  },
  format: (x) => `${fmtArr(x.A)}\ni = ${x.i}`,
  presets: [
    { label: "Textbook-style", make: () => ({ A: [16, 4, 10, 14, 7, 9, 3, 2, 8, 1], i: 2 }) },
    { label: "Small key at root", make: (n, r) => ({ A: heapRootSmall(n, r), i: 1 }) },
    { label: "Already a heap", make: (n, r) => ({ A: randomArray(n, r).sort((a, b) => b - a), i: 1 }) },
  ],
  size: { min: 3, max: 31, default: 15 },
  run(x, rec) {
    const A = [...x.A];
    rec.step(null, `Call MAX-HEAPIFY(A, ${x.i}).`, () => heapScene(A, A.length, { [x.i - 1]: "active" }));
    heapify(A, x.i - 1, A.length, rec, 0);
    rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons. The key moves down at most one level per call, so the cost is O(height) = O(lg n).`, () => heapScene(A, A.length));
  },
  measure: {
    sizes: [15, 63, 255, 1023, 4095, 16383],
    families: [
      { label: "Small key at root (worst)", make: (n, r) => ({ A: heapRootSmall(n, r), i: 1 }) },
      { label: "Already a heap (best)", make: (n, r) => ({ A: randomArray(n, r).sort((a, b) => b - a), i: 1 }) },
    ],
    x: (s) => s.A.length,
    curves: ["lgn", "n"],
  },
});

export const buildMaxHeap = defineViz<number[]>({
  id: "build-max-heap",
  title: "BUILD-MAX-HEAP",
  describe: (A) => descArr(A),
  code: [...BUILD_CODE, ...HEAPIFY_CODE],
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "Numbers separated by spaces.",
  parse: (t) => parseNumbers(t, { max: 31 }),
  format: fmtArr,
  presets: arrayPresets.slice(0, 3),
  size: { min: 2, max: 31, default: 10 },
  run(A0, rec) {
    const A = [...A0];
    rec.step(null, `Call BUILD-MAX-HEAP(A, ${A.length}).`, () => heapScene(A, 0));
    buildHeap(A, rec);
    rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons for n = ${A.length}. Most nodes are near the bottom, where MAX-HEAPIFY is cheap, so the total is Θ(n), not Θ(n lg n).`, () => heapScene(A, A.length));
  },
  measure: { sizes: [16, 64, 256, 1024, 4096, 16384], families: arrayPresets.slice(0, 2), curves: ["n", "nlgn"] },
});

export const heapByInserts = defineViz<number[]>({
  id: "heap-by-inserts",
  title: "Build heap with MAX-HEAP-INSERT",
  signature: "BUILD-BY-INSERTS(x₁, …, xₙ)",
  describe: (xs) => descArr(xs, "x"),
  code: [
    "A.heap-size = 0",
    "for j = 1 to n",
    "    MAX-HEAP-INSERT(A, x_j)",
    "MAX-HEAP-INSERT(A, x)",
    "    A.heap-size = A.heap-size + 1;  A[A.heap-size] = x",
    "    i = A.heap-size",
    "    while i > 1 and A[PARENT(i)] < A[i]",
    "        exchange A[i] with A[PARENT(i)];  i = PARENT(i)",
  ],
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "Values to insert, in order.",
  parse: (t) => parseNumbers(t, { max: 31 }),
  format: fmtArr,
  presets: [arrayPresets[0], arrayPresets[1], arrayPresets[2]],
  size: { min: 2, max: 31, default: 10 },
  run(xs, rec) {
    const A: number[] = [];
    const rest = () => [arr(xs.slice(A.length), { label: "still to insert", hideIndex: true })];
    const sc = (t: Record<number, Tone> = {}) => () => heapScene(A, A.length, t, rest());
    rec.enter("BUILD-BY-INSERTS", { n: xs.length, "heap-size": null, j: null });
    rec.step(1, `A.heap-size = 0: start with an empty heap.`, sc());
    rec.set({ "heap-size": 0 });
    for (let j = 0; ; j++) {
      rec.step(2, j < xs.length ? `for loop: j = ${j + 1}.` : `for loop: j would become ${j + 1} > n = ${xs.length}, so the loop ends.`, sc());
      if (j >= xs.length) break;
      rec.set({ j: j + 1 });
      const x = xs[j];
      rec.step(3, `Call MAX-HEAP-INSERT(A, ${x}).`, sc());
      rec.enter(`MAX-HEAP-INSERT(A, ${x})`, { x, "heap-size": A.length, i: null });
      rec.step(5, `heap-size = ${A.length + 1}; put ${x} in the new leaf A[${A.length + 1}].`, sc());
      A.push(x);
      rec.set({ "heap-size": A.length });
      let i = A.length - 1;
      rec.step(6, `i = heap-size = ${i + 1}.`, sc({ [i]: "active" }));
      rec.set({ i: i + 1 });
      for (;;) {
        const p = Math.floor((i - 1) / 2);
        const cond = i > 0 && A[p] < A[i];
        rec.step(7, i > 0 ? `Test i > 1 and A[PARENT(i)] < A[i]: ${A[p]} < ${A[i]} is ${yes(cond)}.` : `Test i > 1: i = 1, so the loop ends (${x} reached the root).`, sc(i > 0 ? { [i]: "active", [p]: "compare" } : { [i]: "active" }));
        if (i > 0) rec.count("cmp");
        if (!cond) break;
        rec.step(8, `Exchange A[${i + 1}] and its parent A[${p + 1}]; i = ${p + 1}.`, sc({ [i]: "swap", [p]: "swap" }));
        [A[p], A[i]] = [A[i], A[p]];
        rec.count("swap");
        i = p;
        rec.set({ i: i + 1 });
      }
      rec.leave();
      rec.step(3, `MAX-HEAP-INSERT(A, ${x}) returned: ${x} is in place.`, sc({ [i]: "good" }));
      rec.set({ "heap-size": A.length });
    }
    rec.leave();
    rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons. With increasing input every value bubbles all the way to the root: Σ lg i = Θ(n lg n). BUILD-MAX-HEAP would be Θ(n).`, () => heapScene(A, A.length));
  },
  measure: {
    sizes: [16, 64, 256, 1024, 4096, 16384],
    families: [arrayPresets[1], arrayPresets[0], arrayPresets[2]],
    curves: ["n", "nlgn"],
    note: "Sorted (increasing) input is the worst case; decreasing input never needs to bubble up.",
  },
});

export const heapsort = defineViz<number[]>({
  id: "heapsort",
  title: "HEAPSORT",
  describe: (A) => descArr(A),
  code: [
    "HEAPSORT(A, n)",
    "    BUILD-MAX-HEAP(A, n)",
    "    for i = n downto 2",
    "        exchange A[1] with A[i]          // the maximum goes to its final place",
    "        A.heap-size = A.heap-size − 1",
    "        MAX-HEAPIFY(A, 1)",
    ...HEAPIFY_CODE,
  ],
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "Numbers separated by spaces. (BUILD-MAX-HEAP is stepped over here — see its own page.)",
  parse: (t) => parseNumbers(t, { max: 31 }),
  format: fmtArr,
  presets: arrayPresets,
  size: { min: 2, max: 31, default: 10 },
  run(A0, rec) {
    const A = [...A0];
    const n = A.length;
    let size = 0;
    const sc = (t: Record<number, Tone> = {}) => () => heapScene(A, size, t);
    rec.step(null, `Call HEAPSORT(A, ${n}).`, () => arr(A));
    rec.enter("HEAPSORT(A, n)", { n, "heap-size": null, i: null });
    rec.step(2, `Call BUILD-MAX-HEAP(A, ${n}) (stepped over).`, () => arr(A));
    const was = rec.record;
    rec.record = false;
    buildHeap(A, rec);
    rec.record = was;
    size = n;
    rec.set({ "heap-size": n });
    for (let i = n - 1; ; i--) {
      rec.step(3, i >= 1 ? `for loop: i = ${i + 1}. The maximum ${A[0]} is at the root.` : `for loop: i would become 1, so the loop ends.`, sc({ 0: "active" }));
      if (i < 1) break;
      rec.set({ i: i + 1 });
      rec.step(4, `Exchange A[1] = ${A[0]} and A[${i + 1}] = ${A[i]}: ${A[0]} goes to its final place.`, sc({ 0: "swap", [i]: "swap" }));
      [A[0], A[i]] = [A[i], A[0]];
      rec.count("swap");
      rec.step(5, `heap-size = ${size - 1}.`, sc({ [i]: "done" }));
      size--;
      rec.set({ "heap-size": size });
      rec.step(6, `Call MAX-HEAPIFY(A, 1) to restore the heap.`, sc({ 0: "active" }));
      heapify(A, 0, size, rec, 6);
      rec.step(6, `MAX-HEAPIFY(A, 1) returned.`, sc({}));
    }
    rec.leave();
    rec.step(null, `Done: ${rec.counters.cmp ?? 0} comparisons. BUILD-MAX-HEAP Θ(n) plus n − 1 MAX-HEAPIFY calls of O(lg n): O(n lg n). Sorts in place.`, () => heapScene(A, 0));
  },
  measure: { sizes: [16, 64, 256, 512, 1024, 2048], families: arrayPresets.slice(0, 3), curves: ["n", "nlgn"] },
});

type HeapOp = { op: "insert"; x: number } | { op: "extract" } | { op: "max" } | { op: "increase"; i: number; k: number };

export const heapOps = defineViz<HeapOp[]>({
  id: "heap-ops",
  title: "Max-priority queue",
  describe: (ops) => `${ops.length} operations on an initially empty max-heap A`,
  code: [
    "MAX-HEAP-MAXIMUM(A):  return A[1]",
    "MAX-HEAP-EXTRACT-MAX(A):  max = A[1];  A[1] = A[A.heap-size]",
    "    A.heap-size = A.heap-size − 1;  MAX-HEAPIFY(A, 1);  return max",
    "MAX-HEAP-INSERT(A, x):  A.heap-size = A.heap-size + 1;  A[A.heap-size] = −∞",
    "    MAX-HEAP-INCREASE-KEY(A, A.heap-size, x)",
    "MAX-HEAP-INCREASE-KEY(A, i, k):  A[i] = k        // requires k ≥ A[i]",
    "    while i > 1 and A[PARENT(i)] < A[i]",
    "        exchange A[i] with A[PARENT(i)];  i = PARENT(i)",
    ...HEAPIFY_CODE,
  ],
  counters: [{ key: "cmp", label: "comparisons" }, { key: "swap", label: "exchanges" }],
  inputHelp: "One operation per line: insert 5 (or insert 5 8 2), extract, max, increase 4 30 (node 4 gets key 30).",
  parse(t) {
    const ops: HeapOp[] = [];
    for (const raw of t.split("\n")) {
      const p = raw.trim().split(/\s+/).filter(Boolean);
      if (!p.length) continue;
      const c = p[0].toLowerCase();
      if (c === "insert") {
        if (p.length < 2) throw new Error("insert needs a value.");
        for (const v of p.slice(1)) {
          if (Number.isNaN(Number(v))) throw new Error(`Bad number "${v}".`);
          ops.push({ op: "insert", x: Number(v) });
        }
      } else if (c === "extract" || c === "extract-max") ops.push({ op: "extract" });
      else if (c === "max" || c === "maximum") ops.push({ op: "max" });
      else if (c === "increase" || c === "increase-key") {
        const i = Number(p[1]), k = Number(p[2]);
        if (!Number.isInteger(i) || Number.isNaN(k)) throw new Error("Use: increase <node index> <new key>");
        ops.push({ op: "increase", i, k });
      } else throw new Error(`Unknown operation "${p[0]}".`);
    }
    if (ops.length > 60) throw new Error("At most 60 operations.");
    return ops;
  },
  format: (ops) => {
    const lines: string[] = [];
    let ins: number[] = [];
    const flush = () => { if (ins.length) lines.push(`insert ${ins.join(" ")}`); ins = []; };
    for (const o of ops) {
      if (o.op === "insert") { ins.push(o.x); continue; }
      flush();
      lines.push(o.op === "increase" ? `increase ${o.i} ${o.k}` : o.op);
    }
    flush();
    return lines.join("\n");
  },
  presets: [
    { label: "Example", make: () => [...[15, 13, 9, 5, 12, 8, 7, 4, 0, 6, 2, 1].map((x) => ({ op: "insert" as const, x })), { op: "max" }, { op: "extract" }, { op: "increase", i: 9, k: 20 }, { op: "insert", x: 14 }] },
    { label: "Random", make: (n, r) => [...randomArray(n, r).map((x) => ({ op: "insert" as const, x })), { op: "extract" }, { op: "extract" }] },
  ],
  size: { min: 3, max: 20, default: 10 },
  run(ops, rec) {
    const A: number[] = [];
    const out: number[] = [];
    const extra = () => (out.length ? [arr(out, { label: "returned", hideIndex: true })] : []);
    const sc = (t: Record<number, Tone> = {}) => () => heapScene(A, A.length, t, extra());
    const increaseKey = (i: number, k: number) => {
      rec.enter(`MAX-HEAP-INCREASE-KEY(A, ${i + 1}, ${k})`, { i: i + 1, k });
      rec.step(6, `A[${i + 1}] = ${k}.`, sc({ [i]: "active" }));
      A[i] = k;
      for (;;) {
        const p = Math.floor((i - 1) / 2);
        const cond = i > 0 && A[p] < A[i];
        rec.step(7, i > 0 ? `Test i > 1 and A[PARENT(i)] < A[i]: ${A[p]} < ${A[i]} is ${yes(cond)}.` : "Test i > 1: i = 1, so the loop ends.", sc(i > 0 ? { [i]: "active", [p]: "compare" } : { [i]: "good" }));
        if (i > 0) rec.count("cmp");
        if (!cond) break;
        rec.step(8, `Exchange A[${i + 1}] and A[${p + 1}]; i = ${p + 1}.`, sc({ [i]: "swap", [p]: "swap" }));
        [A[p], A[i]] = [A[i], A[p]];
        rec.count("swap");
        i = p;
        rec.set({ i: i + 1 });
      }
      rec.leave();
    };
    rec.step(null, "Empty heap.", sc());
    for (const o of ops) {
      if (o.op === "insert") {
        rec.step(null, `Call MAX-HEAP-INSERT(A, ${o.x}).`, sc());
        rec.enter(`MAX-HEAP-INSERT(A, ${o.x})`, { x: o.x, "heap-size": A.length });
        rec.step(4, `heap-size = ${A.length + 1}; the new leaf A[${A.length + 1}] = −∞.`, sc());
        A.push(-Infinity);
        rec.set({ "heap-size": A.length });
        rec.step(5, `Call MAX-HEAP-INCREASE-KEY(A, ${A.length}, ${o.x}).`, sc({ [A.length - 1]: "active" }));
        increaseKey(A.length - 1, o.x);
        rec.step(5, `MAX-HEAP-INCREASE-KEY returned: ${o.x} is in place.`, sc());
        rec.leave();
      } else if (o.op === "max") {
        rec.step(null, "Call MAX-HEAP-MAXIMUM(A).", sc());
        rec.enter("MAX-HEAP-MAXIMUM(A)", { "heap-size": A.length });
        if (!A.length) { rec.step(1, "The heap is empty: error (heap underflow).", sc()); rec.leave(); continue; }
        rec.step(1, `return A[1] = ${A[0]}. Θ(1): just look at the root.`, sc({ 0: "good" }));
        out.push(A[0]);
        rec.leave();
      } else if (o.op === "extract") {
        rec.step(null, "Call MAX-HEAP-EXTRACT-MAX(A).", sc());
        rec.enter("MAX-HEAP-EXTRACT-MAX(A)", { "heap-size": A.length, max: null });
        if (!A.length) { rec.step(2, "The heap is empty: error (heap underflow).", sc()); rec.leave(); continue; }
        const max = A[0];
        rec.step(2, `max = A[1] = ${max};  A[1] = A[${A.length}] = ${A[A.length - 1]}.`, sc({ 0: "active", [A.length - 1]: "swap" }));
        rec.set({ max });
        A[0] = A[A.length - 1];
        rec.step(3, `heap-size = ${A.length - 1}; call MAX-HEAPIFY(A, 1); return ${max}.`, sc({ [A.length - 1]: "muted" }));
        A.pop();
        rec.set({ "heap-size": A.length });
        if (A.length) heapify(A, 0, A.length, rec, 8, extra);
        out.push(max);
        rec.step(3, `MAX-HEAPIFY returned; return max = ${max}.`, sc());
        rec.leave();
      } else {
        const i = o.i - 1;
        rec.step(null, `Call MAX-HEAP-INCREASE-KEY(A, ${o.i}, ${o.k}).`, sc());
        if (i < 0 || i >= A.length || o.k < A[i]) {
          rec.enter(`MAX-HEAP-INCREASE-KEY(A, ${o.i}, ${o.k})`, { i: o.i, k: o.k });
          rec.step(6, i < 0 || i >= A.length ? `Node ${o.i} doesn't exist (error).` : `The new key ${o.k} is smaller than A[${o.i}] = ${A[i]} (error).`, sc());
          rec.leave();
          continue;
        }
        increaseKey(i, o.k);
      }
    }
    rec.step(null, `Done. INSERT, EXTRACT-MAX and INCREASE-KEY each move along one root–leaf path: O(lg n).`, sc());
  },
  measure: {
    sizes: [16, 64, 256, 1024, 2048, 4096],
    families: [{ label: "n inserts + n extracts", make: (n, r) => [...randomArray(n, r, 100000).map((x) => ({ op: "insert" as const, x })), ...Array.from({ length: n }, () => ({ op: "extract" as const }))] }],
    x: (ops) => ops.length / 2,
    curves: ["n", "nlgn"],
  },
});

// ───────────── binary search trees ─────────────

interface BNode { id: string; key: number; left: string | null; right: string | null; p: string | null }

/** BST whose operations step through the pseudocode. Line numbers are passed in by the caller. */
class BST {
  nodes = new Map<string, BNode>();
  root: string | null = null;
  private next = 0;
  constructor(private rec: Rec) {}
  get(id: string | null) { return id ? this.nodes.get(id)! : null; }
  k(id: string | null) { return id ? this.get(id)!.key : null; }
  height(id = this.root): number {
    if (!id) return -1;
    const n = this.get(id)!;
    return 1 + Math.max(this.height(n.left), this.height(n.right));
  }
  scene(tones: Record<string, Tone> = {}, extra: Scene[] = []): Scene {
    const tree: Scene = {
      kind: "tree",
      label: `height ${Math.max(0, this.height())}, n = ${this.nodes.size}`,
      binary: true,
      roots: this.root ? [this.root] : [],
      nodes: [...this.nodes.values()].map((n) => ({ id: n.id, label: String(n.key), tone: tones[n.id], children: [n.left, n.right] })),
    };
    return extra.length ? { kind: "multi", parts: [tree, ...extra] } : tree;
  }
  insert(key: number, ln: { walk: number; attach: number }, extra: () => Scene[] = () => []) {
    const z: BNode = { id: `n${this.next++}`, key, left: null, right: null, p: null };
    this.rec.enter(`TREE-INSERT(T, ${key})`, { "z.key": key, x: this.k(this.root), y: null });
    let y: string | null = null;
    let x = this.root;
    while (x) {
      const xn = this.get(x)!;
      const cur = x;
      this.rec.step(ln.walk, `Compare ${key} with x.key = ${xn.key}: ${key < xn.key ? "smaller, go left" : "not smaller, go right"} (y = ${xn.key}).`, () => this.scene({ [cur]: "compare" }, extra()));
      this.rec.count("visit");
      y = x;
      x = key < xn.key ? xn.left : xn.right;
      this.rec.set({ x: this.k(x), y: this.k(y) });
    }
    const yy = y;
    this.rec.step(ln.attach, yy ? `x = NIL: attach ${key} as the ${key < this.get(yy)!.key ? "left" : "right"} child of y = ${this.get(yy)!.key}.` : `The tree is empty: ${key} becomes the root.`, () => this.scene(yy ? { [yy]: "active" } : {}, extra()));
    z.p = y;
    this.nodes.set(z.id, z);
    if (!y) this.root = z.id;
    else if (key < this.get(y)!.key) this.get(y)!.left = z.id;
    else this.get(y)!.right = z.id;
    this.rec.leave();
    return z.id;
  }
  search(key: number, ln: { test: number; move: number }) {
    this.rec.enter(`TREE-SEARCH(T.root, ${key})`, { k: key, x: this.k(this.root) });
    let x = this.root;
    for (;;) {
      const cur = x;
      const cond = !!x && key !== this.get(x)!.key;
      this.rec.step(ln.test, x ? `Test x ≠ NIL and k ≠ x.key: ${key} ≠ ${this.get(x)!.key} is ${yes(cond)}.${cond ? "" : " Found: return x."}` : `x = NIL: ${key} is not in the tree. Return NIL.`, () => this.scene(cur ? { [cur]: cond ? "compare" : "good" } : {}));
      if (!cond) break;
      const xn = this.get(x)!;
      this.rec.step(ln.move, `${key} ${key < xn.key ? "<" : ">"} ${xn.key}: x = x.${key < xn.key ? "left" : "right"}.`, () => this.scene({ [cur!]: "compare" }));
      this.rec.count("visit");
      x = key < xn.key ? xn.left : xn.right;
      this.rec.set({ x: this.k(x) });
    }
    this.rec.leave();
    return x;
  }
  extreme(x: string, dir: "left" | "right", line: number, label: string) {
    this.rec.enter(`${label}(${this.k(x)})`, { x: this.k(x) });
    for (;;) {
      const n = this.get(x)!;
      const cur = x;
      const nx = n[dir];
      this.rec.step(line, nx ? `x.${dir} ≠ NIL: x = x.${dir} = ${this.get(nx)!.key}.` : `x.${dir} = NIL: return x = ${n.key}.`, () => this.scene({ [cur]: nx ? "compare" : "good" }));
      this.rec.count("visit");
      if (!nx) break;
      x = nx;
      this.rec.set({ x: this.k(x) });
    }
    this.rec.leave();
    return x;
  }
  successor(x: string, pred: boolean, ln: { test: number; up: number; min: number }) {
    const n = this.get(x)!;
    const name = pred ? "PREDECESSOR" : "SUCCESSOR";
    const down = pred ? n.left : n.right;
    this.rec.enter(`TREE-${name}(${n.key})`, { x: n.key, y: null });
    this.rec.step(ln.test, `Test x.${pred ? "left" : "right"} ≠ NIL: ${yes(!!down)}.${down ? ` Return TREE-${pred ? "MAXIMUM" : "MINIMUM"}(x.${pred ? "left" : "right"}).` : ""}`, () => this.scene({ [x]: "active" }));
    if (down) {
      const res = this.extreme(down, pred ? "right" : "left", ln.min, pred ? "TREE-MAXIMUM" : "TREE-MINIMUM");
      this.rec.step(ln.test, `Returned ${this.k(res)}: that is the ${pred ? "predecessor" : "successor"}.`, () => this.scene({ [res]: "good", [x]: "active" }));
      this.rec.leave();
      return res;
    }
    let cx: string = x;
    let y = n.p;
    this.rec.set({ y: this.k(y) });
    for (;;) {
      const cond = !!y && this.get(y)![pred ? "left" : "right"] === cx;
      const yy = y, cc = cx;
      this.rec.step(ln.up, y ? `y = ${this.get(y)!.key}. Is x = ${this.get(cx)!.key} its ${pred ? "left" : "right"} child? ${yes(cond)}.${cond ? " Move up: x = y, y = y.p." : ` Return y = ${this.get(y)!.key}.`}` : "y = NIL: return NIL (no such key).", () => this.scene(yy ? { [yy]: cond ? "compare" : "good", [cc]: "active" } : { [cc]: "active" }));
      this.rec.count("visit");
      if (!cond) break;
      cx = y!;
      y = this.get(y)!.p;
      this.rec.set({ x: this.k(cx), y: this.k(y) });
    }
    this.rec.leave();
    return y;
  }
  transplant(u: string, v: string | null) {
    const un = this.get(u)!;
    if (!un.p) this.root = v;
    else if (this.get(un.p)!.left === u) this.get(un.p)!.left = v;
    else this.get(un.p)!.right = v;
    if (v) this.get(v)!.p = un.p;
  }
  delete(z: string, ln: { a: number; b: number; c: number; min: number }) {
    const zn = this.get(z)!;
    this.rec.enter(`TREE-DELETE(T, ${zn.key})`, { "z.key": zn.key, y: null });
    this.rec.step(ln.a, `Test z.left == NIL: ${yes(!zn.left)}.${!zn.left ? ` Replace ${zn.key} by its right subtree.` : ""}`, () => this.scene({ [z]: "bad" }));
    if (!zn.left) {
      this.transplant(z, zn.right);
    } else {
      this.rec.step(ln.b, `Test z.right == NIL: ${yes(!zn.right)}.${!zn.right ? ` Replace ${zn.key} by its left subtree.` : ""}`, () => this.scene({ [z]: "bad" }));
      if (!zn.right) {
        this.transplant(z, zn.left);
      } else {
        this.rec.step(ln.c, `Two children: y = TREE-MINIMUM(z.right) will take ${zn.key}'s place.`, () => this.scene({ [z]: "bad" }));
        const y = this.extreme(zn.right, "left", ln.min, "TREE-MINIMUM");
        this.rec.set({ y: this.k(y) });
        this.rec.step(ln.c, `y = ${this.k(y)}: move it into ${zn.key}'s place (TRANSPLANT).`, () => this.scene({ [z]: "bad", [y]: "active" }));
        const yn = this.get(y)!;
        if (yn.p !== z) {
          this.transplant(y, yn.right);
          yn.right = zn.right;
          this.get(yn.right!)!.p = y;
        }
        this.transplant(z, y);
        yn.left = zn.left;
        this.get(yn.left!)!.p = y;
      }
    }
    this.nodes.delete(z);
    this.rec.leave();
  }
}

type BstOp = { op: "insert"; keys: number[] } | { op: "search" | "succ" | "pred" | "delete"; key: number } | { op: "min" | "max" | "walk" };

const BST_CODE = [
  "TREE-SEARCH(x, k)",
  "    while x ≠ NIL and k ≠ x.key",
  "        if k < x.key  x = x.left  else  x = x.right",
  "TREE-MINIMUM(x):  while x.left ≠ NIL  x = x.left      (MAXIMUM: use right)",
  "TREE-SUCCESSOR(x)",
  "    if x.right ≠ NIL  return TREE-MINIMUM(x.right)",
  "    y = x.p;  while y ≠ NIL and x == y.right:  x = y;  y = y.p",
  "TREE-INSERT(T, z):  walk down from the root as in a search, remembering the parent y",
  "    make z the left or right child of y (or the root if T was empty)",
  "TREE-DELETE(T, z)",
  "    if z.left == NIL:  TRANSPLANT(T, z, z.right)",
  "    elseif z.right == NIL:  TRANSPLANT(T, z, z.left)",
  "    else  y = TREE-MINIMUM(z.right);  y takes z's place (via TRANSPLANT)",
];

function parseBstOps(t: string): BstOp[] {
  const ops: BstOp[] = [];
  for (const raw of t.split("\n")) {
    const p = raw.trim().split(/\s+/).filter(Boolean);
    if (!p.length) continue;
    const c = p[0].toLowerCase();
    const num = (s: string | undefined) => {
      const v = Number(s);
      if (s === undefined || Number.isNaN(v)) throw new Error(`"${raw.trim()}" needs a number.`);
      return v;
    };
    if (c === "insert") ops.push({ op: "insert", keys: p.slice(1).map(num) });
    else if (c === "search" || c === "succ" || c === "pred" || c === "delete") ops.push({ op: c, key: num(p[1]) });
    else if (c === "successor") ops.push({ op: "succ", key: num(p[1]) });
    else if (c === "predecessor") ops.push({ op: "pred", key: num(p[1]) });
    else if (c === "min" || c === "max" || c === "walk") ops.push({ op: c });
    else throw new Error(`Unknown operation "${p[0]}". Use insert, search, min, max, succ, pred, delete, walk.`);
  }
  return ops;
}

function fmtBstOps(ops: BstOp[]) {
  return ops.map((o) => (o.op === "insert" ? `insert ${o.keys.join(" ")}` : "key" in o ? `${o.op} ${o.key}` : o.op)).join("\n");
}

export const bstOps = defineViz<BstOp[]>({
  id: "bst-ops",
  title: "Binary search tree",
  describe: (ops) => `${ops.length} operation${ops.length === 1 ? "" : "s"} on an initially empty tree T`,
  code: BST_CODE,
  counters: [{ key: "visit", label: "nodes visited" }],
  inputHelp: "One operation per line: insert 15 6 18 …, search 13, min, max, succ 13, pred 13, delete 6.",
  parse: parseBstOps,
  format: fmtBstOps,
  presets: [
    { label: "Example", make: () => [{ op: "insert", keys: [15, 6, 18, 3, 7, 17, 20, 2, 4, 13, 9] }, { op: "search", key: 13 }, { op: "min" }, { op: "succ", key: 13 }, { op: "succ", key: 15 }, { op: "delete", key: 6 }] },
    { label: "Random", make: (n, r) => { const keys = shuffleArr(Array.from({ length: n }, (_, i) => (i + 1) * 3), r); return [{ op: "insert", keys }, { op: "search", key: keys[randInt(r, 0, n - 1)] }, { op: "delete", key: keys[0] }]; } },
    { label: "Sorted inserts", make: (n) => [{ op: "insert", keys: Array.from({ length: n }, (_, i) => i + 1) }, { op: "search", key: n }] },
  ],
  size: { min: 3, max: 25, default: 11 },
  run(ops, rec) {
    const T = new BST(rec);
    const S = { test: 2, move: 3 };
    rec.step(null, "Empty tree.", () => T.scene());
    for (const o of ops) {
      if (o.op === "insert") {
        for (const k of o.keys) {
          rec.step(null, `Call TREE-INSERT(T, ${k}).`, () => T.scene());
          T.insert(k, { walk: 8, attach: 9 });
        }
      } else if (o.op === "search") {
        rec.step(null, `Call TREE-SEARCH(T.root, ${o.key}).`, () => T.scene());
        const x = T.search(o.key, S);
        rec.step(null, x ? `TREE-SEARCH returned the node with key ${o.key}.` : `TREE-SEARCH returned NIL.`, () => T.scene(x ? { [x]: "good" } : {}));
      } else if (o.op === "min" || o.op === "max") {
        const name = o.op === "min" ? "TREE-MINIMUM" : "TREE-MAXIMUM";
        rec.step(null, `Call ${name}(T.root).`, () => T.scene());
        if (T.root) {
          const x = T.extreme(T.root, o.op === "min" ? "left" : "right", 4, name);
          rec.step(null, `${name} returned ${T.k(x)}.`, () => T.scene({ [x]: "good" }));
        }
      } else if (o.op === "succ" || o.op === "pred") {
        rec.step(null, `Find the node with key ${o.key} first: call TREE-SEARCH(T.root, ${o.key}).`, () => T.scene());
        const x = T.search(o.key, S);
        if (x) {
          rec.step(null, `Call TREE-${o.op === "pred" ? "PREDECESSOR" : "SUCCESSOR"}(${o.key}).`, () => T.scene({ [x]: "active" }));
          const y = T.successor(x, o.op === "pred", { test: 6, up: 7, min: 4 });
          rec.step(null, `Returned ${y ? T.k(y) : "NIL"}.`, () => T.scene(y ? { [y]: "good", [x]: "active" } : { [x]: "active" }));
        }
      } else if (o.op === "delete") {
        rec.step(null, `Find the node with key ${o.key} first: call TREE-SEARCH(T.root, ${o.key}).`, () => T.scene());
        const x = T.search(o.key, S);
        if (x) {
          rec.step(null, `Call TREE-DELETE(T, ${o.key}).`, () => T.scene({ [x]: "bad" }));
          T.delete(x, { a: 11, b: 12, c: 13, min: 4 });
          rec.step(null, `Deleted ${o.key}. Height is now ${Math.max(0, T.height())}.`, () => T.scene());
        }
      } else if (o.op === "walk") {
        const out: number[] = [];
        const walk = (id: string | null) => { if (!id) return; const n = T.get(id)!; walk(n.left); out.push(n.key); walk(n.right); };
        walk(T.root);
        rec.step(null, `In-order walk: ${out.join(", ")}.`, () => T.scene());
      }
    }
    rec.step(null, `Done. Height h = ${Math.max(0, T.height())}. Every operation follows one path, so it costs O(h). For n = ${T.nodes.size}, h is between ⌊lg n⌋ = ${Math.floor(Math.log2(Math.max(1, T.nodes.size)))} and n − 1 = ${Math.max(0, T.nodes.size - 1)}.`, () => T.scene());
  },
});

export const inorderWalk = defineViz<number[]>({
  id: "inorder-tree-walk",
  title: "INORDER-TREE-WALK",
  describe: (keys) => `the BST built by inserting ⟨${keys.join(", ")}⟩; first call INORDER-TREE-WALK(T.root)`,
  code: [
    "INORDER-TREE-WALK(x)",
    "    if x ≠ NIL",
    "        INORDER-TREE-WALK(x.left)",
    "        print x.key",
    "        INORDER-TREE-WALK(x.right)",
  ],
  counters: [{ key: "calls", label: "calls (incl. NIL)" }],
  inputHelp: "Keys, inserted in this order to build the tree.",
  parse: (t) => parseNumbers(t, { max: 25 }),
  format: fmtArr,
  presets: [
    { label: "Random", make: (n, r) => shuffleArr(Array.from({ length: n }, (_, i) => (i + 1) * 2), r) },
    { label: "Example", make: () => [15, 6, 18, 3, 7, 17, 20, 2, 4, 13, 9] },
  ],
  size: { min: 2, max: 25, default: 9 },
  run(keys, rec) {
    const T = new BST(new Rec(false));
    keys.forEach((k) => T.insert(k, { walk: 0, attach: 0 }));
    const out: number[] = [];
    const done = new Set<string>();
    const sc = (cur: string | null) => () => T.scene({ ...Object.fromEntries([...done].map((d) => [d, "done" as Tone])), ...(cur ? { [cur]: "active" as Tone } : {}) }, [arr(out, { label: "printed", hideIndex: true })]);
    const walk = (id: string | null, from: string | null) => {
      rec.count("calls");
      rec.enter(`INORDER-TREE-WALK(${id ? T.k(id) : "NIL"})`, { x: id ? T.k(id) : null });
      rec.step(2, `Test x ≠ NIL: ${yes(!!id)}.${id ? "" : " Nothing to do; return."}`, sc(id ?? from));
      if (id) {
        const n = T.get(id)!;
        rec.step(3, `Call INORDER-TREE-WALK(x.left = ${n.left ? T.k(n.left) : "NIL"}).`, sc(id));
        walk(n.left, id);
        rec.step(3, `Returned: everything in ${n.key}'s left subtree is printed.`, sc(id));
        rec.step(4, `print ${n.key}.`, sc(id));
        out.push(n.key);
        done.add(id);
        rec.step(5, `Call INORDER-TREE-WALK(x.right = ${n.right ? T.k(n.right) : "NIL"}).`, sc(id));
        walk(n.right, id);
        rec.step(5, `Returned: the subtree rooted at ${n.key} is done.`, sc(id));
      }
      rec.leave();
    };
    rec.step(null, `Call INORDER-TREE-WALK(T.root).`, sc(null));
    walk(T.root, null);
    rec.step(null, `Done: printed all ${keys.length} keys in sorted order with ${rec.counters.calls} calls (n real + n + 1 NIL calls): Θ(n).`, sc(null));
  },
  measure: {
    sizes: [16, 64, 256, 1024, 4096],
    families: [{ label: "Random tree", make: (n, r) => shuffleArr(Array.from({ length: n }, (_, i) => i), r) }],
    curves: ["n", "nlgn"],
  },
});

export const bstHeight = defineViz<number[]>({
  id: "bst-height",
  title: "Building a BST by insertion",
  signature: "BUILD-BST(k₁, …, kₙ)",
  describe: (keys) => descArr(keys, "keys"),
  code: [
    "for each key k in the input order",
    "    TREE-INSERT(T, k):  walk down from the root as in a search, remembering the parent y",
    "    make the new node the left or right child of y",
  ],
  counters: [{ key: "visit", label: "nodes visited" }],
  inputHelp: "Keys, inserted in this order. Try sorted vs. shuffled input.",
  parse: (t) => parseNumbers(t, { max: 31 }),
  format: fmtArr,
  presets: [
    { label: "Shuffled", make: (n, r) => shuffleArr(Array.from({ length: n }, (_, i) => i + 1), r) },
    { label: "Sorted", make: (n) => Array.from({ length: n }, (_, i) => i + 1) },
    { label: "Balanced order", make: (n) => { const out: number[] = []; const go = (a: number, b: number) => { if (a > b) return; const m = Math.floor((a + b) / 2); out.push(m); go(a, m - 1); go(m + 1, b); }; go(1, n); return out; } },
  ],
  size: { min: 2, max: 31, default: 15 },
  run(keys, rec) {
    const T = new BST(rec);
    rec.enter("BUILD-BST", { n: keys.length, k: null });
    keys.forEach((k) => {
      rec.step(1, `Next key: k = ${k}.`, () => T.scene());
      rec.set({ k });
      T.insert(k, { walk: 2, attach: 3 });
    });
    rec.step(1, "No keys left: the loop ends.", () => T.scene());
    rec.leave();
    const n = keys.length;
    rec.step(null, `Height ${T.height()} for n = ${n} (best possible ⌊lg n⌋ = ${Math.floor(Math.log2(n))}). Total ${rec.counters.visit ?? 0} nodes visited while inserting.`, () => T.scene());
  },
  measure: {
    sizes: [16, 64, 256, 512, 1024, 2048],
    families: [
      { label: "Shuffled", make: (n, r) => shuffleArr(Array.from({ length: n }, (_, i) => i), r) },
      { label: "Sorted", make: (n) => Array.from({ length: n }, (_, i) => i) },
    ],
    curves: ["nlgn", "n2"],
  },
});

export { parseArr };
