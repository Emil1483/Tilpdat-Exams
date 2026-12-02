import {
  descGraph, adjacency, bigRandomGraph, defineViz, fmtInf, formatGraph, graphScene, parseGraph, randomGraph,
  type ArrayScene, type Graph, type Rec, type Scene, type TableScene, type Tone, type TreeNode,
} from "../core";
import { PQ } from "../pq";

// Debugger semantics: rec.step(line, …) is recorded before that line executes.

const arr = (values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene => ({ kind: "array", values: [...values], ...o });
const yes = (b: boolean) => (b ? "true" : "false");
const W = { weighted: true };
const GRAPH_SIZE = { min: 3, max: 12, default: 6, label: "|V|" };
const BIG = [16, 32, 64, 128, 256, 512];

export const G_MST = `node a 0.03 0.5
node b 0.25 0.12
node c 0.5 0.12
node d 0.75 0.12
node e 0.97 0.5
node f 0.75 0.88
node g 0.5 0.88
node h 0.25 0.88
node i 0.38 0.5
a b 4
a h 8
b c 8
b h 11
c d 7
c f 4
c i 2
d e 9
d f 14
e f 10
f g 2
g h 1
g i 6
h i 7`;

export const G_SP = `source s
node s 0.05 0.5
node t 0.38 0.12
node x 0.78 0.12
node y 0.38 0.88
node z 0.78 0.88
s t 10
s y 5
t x 1
t y 2
y t 3
y x 9
y z 2
x z 4
z x 6
z s 7`;

export const G_NEG = `source s
node s 0.05 0.5
node t 0.38 0.12
node x 0.78 0.12
node y 0.38 0.88
node z 0.78 0.88
s t 6
s y 7
t x 5
t y 8
t z -4
x t -2
y x -3
y z 9
z s 2
z x 7`;

export const G_NEGCYCLE = `source s
node s 0.05 0.5
node a 0.4 0.15
node b 0.8 0.5
node c 0.4 0.85
s a 2
a b 1
b c -3
c a 1`;

export const G_DIJKSTRA_NEG = `source s
node s 0.05 0.5
node a 0.4 0.15
node b 0.4 0.85
node c 0.9 0.15
s a 2
s b 5
b a -4
a c 1`;

export const G_DAGSP = `source s
node r 0.03 0.5
node s 0.22 0.25
node t 0.42 0.75
node x 0.6 0.25
node y 0.8 0.75
node z 0.97 0.4
r s 5
r t 3
s t 2
s x 6
t x 7
t y 4
t z 2
x y -1
x z 1
y z -2`;

export const G_FW = `node 1 0.5 0.05
node 2 0.95 0.4
node 3 0.78 0.95
node 4 0.22 0.95
node 5 0.05 0.4
1 2 3
1 3 8
1 5 -4
2 4 1
2 5 7
3 2 4
4 1 2
4 3 -5
5 4 6`;

export const G_FLOW = `source s
target t
node s 0.03 0.5
node v1 0.33 0.1
node v2 0.33 0.9
node v3 0.67 0.1
node v4 0.67 0.9
node t 0.97 0.5
s v1 16
s v2 13
v1 v3 12
v2 v1 4
v2 v4 14
v3 v2 9
v3 t 20
v4 v3 7
v4 t 4`;

const wPresets = (directed: boolean, minW = 1) => [
  { label: "Random", make: (n: number, r: () => number) => ({ ...randomGraph(n, r, { directed, extra: 0.8, minW }), source: "a" }) },
  { label: "Random dense", make: (n: number, r: () => number) => ({ ...randomGraph(n, r, { directed, extra: 1.6, minW }), source: "a" }) },
];

const fmtW = (g: Graph) => formatGraph(g, true);

// ───────────── disjoint sets ─────────────

type DsOp = { op: "make"; xs: string[] } | { op: "union"; a: string; b: string } | { op: "find"; a: string };
interface DsIn { ops: DsOp[]; compress: boolean; rank: boolean }

export const disjointSet = defineViz<DsIn>({
  id: "disjoint-set",
  title: "Disjoint-set forest",
  describe: (x) => `${x.ops.length} operations; union by rank ${x.rank ? "on" : "off"}, path compression ${x.compress ? "on" : "off"}`,
  code: [
    "MAKE-SET(x):  x.p = x;  x.rank = 0",
    "UNION(x, y):  LINK(FIND-SET(x), FIND-SET(y))",
    "LINK(x, y):  if x.rank > y.rank  y.p = x",
    "             else  x.p = y;  if x.rank == y.rank  y.rank = y.rank + 1",
    "FIND-SET(x):  if x ≠ x.p",
    "                  x.p = FIND-SET(x.p)          // path compression",
    "              return x.p",
  ],
  counters: [{ key: "steps", label: "parent pointers followed" }],
  inputHelp: "Lines: make a b c …, union a b, find c. Optional: compression = off, rank = off.",
  parse(t) {
    const ops: DsOp[] = [];
    let compress = true, rank = true;
    for (const raw of t.split("\n")) {
      const p = raw.replace(/#.*/, "").trim().split(/[\s=:]+/).filter(Boolean);
      if (!p.length) continue;
      const c = p[0].toLowerCase();
      if (c === "compression") compress = p[1] !== "off";
      else if (c === "rank") rank = p[1] !== "off";
      else if (c === "make" || c === "make-set") ops.push({ op: "make", xs: p.slice(1) });
      else if (c === "union") { if (p.length < 3) throw new Error("union needs two elements."); ops.push({ op: "union", a: p[1], b: p[2] }); }
      else if (c === "find" || c === "find-set") ops.push({ op: "find", a: p[1] });
      else throw new Error(`Unknown line "${raw.trim()}".`);
    }
    return { ops, compress, rank };
  },
  format: (x) => [`compression = ${x.compress ? "on" : "off"}`, `rank = ${x.rank ? "on" : "off"}`, ...x.ops.map((o) => (o.op === "make" ? `make ${o.xs.join(" ")}` : o.op === "union" ? `union ${o.a} ${o.b}` : `find ${o.a}`))].join("\n"),
  presets: [
    { label: "Example", make: () => ({ compress: true, rank: true, ops: [{ op: "make", xs: "abcdefgh".split("") }, { op: "union", a: "a", b: "b" }, { op: "union", a: "c", b: "d" }, { op: "union", a: "a", b: "c" }, { op: "union", a: "e", b: "f" }, { op: "union", a: "g", b: "h" }, { op: "union", a: "e", b: "g" }, { op: "union", a: "a", b: "e" }, { op: "find", a: "h" }, { op: "find", a: "b" }] }) },
    { label: "Chain, no heuristics", make: (n) => ({ compress: false, rank: false, ops: [{ op: "make", xs: "abcdefghijkl".slice(0, n).split("") }, ...Array.from({ length: n - 1 }, (_, i) => ({ op: "union" as const, a: "abcdefghijkl"[i], b: "abcdefghijkl"[i + 1] })), { op: "find", a: "a" }, { op: "find", a: "a" }] }) },
    { label: "Chain, compression only", make: (n) => ({ compress: true, rank: false, ops: [{ op: "make", xs: "abcdefghijkl".slice(0, n).split("") }, ...Array.from({ length: n - 1 }, (_, i) => ({ op: "union" as const, a: "abcdefghijkl"[i], b: "abcdefghijkl"[i + 1] })), { op: "find", a: "a" }, { op: "find", a: "a" }] }) },
  ],
  size: { min: 3, max: 10, default: 6, label: "elements" },
  run(x, rec) { dsRun(x, rec); },
  measure: {
    sizes: [32, 64, 128, 256, 512],
    families: [
      { label: "Rank + compression", make: (n) => chainOps(n, true, true) },
      { label: "Rank only", make: (n) => chainOps(n, false, true) },
      { label: "No heuristics", make: (n) => chainOps(n, false, false) },
    ],
    x: (i) => i.ops.reduce((s, o) => s + (o.op === "make" ? o.xs.length : 1), 0),
    xLabel: "m (operations)",
    curves: ["n", "nlgn", "n2"],
    note: "Input: n MAKE-SETs, n − 1 UNIONs that link a chain, then n FIND-SETs on the deepest element.",
  },
});

function chainOps(n: number, compress: boolean, rank: boolean): DsIn {
  const xs = Array.from({ length: n }, (_, i) => `x${i}`);
  return {
    compress, rank,
    ops: [{ op: "make", xs }, ...xs.slice(1).map((b, i) => ({ op: "union" as const, a: xs[i], b })), ...xs.map(() => ({ op: "find" as const, a: "x0" }))],
  };
}

function dsRun(x: DsIn, rec: Rec) {
  const p = new Map<string, string>(), rk = new Map<string, number>();
  const sc = (hl: Record<string, Tone> = {}) => (): Scene => {
    const kids = new Map<string, string[]>();
    for (const [v, par] of p) if (v !== par) kids.set(par, [...(kids.get(par) ?? []), v]);
    const nodes: TreeNode[] = [...p.keys()].map((v) => ({ id: v, label: v, sub: x.rank ? `r${rk.get(v)}` : undefined, tone: hl[v], children: kids.get(v) ?? [] }));
    return { kind: "tree", label: `Forest (${x.rank ? "union by rank" : "no rank"}, ${x.compress ? "path compression" : "no compression"})`, nodes, roots: [...p.keys()].filter((v) => p.get(v) === v) };
  };
  const find = (v: string): string => {
    rec.enter(`FIND-SET(${v})`, { x: v, "x.p": p.get(v)! });
    const root = p.get(v) === v;
    rec.step(5, `Test x ≠ x.p: ${v} ≠ ${p.get(v)} is ${yes(!root)}.`, sc({ [v]: "active" }));
    if (!root) {
      const par = p.get(v)!;
      rec.step(6, `Call FIND-SET(${par}).`, sc({ [v]: "active", [par]: "compare" }));
      rec.count("steps");
      const r = find(par);
      if (x.compress) {
        rec.step(6, `FIND-SET(${par}) returned ${r}: x.p = ${r}${par !== r ? " (path compression: point straight at the root)" : ""}.`, sc({ [v]: "swap", [r]: "good" }));
        p.set(v, r);
        rec.set({ "x.p": r });
      } else {
        rec.step(6, `FIND-SET(${par}) returned ${r}. (Compression is off, so x.p stays ${par}.)`, sc({ [v]: "active", [r]: "good" }));
      }
      rec.step(7, `return ${r}.`, sc({ [r]: "good" }));
      rec.leave();
      return r;
    }
    rec.step(7, `return x.p = ${v} (x is the root).`, sc({ [v]: "good" }));
    rec.leave();
    return v;
  };
  const link = (a: string, b: string) => {
    rec.enter(`LINK(${a}, ${b})`, x.rank ? { x: a, y: b, "x.rank": rk.get(a)!, "y.rank": rk.get(b)! } : { x: a, y: b });
    if (x.rank) {
      const gt = rk.get(a)! > rk.get(b)!;
      rec.step(3, `Test x.rank > y.rank: ${rk.get(a)} > ${rk.get(b)} is ${yes(gt)}.${gt ? ` y.p = x: ${b} goes under ${a}.` : ""}`, sc({ [a]: "active", [b]: "active" }));
      if (gt) { p.set(b, a); rec.leave(); return; }
    }
    const eq = rk.get(a) === rk.get(b);
    rec.step(4, `x.p = y: ${a} goes under ${b}.${x.rank && eq ? ` Equal ranks, so ${b}.rank = ${rk.get(b)! + 1}.` : ""}`, sc({ [a]: "swap", [b]: "good" }));
    p.set(a, b);
    if (x.rank && eq) rk.set(b, rk.get(b)! + 1);
    rec.leave();
  };
  rec.step(null, "No sets yet.", sc());
  for (const o of x.ops) {
    if (o.op === "make") {
      for (const v of o.xs) {
        if (p.has(v)) continue;
        rec.enter(`MAKE-SET(${v})`, { x: v });
        rec.step(1, `${v}.p = ${v}; ${v}.rank = 0: a new one-element tree.`, sc());
        p.set(v, v); rk.set(v, 0);
        rec.leave();
      }
    } else if (o.op === "find") {
      if (!p.has(o.a)) throw new Error(`${o.a} was never made.`);
      rec.step(null, `Call FIND-SET(${o.a}).`, sc({ [o.a]: "active" }));
      const r = find(o.a);
      rec.step(null, `FIND-SET(${o.a}) returned ${r}.`, sc({ [r]: "good" }));
    } else {
      if (!p.has(o.a) || !p.has(o.b)) throw new Error(`union ${o.a} ${o.b}: make both first.`);
      rec.step(null, `Call UNION(${o.a}, ${o.b}).`, sc());
      rec.enter(`UNION(${o.a}, ${o.b})`, { x: o.a, y: o.b });
      rec.step(2, `Call FIND-SET(${o.a}).`, sc({ [o.a]: "active" }));
      const a = find(o.a);
      rec.set({ "FIND-SET(x)": a });
      rec.step(2, `FIND-SET(${o.a}) returned ${a}. Call FIND-SET(${o.b}).`, sc({ [o.b]: "active" }));
      const b = find(o.b);
      rec.set({ "FIND-SET(y)": b });
      if (a === b) {
        rec.step(2, `FIND-SET(${o.b}) returned ${b}: the same root, so ${o.a} and ${o.b} are already in the same set.`, sc({ [a]: "good" }));
      } else {
        rec.step(2, `FIND-SET(${o.b}) returned ${b}. Call LINK(${a}, ${b}).`, sc({ [a]: "active", [b]: "active" }));
        link(a, b);
        rec.step(2, `LINK returned: the two trees are merged.`, sc());
      }
      rec.leave();
    }
  }
  rec.step(null, `Done: ${rec.counters.steps ?? 0} pointer steps in total. With both heuristics, m operations cost O(m α(n)) — practically linear.`, sc());
}

// ───────────── Kruskal ─────────────

export const kruskal = defineViz<Graph>({
  id: "kruskal",
  title: "MST-KRUSKAL",
  signature: "MST-KRUSKAL(G, w)",
  describe: (g) => descGraph(g, ", undirected, weighted"),
  code: [
    "A = ∅",
    "for each vertex v ∈ G.V:  MAKE-SET(v)",
    "sort the edges of G.E into nondecreasing order by weight w",
    "for each edge (u, v) ∈ G.E, taken in that order",
    "    if FIND-SET(u) ≠ FIND-SET(v)          // different trees?",
    "        A = A ∪ {(u, v)};  UNION(u, v)",
    "return A",
  ],
  counters: [{ key: "ops", label: "sort comparisons + find steps" }],
  inputHelp: 'Undirected weighted edges "a b 4", one per line.',
  parse: (t) => parseGraph(t, W),
  format: fmtW,
  presets: [{ label: "Example", make: () => parseGraph(G_MST, W) }, ...wPresets(false)],
  size: GRAPH_SIZE,
  run(g, rec) {
    const p = new Map<string, string>(), rk = new Map<string, number>();
    const find = (v: string): string => { rec.count("ops"); if (p.get(v) !== v) p.set(v, find(p.get(v)!)); return p.get(v)!; };
    const quietFind = (v: string): string => (p.get(v) === v ? v : quietFind(p.get(v)!));
    let edges = [...g.edges];
    let sorted = false;
    const status = new Map<number, Tone>();
    let total = 0, size = 0;
    const roots = () => {
      const m = new Map<string, number>();
      let k = 0;
      if (!p.size) return m;
      for (const n of g.nodes) {
        const r = quietFind(n.id);
        if (!m.has(r) && g.nodes.filter((q) => quietFind(q.id) === r).length > 1) m.set(r, k++);
      }
      return m;
    };
    const sc = (cur: number | null) => (): Scene => {
      const rm = roots();
      return {
        kind: "multi",
        parts: [
          graphScene(g, false, {
            tone: (id) => (p.size && rm.has(quietFind(id)) ? (`c${rm.get(quietFind(id))! % 6}` as Tone) : undefined),
            edgeTone: (a, b) => { const k = edges.findIndex((e) => (e.u === a && e.v === b) || (e.u === b && e.v === a)); return k === cur ? "active" : status.get(k); },
          }),
          arr(edges.map((e) => `${e.u}${e.v}:${e.w}`), { label: sorted ? "edges sorted by weight" : "edges", hideIndex: true, tones: Object.fromEntries(edges.map((_, k) => [k, k === cur ? "active" : status.get(k) === "good" ? "good" : status.get(k) === "muted" ? "muted" : "none"])) as Record<number, Tone> }),
        ],
      };
    };
    rec.step(null, "Call MST-KRUSKAL(G, w).", sc(null));
    rec.enter("MST-KRUSKAL(G, w)", { "|A|": null, "w(A)": null });
    rec.step(1, "A = ∅.", sc(null));
    rec.set({ "|A|": 0, "w(A)": 0 });
    for (const n of g.nodes) {
      rec.step(2, `MAKE-SET(${n.id}).`, sc(null));
      p.set(n.id, n.id); rk.set(n.id, 0);
    }
    rec.step(3, `Sort the ${edges.length} edges by weight: Θ(E lg E) = Θ(E lg V).`, sc(null));
    edges = [...g.edges].sort((a, b) => { rec.count("ops"); return a.w - b.w; });
    sorted = true;
    for (let k = 0; ; k++) {
      rec.step(4, k < edges.length ? `Next edge: (${edges[k].u}, ${edges[k].v}) with weight ${edges[k].w}.` : "No edges left; the loop ends.", sc(k < edges.length ? k : null));
      if (k >= edges.length) break;
      const e = edges[k];
      rec.set({ u: e.u, v: e.v, "w(u, v)": e.w });
      const a = find(e.u), b = find(e.v);
      rec.step(5, `Test FIND-SET(${e.u}) ≠ FIND-SET(${e.v}): ${a} ≠ ${b} is ${yes(a !== b)}.${a === b ? " Both ends are in the same tree — the edge would close a cycle. Skip it." : ""}`, sc(k));
      if (a === b) { status.set(k, "muted"); continue; }
      rec.step(6, `(${e.u}, ${e.v}) is a light edge crossing a cut that respects A, so it is safe: add it and UNION the two trees.`, sc(k));
      status.set(k, "good");
      total += e.w; size++;
      if (rk.get(a)! > rk.get(b)!) p.set(b, a); else { p.set(a, b); if (rk.get(a) === rk.get(b)) rk.set(b, rk.get(b)! + 1); }
      rec.set({ "|A|": size, "w(A)": total });
    }
    rec.step(7, `return A: ${size} edges, total weight ${total}.`, sc(null));
    rec.leave();
    rec.step(null, `MST weight ${total}. Sorting dominates: O(E lg V); the V MAKE-SETs and 2E FIND-SETs add only O(E α(V)).`, sc(null));
  },
  measure: {
    sizes: BIG,
    families: [{ label: "E ≈ 4V", make: (n, r) => bigRandomGraph(n, 4 * n, r, { maxW: 1000 }) }],
    x: (g) => g.edges.length,
    xLabel: "E",
    curves: ["n", "nlgn"],
  },
});

// ───────────── Prim ─────────────

export const prim = defineViz<Graph>({
  id: "prim",
  title: "MST-PRIM",
  signature: "MST-PRIM(G, w, r)",
  describe: (g) => descGraph(g, ", undirected, weighted").replace(", s = ", ", r = "),
  code: [
    "for each u ∈ G.V:  u.key = ∞;  u.π = NIL",
    "r.key = 0;  Q = G.V                       // min-priority queue on key",
    "while Q ≠ ∅",
    "    u = EXTRACT-MIN(Q)                     // add u to the tree",
    "    for each v in G.Adj[u]",
    "        if v ∈ Q and w(u, v) < v.key",
    "            v.π = u;  v.key = w(u, v)        // DECREASE-KEY",
  ],
  counters: [{ key: "pq", label: "heap comparisons" }, { key: "edge", label: "edges scanned" }],
  inputHelp: 'Undirected weighted edges "a b 4". Optional line "source r" for the root.',
  parse: (t) => parseGraph(t, { weighted: true, needSource: true }),
  format: fmtW,
  presets: [{ label: "Example", make: () => ({ ...parseGraph(G_MST, W), source: "a" }) }, ...wPresets(false)],
  size: GRAPH_SIZE,
  run(g, rec) {
    const adj = adjacency(g, false);
    const r = g.source ?? g.nodes[0].id;
    const key = new Map<string, number>(), pi = new Map<string, string | null>(), inTree = new Set<string>();
    const Q = new PQ(rec, "pq");
    let qOn = false;
    const sc = (u?: string, e?: [string, string]) => (): Scene => ({
      kind: "multi",
      parts: [
        graphScene(g, false, {
          tone: (id) => (id === u ? "active" : inTree.has(id) ? "black" : undefined),
          sub: (id) => (key.has(id) ? `key=${fmtInf(key.get(id)!)}` : undefined),
          edgeTone: (a, b) => (e && ((e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)) ? "active" : (pi.get(b) === a || pi.get(a) === b) ? ((inTree.has(a) && inTree.has(b)) ? "good" : "compare") : undefined),
        }),
        arr(qOn ? Q.sorted().map((q) => `${q.id}:${fmtInf(q.key)}`) : [], { label: "Q (by key)", hideIndex: true }),
      ],
    });
    rec.step(null, `Call MST-PRIM(G, w, ${r}).`, sc());
    rec.enter(`MST-PRIM(G, w, ${r})`, { r, u: null, v: null });
    rec.step(1, "Every vertex: key = ∞, π = NIL.", sc());
    for (const n of g.nodes) { key.set(n.id, Infinity); pi.set(n.id, null); }
    rec.step(2, `${r}.key = 0; put every vertex in the min-priority queue Q.`, sc(r));
    key.set(r, 0);
    for (const n of g.nodes) Q.insert(n.id, key.get(n.id)!);
    qOn = true;
    let total = 0;
    for (;;) {
      rec.step(3, `Test Q ≠ ∅: ${Q.size} vertices left, ${yes(Q.size > 0)}.`, sc());
      if (!Q.size) break;
      const peek = Q.sorted()[0];
      rec.step(4, `u = EXTRACT-MIN(Q) = ${peek.id} (key ${fmtInf(peek.key)}): it joins the tree${pi.get(peek.id) ? ` via (${pi.get(peek.id)}, ${peek.id})` : ""}.`, sc(peek.id));
      const { id: u } = Q.extractMin();
      inTree.add(u);
      if (pi.get(u)) total += key.get(u)!;
      rec.set({ u, "u.key": key.get(u), v: null, "w(u, v)": null, "v.key": null });
      const nb = adj.get(u)!;
      for (let k = 0; ; k++) {
        rec.step(5, k < nb.length ? `for loop: v = ${nb[k].v}.` : `No more neighbours of ${u}; the loop ends.`, sc(u, k < nb.length ? [u, nb[k].v] : undefined));
        if (k >= nb.length) break;
        const { v, w } = nb[k];
        rec.count("edge");
        rec.set({ v, "w(u, v)": w, "v.key": key.get(v) });
        const ok = Q.has(v) && w < key.get(v)!;
        rec.step(6, Q.has(v) ? `Test v ∈ Q and w(u, v) < v.key: ${w} < ${fmtInf(key.get(v)!)} is ${yes(ok)}.` : `Test v ∈ Q: ${v} is already in the tree, false.`, sc(u, [u, v]));
        if (!ok) continue;
        rec.step(7, `${v}.π = ${u}; DECREASE-KEY: ${v}.key = ${w}.`, sc(u, [u, v]));
        key.set(v, w); pi.set(v, u); Q.decreaseKey(v, w);
        rec.set({ "v.key": w });
      }
    }
    rec.leave();
    rec.step(null, `MST weight ${total}. V EXTRACT-MINs and up to E DECREASE-KEYs, each O(lg V) with a binary heap: O(E lg V). With a Fibonacci heap: O(E + V lg V).`, sc());
  },
  measure: {
    sizes: BIG,
    families: [{ label: "E ≈ 4V", make: (n, r) => bigRandomGraph(n, 4 * n, r, { maxW: 1000 }) }],
    x: (g) => g.edges.length,
    xLabel: "E",
    curves: ["n", "nlgn"],
  },
});

// ───────────── single-source shortest paths ─────────────

function spScene(g: Graph, d: Map<string, number>, pi: Map<string, string | null>, o: { u?: string; e?: [string, string]; black?: Set<string>; bad?: Set<string>; label?: string } = {}) {
  return graphScene(g, true, {
    label: o.label,
    tone: (id) => (o.bad?.has(id) ? "bad" : id === o.u ? "active" : o.black?.has(id) ? "black" : undefined),
    sub: (id) => (d.has(id) ? `d=${fmtInf(d.get(id)!)}` : undefined),
    edgeTone: (a, b) => (o.e && o.e[0] === a && o.e[1] === b ? "active" : pi.get(b) === a ? "good" : undefined),
  });
}

function initSS(g: Graph, d: Map<string, number>, pi: Map<string, string | null>) {
  for (const n of g.nodes) { d.set(n.id, Infinity); pi.set(n.id, null); }
  d.set(g.source ?? g.nodes[0].id, 0);
}

/** RELAX as one step: describe what it will do, then apply it. */
function relaxStep(u: string, v: string, w: number, d: Map<string, number>, pi: Map<string, string | null>, rec: Rec) {
  rec.set({ u, v, "w(u, v)": w, "u.d": d.get(u), "v.d": d.get(v) });
  const better = d.get(u)! + w < d.get(v)!;
  const msg = better
    ? `RELAX(${u}, ${v}): ${fmtInf(d.get(u)!)} + ${w} = ${d.get(u)! + w} < ${fmtInf(d.get(v)!)}, so ${v}.d = ${d.get(u)! + w} and ${v}.π = ${u}.`
    : `RELAX(${u}, ${v}): ${fmtInf(d.get(u)!)} + ${w} ≥ ${fmtInf(d.get(v)!)}, no change.`;
  return {
    msg,
    better,
    apply() {
      rec.count("relax");
      if (better) {
        d.set(v, d.get(u)! + w);
        pi.set(v, u);
        rec.set({ "v.d": d.get(v) });
      }
    },
  };
}

export function bellmanFordQuiet(g: Graph) {
  const d = new Map<string, number>(), pi = new Map<string, string | null>();
  initSS(g, d, pi);
  for (let i = 1; i < g.nodes.length; i++) for (const e of g.edges) if (d.get(e.u)! + e.w < d.get(e.v)!) d.set(e.v, d.get(e.u)! + e.w);
  return d;
}

export const bellmanFord = defineViz<Graph>({
  id: "bellman-ford",
  title: "BELLMAN-FORD",
  signature: "BELLMAN-FORD(G, w, s)",
  describe: (g) => descGraph(g, ", directed, weighted"),
  code: [
    "INITIALIZE-SINGLE-SOURCE(G, s)            // v.d = ∞, v.π = NIL;  s.d = 0",
    "for i = 1 to |V| − 1",
    "    for each edge (u, v) ∈ G.E",
    "        RELAX(u, v, w)                     // if v.d > u.d + w(u, v): v.d = u.d + w(u, v); v.π = u",
    "for each edge (u, v) ∈ G.E",
    "    if v.d > u.d + w(u, v)  return FALSE  // negative-weight cycle reachable from s",
    "return TRUE",
  ],
  counters: [{ key: "relax", label: "RELAX calls" }],
  inputHelp: 'Directed weighted edges "u v w" (negative weights allowed), processed in this order. Line "source s".',
  parse: (t) => parseGraph(t, { weighted: true, needSource: true }),
  format: fmtW,
  presets: [
    { label: "Negative edges", make: () => parseGraph(G_NEG, W) },
    { label: "Negative cycle", make: () => parseGraph(G_NEGCYCLE, W) },
    { label: "Random", make: (n, r) => ({ ...randomGraph(n, r, { directed: true, extra: 0.8, minW: -2, maxW: 9 }), source: "a" }) },
  ],
  size: { min: 3, max: 8, default: 5, label: "|V|" },
  run(g, rec) {
    const d = new Map<string, number>(), pi = new Map<string, string | null>();
    const s = g.source ?? g.nodes[0].id;
    const V = g.nodes.length;
    rec.step(null, `Call BELLMAN-FORD(G, w, ${s}).`, () => spScene(g, d, pi));
    rec.enter(`BELLMAN-FORD(G, w, ${s})`, { s, i: null });
    rec.step(1, `INITIALIZE-SINGLE-SOURCE: ${s}.d = 0, every other estimate ∞.`, () => spScene(g, d, pi, { u: s }));
    initSS(g, d, pi);
    for (let i = 1; ; i++) {
      rec.step(2, i <= V - 1 ? `for loop: pass i = ${i} of ${V - 1}.` : `for loop: i would become ${i} > |V| − 1 = ${V - 1}, so the loop ends.`, () => spScene(g, d, pi));
      if (i > V - 1) break;
      rec.set({ i, u: null, v: null });
      for (let k = 0; ; k++) {
        rec.step(3, k < g.edges.length ? `Next edge: (${g.edges[k].u}, ${g.edges[k].v}).` : `All edges relaxed in pass ${i}: every shortest path with at most ${i} edge${i > 1 ? "s" : ""} is now correct.`, () => spScene(g, d, pi, k < g.edges.length ? { e: [g.edges[k].u, g.edges[k].v] } : {}));
        if (k >= g.edges.length) break;
        const e = g.edges[k];
        const r = relaxStep(e.u, e.v, e.w, d, pi, rec);
        rec.step(4, r.msg, () => spScene(g, d, pi, { e: [e.u, e.v] }));
        r.apply();
      }
    }
    rec.set({ i: null });
    for (let k = 0; ; k++) {
      rec.step(5, k < g.edges.length ? `Check edge (${g.edges[k].u}, ${g.edges[k].v}).` : "Every edge checked.", () => spScene(g, d, pi, k < g.edges.length ? { e: [g.edges[k].u, g.edges[k].v] } : {}));
      if (k >= g.edges.length) break;
      const e = g.edges[k];
      rec.set({ u: e.u, v: e.v, "w(u, v)": e.w, "u.d": d.get(e.u), "v.d": d.get(e.v) });
      const neg = d.get(e.u)! + e.w < d.get(e.v)!;
      rec.step(6, `Test v.d > u.d + w(u, v): ${fmtInf(d.get(e.v)!)} > ${fmtInf(d.get(e.u)!)} + ${e.w} is ${yes(neg)}.${neg ? " An edge can still be relaxed after |V| − 1 passes: there is a negative-weight cycle. Return FALSE." : ""}`, () => spScene(g, d, pi, { e: [e.u, e.v], bad: neg ? new Set([e.v]) : undefined }));
      if (neg) {
        rec.leave();
        rec.step(null, "BELLMAN-FORD returned FALSE: a negative-weight cycle is reachable from the source, so shortest paths are not defined.", () => spScene(g, d, pi, { bad: new Set([e.v]) }));
        return;
      }
    }
    rec.step(7, "return TRUE: no negative-weight cycle is reachable.", () => spScene(g, d, pi));
    rec.leave();
    rec.step(null, `The d values are the shortest-path distances. ${rec.counters.relax} RELAX calls = (|V| − 1)·|E| = Θ(VE).`, () => spScene(g, d, pi));
  },
  measure: {
    sizes: [8, 16, 32, 64, 128, 256],
    families: [{ label: "E ≈ 3V", make: (n, r) => bigRandomGraph(n, 3 * n, r, { directed: true }) }],
    x: (g) => g.nodes.length,
    xLabel: "V (with E ≈ 3V)",
    curves: ["n", "n2", "n3"],
  },
});

export const dagShortestPaths = defineViz<Graph>({
  id: "dag-sp",
  title: "DAG-SHORTEST-PATHS",
  signature: "DAG-SHORTEST-PATHS(G, w, s)",
  describe: (g) => descGraph(g, ", directed acyclic, weighted"),
  code: [
    "topologically sort the vertices of G",
    "INITIALIZE-SINGLE-SOURCE(G, s)",
    "for each vertex u, taken in topologically sorted order",
    "    for each vertex v in G.Adj[u]",
    "        RELAX(u, v, w)",
  ],
  counters: [{ key: "relax", label: "RELAX calls" }],
  inputHelp: 'Directed acyclic weighted edges "u v w" (negative weights are fine). Line "source s".',
  parse: (t) => parseGraph(t, { weighted: true, needSource: true }),
  format: fmtW,
  presets: [
    { label: "Example", make: () => parseGraph(G_DAGSP, W) },
    { label: "Random DAG", make: (n, r) => ({ ...randomGraph(n, r, { directed: true, dag: true, extra: 0.9, minW: -3, maxW: 9 }), source: "a" }) },
  ],
  size: GRAPH_SIZE,
  run(g, rec) {
    const adj = adjacency(g, true);
    const sorted = topo(g);
    if (!sorted) throw new Error("The graph has a cycle, so it isn't a DAG.");
    let order: string[] = [];
    const d = new Map<string, number>(), pi = new Map<string, string | null>();
    const done = new Set<string>();
    const sc = (o: { u?: string; e?: [string, string] } = {}) => (): Scene => ({
      kind: "multi",
      parts: [spScene(g, d, pi, { ...o, black: done }), arr(order, { label: "topological order", hideIndex: true, tones: Object.fromEntries(order.map((v, k) => [k, v === o.u ? "active" : done.has(v) ? "done" : "none"])) as Record<number, Tone> })],
    });
    rec.step(null, `Call DAG-SHORTEST-PATHS(G, w, ${g.source}).`, sc());
    rec.enter(`DAG-SHORTEST-PATHS(G, w, ${g.source})`, { s: g.source, u: null });
    rec.step(1, "Topologically sort the vertices (by DFS, Θ(V + E)).", sc());
    order = sorted;
    rec.step(2, `INITIALIZE-SINGLE-SOURCE: ${g.source}.d = 0, every other estimate ∞.`, sc());
    initSS(g, d, pi);
    for (let k = 0; ; k++) {
      rec.step(3, k < order.length ? `Next in topological order: u = ${order[k]} (d = ${fmtInf(d.get(order[k])!)}). Every edge into u has been relaxed already, so u.d is final.` : "All vertices processed; the loop ends.", sc(k < order.length ? { u: order[k] } : {}));
      if (k >= order.length) break;
      const u = order[k];
      rec.set({ u, "u.d": d.get(u), v: null, "w(u, v)": null, "v.d": null });
      const nb = adj.get(u)!;
      for (let j = 0; ; j++) {
        rec.step(4, j < nb.length ? `for loop: v = ${nb[j].v}.` : `No more edges out of ${u}; the loop ends.`, sc({ u, e: j < nb.length ? [u, nb[j].v] : undefined }));
        if (j >= nb.length) break;
        const r = relaxStep(u, nb[j].v, nb[j].w, d, pi, rec);
        rec.step(5, r.msg, sc({ u, e: [u, nb[j].v] }));
        r.apply();
      }
      done.add(u);
    }
    rec.leave();
    rec.step(null, `Done: each edge relaxed exactly once (${rec.counters.relax} RELAX calls). Θ(V + E). This is dynamic programming over the DAG of subproblems.`, sc());
  },
  measure: {
    sizes: BIG,
    families: [{ label: "DAG, E ≈ 3V", make: (n, r) => bigRandomGraph(n, 3 * n, r, { directed: true, dag: true }) }],
    x: (g) => g.nodes.length + g.edges.length,
    xLabel: "V + E",
    counter: "relax",
    curves: ["n", "nlgn"],
  },
});

function topo(g: Graph): string[] | null {
  const adj = adjacency(g, true);
  const state = new Map<string, number>();
  const out: string[] = [];
  let ok = true;
  const visit = (u: string) => {
    state.set(u, 1);
    for (const { v } of adj.get(u)!) {
      if (state.get(v) === 1) ok = false;
      if (!state.has(v)) visit(v);
    }
    state.set(u, 2);
    out.unshift(u);
  };
  for (const n of g.nodes) if (!state.has(n.id)) visit(n.id);
  return ok ? out : null;
}

export const dijkstra = defineViz<Graph>({
  id: "dijkstra",
  title: "DIJKSTRA",
  signature: "DIJKSTRA(G, w, s)",
  describe: (g) => descGraph(g, ", directed, weighted"),
  code: [
    "INITIALIZE-SINGLE-SOURCE(G, s)",
    "S = ∅;  Q = G.V                          // min-priority queue on v.d",
    "while Q ≠ ∅",
    "    u = EXTRACT-MIN(Q);  S = S ∪ {u}       // u.d is now final (if weights ≥ 0)",
    "    for each vertex v in G.Adj[u]",
    "        RELAX(u, v, w)                     // DECREASE-KEY if v.d drops",
  ],
  counters: [{ key: "pq", label: "heap comparisons" }, { key: "relax", label: "RELAX calls" }],
  inputHelp: 'Directed weighted edges "u v w" (weights should be ≥ 0 — try a negative one to see it fail). Line "source s".',
  parse: (t) => parseGraph(t, { weighted: true, needSource: true }),
  format: fmtW,
  presets: [
    { label: "Example", make: () => parseGraph(G_SP, W) },
    { label: "Negative edge (fails)", make: () => parseGraph(G_DIJKSTRA_NEG, W) },
    ...wPresets(true),
  ],
  size: GRAPH_SIZE,
  run(g, rec) {
    const adj = adjacency(g, true);
    const d = new Map<string, number>(), pi = new Map<string, string | null>();
    const S = new Set<string>();
    const Q = new PQ(rec, "pq");
    let qOn = false;
    const sc = (o: { u?: string; e?: [string, string]; bad?: Set<string> } = {}) => (): Scene => ({
      kind: "multi",
      parts: [spScene(g, d, pi, { ...o, black: S }), arr(qOn ? Q.sorted().map((q) => `${q.id}:${fmtInf(q.key)}`) : [], { label: "Q (by d)", hideIndex: true })],
    });
    rec.step(null, `Call DIJKSTRA(G, w, ${g.source}).`, sc());
    rec.enter(`DIJKSTRA(G, w, ${g.source})`, { s: g.source, u: null, "|S|": null });
    rec.step(1, `INITIALIZE-SINGLE-SOURCE: ${g.source}.d = 0, every other estimate ∞.`, sc());
    initSS(g, d, pi);
    rec.step(2, "S = ∅; put every vertex in Q, keyed on d.", sc());
    for (const n of g.nodes) Q.insert(n.id, d.get(n.id)!);
    qOn = true;
    rec.set({ "|S|": 0 });
    for (;;) {
      rec.step(3, `Test Q ≠ ∅: ${Q.size} vertices left, ${yes(Q.size > 0)}.`, sc());
      if (!Q.size) break;
      const peek = Q.sorted()[0];
      rec.step(4, `u = EXTRACT-MIN(Q) = ${peek.id} (d = ${fmtInf(peek.key)}), the closest unfinished vertex. Add it to S.`, sc({ u: peek.id }));
      const { id: u } = Q.extractMin();
      S.add(u);
      rec.set({ u, "u.d": d.get(u), "|S|": S.size, v: null, "w(u, v)": null, "v.d": null });
      const nb = adj.get(u)!;
      for (let k = 0; ; k++) {
        rec.step(5, k < nb.length ? `for loop: v = ${nb[k].v}.` : `No more edges out of ${u}; the loop ends.`, sc({ u, e: k < nb.length ? [u, nb[k].v] : undefined }));
        if (k >= nb.length) break;
        const v = nb[k].v;
        const r = relaxStep(u, v, nb[k].w, d, pi, rec);
        const late = r.better && !Q.has(v);
        rec.step(6, r.msg + (r.better && Q.has(v) ? " DECREASE-KEY in Q." : "") + (late ? ` But ${v} has already left Q — its outgoing edges will never be relaxed again!` : ""), sc({ u, e: [u, v] }));
        r.apply();
        if (r.better && Q.has(v)) Q.decreaseKey(v, d.get(v)!);
      }
    }
    rec.leave();
    const truth = g.edges.some((e) => e.w < 0) ? bellmanFordQuiet(g) : null;
    const wrong = new Set(truth ? g.nodes.map((n) => n.id).filter((id) => truth.get(id) !== d.get(id)) : []);
    rec.step(null, wrong.size
      ? `Wrong answer for ${[...wrong].join(", ")} (true distance${wrong.size > 1 ? "s" : ""}: ${[...wrong].map((v) => `${v} = ${truth!.get(v)}`).join(", ")}). A negative edge let a vertex's distance drop after it was extracted.`
      : `Done. V EXTRACT-MINs + up to E DECREASE-KEYs, each O(lg V) with a binary heap: O((V + E) lg V).`, sc({ bad: wrong }));
  },
  measure: {
    sizes: BIG,
    families: [
      { label: "E ≈ 3V", make: (n, r) => bigRandomGraph(n, 3 * n, r, { directed: true, maxW: 100 }) },
      { label: "E ≈ 10V", make: (n, r) => bigRandomGraph(n, 10 * n, r, { directed: true, maxW: 100 }) },
    ],
    x: (g) => g.nodes.length + g.edges.length,
    xLabel: "V + E",
    counter: "pq",
    curves: ["n", "nlgn"],
  },
});

// ───────────── all-pairs ─────────────

function fwRun(g: Graph, rec: Rec, closure: boolean) {
  const ids = g.nodes.map((n) => n.id);
  const n = ids.length;
  const idx = new Map(ids.map((id, i) => [id, i]));
  let D: number[][] | null = null;
  let K: number | null = null;
  const show = (v: number) => (closure ? String(v) : fmtInf(v));
  const sc = (i?: number, j?: number, changed = false) => (): Scene => {
    const tones: TableScene["tones"] = [];
    if (K !== null && D) for (let t = 0; t < n; t++) tones.push({ r: K, c: t, tone: "c0" }, { r: t, c: K, tone: "c0" });
    if (i !== undefined && j !== undefined && K !== null) tones.push({ r: i, c: K, tone: "compare" }, { r: K, c: j, tone: "compare" }, { r: i, c: j, tone: changed ? "good" : "active" });
    return {
      kind: "multi",
      row: true,
      parts: [
        graphScene(g, true, {
          edgeLabel: closure ? () => undefined : undefined,
          tone: (id) => (K !== null && idx.get(id) === K ? "pivot" : i !== undefined && (idx.get(id) === i || idx.get(id) === j) ? "active" : undefined),
        }),
        { kind: "table", label: K === null ? (closure ? "T⁽⁰⁾" : "D⁽⁰⁾ = W") : `${closure ? "T" : "D"}⁽${K + 1}⁾ — may use intermediate vertices ${ids.slice(0, K + 1).join(", ")}`, rowHeaders: ids, colHeaders: ids, cells: D ? D.map((r) => r.map(show)) : ids.map(() => ids.map(() => "")), tones },
      ],
    };
  };
  const name = closure ? "TRANSITIVE-CLOSURE(G, n)" : "FLOYD-WARSHALL(W, n)";
  rec.step(null, `Call ${name}.`, sc());
  rec.enter(name, { n, k: null, i: null, j: null });
  rec.step(1, closure ? "T⁽⁰⁾: t_ij = 1 if there is an edge (i, j) or i = j." : "D⁽⁰⁾ = W: direct edges only (∞ where there is none).", sc());
  D = ids.map((_, i) => ids.map((_, j) => (i === j ? (closure ? 1 : 0) : closure ? 0 : Infinity)));
  for (const e of g.edges) D[idx.get(e.u)!][idx.get(e.v)!] = closure ? 1 : Math.min(D[idx.get(e.u)!][idx.get(e.v)!], e.w);
  for (let k = 0; ; k++) {
    rec.step(2, k < n ? `for loop: k = ${ids[k]}. Allow paths through ${ids[k]}; row and column ${ids[k]} don't change in this round.` : `for loop: k would become ${k + 1} > n = ${n}, so the loop ends.`, sc());
    if (k >= n) break;
    K = k;
    rec.set({ k: ids[k], i: null, j: null });
    for (let i = 0; ; i++) {
      rec.step(3, i < n ? `for loop: i = ${ids[i]}.` : `for loop: i would become ${i + 1} > n, so the loop ends.`, sc());
      if (i >= n) break;
      rec.set({ i: ids[i], j: null });
      for (let j = 0; ; j++) {
        rec.step(4, j < n ? `for loop: j = ${ids[j]}.` : `for loop: j would become ${j + 1} > n, so the loop ends.`, sc(j < n ? i : undefined, j < n ? j : undefined));
        if (j >= n) break;
        rec.count("ops");
        if (closure) {
          const nv = D[i][j] | (D[i][k] & D[k][j]);
          rec.set({ j: ids[j], t_ij: D[i][j], "t_ik ∧ t_kj": D[i][k] & D[k][j] });
          rec.step(5, `t[${ids[i]},${ids[j]}] = t[${ids[i]},${ids[j]}] ∨ (t[${ids[i]},${ids[k]}] ∧ t[${ids[k]},${ids[j]}]) = ${D[i][j]} ∨ (${D[i][k]} ∧ ${D[k][j]}) = ${nv}${nv !== D[i][j] ? `  ← new path via ${ids[k]}` : ""}.`, sc(i, j, nv !== D[i][j]));
          D[i][j] = nv;
        } else {
          const via = D[i][k] + D[k][j];
          const ch = via < D[i][j];
          rec.set({ j: ids[j], d_ij: D[i][j], "d_ik + d_kj": via });
          rec.step(5, `d[${ids[i]},${ids[j]}] = min(${fmtInf(D[i][j])}, d[${ids[i]},${ids[k]}] + d[${ids[k]},${ids[j]}] = ${fmtInf(via)}) = ${fmtInf(Math.min(D[i][j], via))}${ch ? `  ← shorter via ${ids[k]}` : ""}.`, sc(i, j, ch));
          if (ch) D[i][j] = via;
        }
      }
    }
  }
  K = null;
  rec.step(6, `return ${closure ? "T" : "D"}.`, sc());
  rec.leave();
  const negCycle = !closure && D.some((r, i) => r[i] < 0);
  rec.step(null, negCycle
    ? "A diagonal entry is negative: there is a negative-weight cycle, so the matrix does not hold shortest-path weights."
    : `Done: n³ = ${n ** 3} inner-loop steps → Θ(V³), independent of the number of edges. Memory Θ(V²).`, sc());
}

export const floydWarshall = defineViz<Graph>({
  id: "floyd-warshall",
  title: "FLOYD-WARSHALL",
  signature: "FLOYD-WARSHALL(W, n)",
  describe: (g) => descGraph(g, ", W = weight matrix, n = |V|"),
  code: [
    "D⁽⁰⁾ = W",
    "for k = 1 to n                           // allow k as an intermediate vertex",
    "    for i = 1 to n",
    "        for j = 1 to n",
    "            d_ij⁽ᵏ⁾ = min(d_ij⁽ᵏ⁻¹⁾, d_ik⁽ᵏ⁻¹⁾ + d_kj⁽ᵏ⁻¹⁾)",
    "return D⁽ⁿ⁾",
  ],
  counters: [{ key: "ops", label: "inner-loop steps" }],
  inputHelp: 'Directed weighted edges "u v w". Negative weights are fine as long as there is no negative cycle.',
  parse: (t) => { const g = parseGraph(t, W); if (g.nodes.length > 7) throw new Error("At most 7 vertices here."); return g; },
  format: fmtW,
  presets: [
    { label: "Example", make: () => parseGraph(G_FW, W) },
    { label: "Random", make: (n, r) => randomGraph(Math.min(n, 6), r, { directed: true, extra: 0.8 }) },
    { label: "Negative cycle", make: () => parseGraph(G_NEGCYCLE, W) },
  ],
  size: { min: 3, max: 6, default: 4, label: "|V|" },
  run: (g, rec) => fwRun(g, rec, false),
  measure: {
    sizes: [8, 16, 24, 32, 48, 64],
    families: [
      { label: "E ≈ 2V", make: (n, r) => bigRandomGraph(n, 2 * n, r, { directed: true }) },
      { label: "Dense", make: (n, r) => bigRandomGraph(n, (n * n) / 3, r, { directed: true }) },
    ],
    x: (g) => g.nodes.length,
    xLabel: "V",
    curves: ["n2", "n3"],
    note: "Sparse and dense graphs cost exactly the same: the triple loop never looks at the edges.",
  },
});

export const transitiveClosure = defineViz<Graph>({
  id: "transitive-closure",
  title: "TRANSITIVE-CLOSURE",
  signature: "TRANSITIVE-CLOSURE(G, n)",
  describe: (g) => descGraph(g, ", n = |V|"),
  code: [
    "t_ij⁽⁰⁾ = 1 if i == j or (i, j) ∈ E, else 0",
    "for k = 1 to n",
    "    for i = 1 to n",
    "        for j = 1 to n",
    "            t_ij⁽ᵏ⁾ = t_ij⁽ᵏ⁻¹⁾ ∨ (t_ik⁽ᵏ⁻¹⁾ ∧ t_kj⁽ᵏ⁻¹⁾)",
    "return T⁽ⁿ⁾",
  ],
  counters: [{ key: "ops", label: "inner-loop steps" }],
  inputHelp: 'Directed edges "u v", one per line.',
  parse: (t) => { const g = parseGraph(t, { weighted: false }); if (g.nodes.length > 7) throw new Error("At most 7 vertices here."); return g; },
  format: (g) => formatGraph(g, false),
  presets: [
    { label: "Example", make: () => parseGraph(G_FW, { weighted: false }) },
    { label: "Random", make: (n, r) => randomGraph(Math.min(n, 6), r, { directed: true, extra: 0.4 }) },
  ],
  size: { min: 3, max: 6, default: 4, label: "|V|" },
  run: (g, rec) => fwRun(g, rec, true),
  measure: {
    sizes: [8, 16, 24, 32, 48, 64],
    families: [{ label: "E ≈ 2V", make: (n, r) => bigRandomGraph(n, 2 * n, r, { directed: true }) }],
    x: (g) => g.nodes.length,
    xLabel: "V",
    curves: ["n2", "n3"],
  },
});

// ───────────── maximum flow ─────────────

interface FlowOpts { bfs: boolean; o: number; name: string; bipartite?: boolean }

/** FORD-FULKERSON / EDMONDS-KARP stepped line by line. Line k of FLOW_CODE is displayed as o + k. */
function flowRun(g: Graph, rec: Rec, o: FlowOpts) {
  const s = g.source!, t = g.target!;
  const cap = new Map<string, number>(), f = new Map<string, number>();
  const k = (u: string, v: string) => `${u}>${v}`;
  for (const e of g.edges) {
    if (cap.has(k(e.v, e.u))) throw new Error(`Antiparallel edges ${e.u}→${e.v} and ${e.v}→${e.u}: add an extra vertex on one of them (as CLRS does).`);
    if (e.w < 0) throw new Error("Capacities must be non-negative.");
    cap.set(k(e.u, e.v), e.w);
  }
  let started = false;
  const ids = g.nodes.map((n) => n.id).sort();
  const fl = (u: string, v: string) => f.get(k(u, v)) ?? 0;
  const cf = (u: string, v: string) => (cap.has(k(u, v)) ? cap.get(k(u, v))! - fl(u, v) : cap.has(k(v, u)) ? fl(v, u) : 0);
  const resEdges = () => {
    const out: { u: string; v: string; w: number }[] = [];
    for (const e of g.edges) {
      if (cf(e.u, e.v) > 0) out.push({ u: e.u, v: e.v, w: cf(e.u, e.v) });
      if (cf(e.v, e.u) > 0) out.push({ u: e.v, v: e.u, w: cf(e.v, e.u) });
    }
    return out;
  };
  const value = () => g.edges.filter((e) => e.u === s).reduce((a, e) => a + fl(e.u, e.v), 0) - g.edges.filter((e) => e.v === s).reduce((a, e) => a + fl(e.u, e.v), 0);
  const onPath = (path: string[] | null, u: string, v: string) => !!path && path.some((x, i) => i + 1 < path.length && ((x === u && path[i + 1] === v) || (x === v && path[i + 1] === u)));
  const sc = (path: string[] | null, cur: [string, string] | null = null, cut?: Set<string>) => (): Scene => ({
    kind: "multi",
    row: true,
    parts: [
      graphScene(g, true, {
        label: `Flow network — |f| = ${value()}`,
        edgeLabel: (e) => (started ? `${fl(e.u, e.v)}/${e.w}` : `${e.w}`),
        edgeTone: (u, v) => (cut ? (cut.has(u) && !cut.has(v) ? "bad" : undefined) : cur && ((cur[0] === u && cur[1] === v) || (cur[0] === v && cur[1] === u)) ? "swap" : onPath(path, u, v) ? "active" : o.bipartite && fl(u, v) > 0 && u !== s && v !== t ? "good" : fl(u, v) > 0 ? "c0" : undefined),
        tone: (id) => (cut ? (cut.has(id) ? "c0" : "c1") : id === s || id === t ? "pivot" : undefined),
      }),
      {
        kind: "graph",
        label: "Residual network G_f",
        directed: true,
        nodes: g.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, label: n.id, tone: (cut ? (cut.has(n.id) ? "c0" : "c1") : undefined) as Tone | undefined })),
        edges: (started ? resEdges() : g.edges).map((e) => ({ from: e.u, to: e.v, label: String(e.w), tone: (path && path.some((x, i) => x === e.u && path[i + 1] === e.v) ? "active" : undefined) as Tone | undefined })),
      },
    ],
  });
  const findPath = (): string[] | null => {
    const prev = new Map<string, string>();
    const seen = new Set([s]);
    if (o.bfs) {
      const Q = [s];
      while (Q.length) {
        const u = Q.shift()!;
        for (const v of ids) { rec.count("scan"); if (!seen.has(v) && cf(u, v) > 0) { seen.add(v); prev.set(v, u); Q.push(v); } }
      }
    } else {
      const dfs = (u: string): boolean => {
        if (u === t) return true;
        for (const v of ids) { rec.count("scan"); if (!seen.has(v) && cf(u, v) > 0) { seen.add(v); prev.set(v, u); if (dfs(v)) return true; } }
        return false;
      };
      dfs(s);
    }
    if (!seen.has(t)) return null;
    const p = [t];
    while (p[0] !== s) p.unshift(prev.get(p[0])!);
    return p;
  };
  rec.enter(o.name, { "|f|": 0, p: null, "c_f(p)": null });
  rec.step(o.o + 1, "Set the flow on every edge to 0.", sc(null));
  started = true;
  for (;;) {
    const path = findPath();
    rec.step(o.o + 2, path ? `Search G_f with ${o.bfs ? "BFS (fewest edges)" : "DFS"}: found p = ${path.join(" → ")}.` : `Search G_f with ${o.bfs ? "BFS" : "DFS"}: there is no path from ${s} to ${t}. The loop ends.`, sc(path));
    if (!path) break;
    rec.count("aug");
    rec.set({ iteration: rec.counters.aug, p: path, "c_f(p)": null });
    const bottleneck = Math.min(...path.slice(1).map((v, i) => cf(path[i], v)));
    rec.step(o.o + 3, `c_f(p) = the smallest residual capacity on p = ${bottleneck}.`, sc(path));
    rec.set({ "c_f(p)": bottleneck });
    for (let i = 0; ; i++) {
      rec.step(o.o + 4, i + 1 < path.length ? `Next edge on p: (${path[i]}, ${path[i + 1]}).` : "Every edge on p updated; the loop ends.", sc(path, i + 1 < path.length ? [path[i], path[i + 1]] : null));
      if (i + 1 >= path.length) break;
      const u = path[i], v = path[i + 1];
      rec.set({ u, v });
      if (cap.has(k(u, v))) {
        rec.step(o.o + 5, `Test (${u}, ${v}) ∈ E: true. (${u}, ${v}).f = ${fl(u, v)} + ${bottleneck} = ${fl(u, v) + bottleneck}.`, sc(path, [u, v]));
        f.set(k(u, v), fl(u, v) + bottleneck);
      } else {
        rec.step(o.o + 5, `Test (${u}, ${v}) ∈ E: false — this residual edge runs backwards along (${v}, ${u}).`, sc(path, [u, v]));
        rec.step(o.o + 6, `Cancel flow: (${v}, ${u}).f = ${fl(v, u)} − ${bottleneck} = ${fl(v, u) - bottleneck}.`, sc(path, [u, v]));
        f.set(k(v, u), fl(v, u) - bottleneck);
      }
      rec.set({ "|f|": value() });
    }
    rec.set({ u: null, v: null });
  }
  const S = new Set([s]);
  const Q = [s];
  while (Q.length) { const u = Q.shift()!; for (const v of ids) if (!S.has(v) && cf(u, v) > 0) { S.add(v); Q.push(v); } }
  const cutCap = g.edges.filter((e) => S.has(e.u) && !S.has(e.v)).reduce((a, e) => a + e.w, 0);
  rec.set({ p: null, "c_f(p)": null, "|f|": value() });
  rec.step(o.o + 7, `return f: |f| = ${value()} is maximum.`, sc(null));
  rec.leave();
  return { value: value(), S, cutCap, sc };
}

const FLOW_CODE = [
  "for each edge (u, v) ∈ G.E:  (u, v).f = 0",
  "while there is a path p from s to t in the residual network G_f",
  "    c_f(p) = min{ c_f(u, v) : (u, v) is in p }",
  "    for each edge (u, v) in p",
  "        if (u, v) ∈ G.E:  (u, v).f = (u, v).f + c_f(p)",
  "        else  (v, u).f = (v, u).f − c_f(p)",
  "return f",
];

const flowPresets = [
  { label: "Example", make: () => parseGraph(G_FLOW, { weighted: true, needSource: true, needTarget: true }) },
  { label: "Random", make: (n: number, r: () => number) => { const g = randomGraph(n, r, { directed: true, dag: true, extra: 0.9, minW: 1, maxW: 12 }); return { ...g, source: g.nodes[0].id, target: g.nodes[g.nodes.length - 1].id }; } },
];

function flowViz(id: string, title: string, bfs: boolean) {
  const name = bfs ? "EDMONDS-KARP" : "FORD-FULKERSON";
  return defineViz<Graph>({
    id,
    title,
    signature: `${name}(G, s, t)`,
    describe: (g) => descGraph(g, ", edge labels are capacities"),
    code: bfs ? FLOW_CODE.map((l, i) => (i === 1 ? "while BFS finds a shortest path p from s to t in G_f" : l)) : FLOW_CODE,
    counters: [{ key: "aug", label: "augmentations" }, { key: "scan", label: "residual edges examined" }],
    inputHelp: 'Directed edges "u v capacity". Lines "source s" and "target t". No antiparallel edges.',
    parse: (t) => parseGraph(t, { weighted: true, needSource: true, needTarget: true }),
    format: fmtW,
    presets: flowPresets,
    size: { min: 4, max: 9, default: 6, label: "|V|" },
    run(g, rec) {
      rec.step(null, `Call ${name}(G, ${g.source}, ${g.target}).`, () => graphScene(g, true));
      const res = flowRun(g, rec, { bfs, o: 0, name: `${name}(G, ${g.source}, ${g.target})` });
      rec.step(null, `Maximum flow ${res.value}. The vertices reachable from ${g.source} in G_f (blue) give a minimum cut of capacity ${res.cutCap} = |f| (max-flow min-cut). ${rec.counters.aug ?? 0} augmentations.`, res.sc(null, null, res.S));
    },
  });
}

export const fordFulkerson = flowViz("ford-fulkerson", "FORD-FULKERSON (DFS)", false);
export const edmondsKarp = flowViz("edmonds-karp", "EDMONDS-KARP", true);

interface BipIn { edges: [string, string][] }

export const bipartiteMatching = defineViz<BipIn>({
  id: "bipartite-matching",
  title: "Maximum bipartite matching",
  describe: (x) => `bipartite G with edges ${x.edges.map((e) => `(${e[0]}, ${e[1]})`).join(" ")}`,
  code: [
    "MAXIMUM-BIPARTITE-MATCHING(G)",
    "    build G′: add s and t, edges (s, l) for l ∈ L and (r, t) for r ∈ R; every capacity 1",
    "    f = FORD-FULKERSON(G′, s, t)",
    "    return the edges (l, r) with f(l, r) = 1",
    "FORD-FULKERSON(G, s, t)",
    ...FLOW_CODE.map((l) => "    " + l),
  ],
  counters: [{ key: "aug", label: "augmentations" }, { key: "scan", label: "residual edges examined" }],
  inputHelp: 'One edge per line: "left right", e.g. "a x". Left and right names must differ.',
  parse(t) {
    const edges = t.split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean).map((l) => {
      const p = l.split(/\s+/);
      if (p.length < 2) throw new Error(`Edge lines look like "a x", got "${l}".`);
      return [p[0], p[1]] as [string, string];
    });
    const L = new Set(edges.map((e) => e[0])), R = new Set(edges.map((e) => e[1]));
    if ([...L].some((x) => R.has(x))) throw new Error("A vertex can't be on both sides.");
    if (L.size + R.size > 12) throw new Error("At most 12 vertices.");
    if (!edges.length) throw new Error("Add at least one edge.");
    if (L.has("s") || L.has("t") || R.has("s") || R.has("t")) throw new Error("Don't name vertices s or t.");
    return { edges };
  },
  format: (x) => x.edges.map((e) => e.join(" ")).join("\n"),
  presets: [
    { label: "Example", make: () => ({ edges: [["a", "w"], ["a", "x"], ["b", "w"], ["c", "x"], ["c", "y"], ["d", "y"], ["d", "z"]] }) },
    { label: "Random", make: (n, r) => { const L = "abcdef".slice(0, Math.min(5, Math.ceil(n / 2))).split(""), R = "uvwxyz".slice(0, Math.min(5, Math.ceil(n / 2))).split(""); const edges: [string, string][] = []; for (const l of L) for (const x of R) if (r() < 0.35) edges.push([l, x]); if (!edges.length) edges.push([L[0], R[0]]); return { edges }; } },
  ],
  size: { min: 4, max: 10, default: 8, label: "|V|" },
  run(x, rec) {
    const L = [...new Set(x.edges.map((e) => e[0]))], R = [...new Set(x.edges.map((e) => e[1]))];
    const nodes = [
      { id: "s", x: 0.02, y: 0.5 },
      ...L.map((id, i) => ({ id, x: 0.33, y: L.length === 1 ? 0.5 : i / (L.length - 1) })),
      ...R.map((id, i) => ({ id, x: 0.67, y: R.length === 1 ? 0.5 : i / (R.length - 1) })),
      { id: "t", x: 0.98, y: 0.5 },
    ];
    const bip: Graph = { nodes: nodes.filter((n) => n.id !== "s" && n.id !== "t"), edges: x.edges.map(([u, v]) => ({ u, v, w: 1 })) };
    const g: Graph = {
      nodes, source: "s", target: "t",
      edges: [...L.map((l) => ({ u: "s", v: l, w: 1 })), ...x.edges.map(([u, v]) => ({ u, v, w: 1 })), ...R.map((r) => ({ u: r, v: "t", w: 1 }))],
    };
    rec.step(null, "Call MAXIMUM-BIPARTITE-MATCHING(G).", () => graphScene(bip, false, { edgeLabel: () => undefined }));
    rec.enter("MAXIMUM-BIPARTITE-MATCHING(G)", { "|L|": L.length, "|R|": R.length });
    rec.step(2, `Build the flow network G′: add s → each of ${L.join(", ")}, each of ${R.join(", ")} → t, all capacities 1.`, () => graphScene(bip, false, { edgeLabel: () => undefined }));
    rec.step(3, "Call FORD-FULKERSON(G′, s, t).", () => graphScene(g, true));
    const res = flowRun(g, rec, { bfs: false, o: 5, name: "FORD-FULKERSON(G′, s, t)", bipartite: true });
    rec.step(3, `FORD-FULKERSON returned a flow of value ${res.value}.`, res.sc(null));
    rec.step(4, `Return the ${res.value} edges (l, r) that carry flow (green): a maximum matching.`, res.sc(null));
    rec.leave();
    rec.step(null, `Maximum matching of size ${res.value}. By the integrality theorem the max flow is integral, so each vertex is used at most once. O(VE).`, res.sc(null));
  },
});
