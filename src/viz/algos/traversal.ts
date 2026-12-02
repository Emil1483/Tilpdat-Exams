import {
  descGraph, adjacency, bigRandomGraph, defineViz, formatGraph, graphScene, parseGraph, randomGraph,
  type ArrayScene, type Graph, type Rec, type Scene, type Tone,
} from "../core";

// Debugger semantics: rec.step(line, …) is recorded before that line executes.

const arr = (values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene => ({ kind: "array", values: [...values], ...o });
const yes = (b: boolean) => (b ? "true" : "false");

// ───────────── example graphs ─────────────

export const G_UNDIR = `source s
target e
node s 0.05 0.35
node a 0.35 0.08
node b 0.35 0.55
node c 0.65 0.3
node d 0.65 0.85
node e 0.95 0.55
node f 0.05 0.9
s a
s b
s f
a c
b c
b d
c e
d e
f d`;

export const G_DIR = `node u 0.1 0.15
node v 0.5 0.15
node w 0.9 0.15
node x 0.1 0.85
node y 0.5 0.85
node z 0.9 0.85
u v
u x
x v
v y
y x
w y
w z`;

export const G_DAG = `node a 0.05 0.2
node b 0.05 0.8
node c 0.35 0.15
node d 0.35 0.6
node e 0.65 0.3
node f 0.65 0.85
node g 0.95 0.5
a c
a d
b d
c e
d e
d f
e g
f g`;

export const G_SCC = `node a 0.05 0.15
node b 0.35 0.15
node c 0.65 0.15
node d 0.95 0.15
node e 0.05 0.85
node f 0.35 0.85
node g 0.65 0.85
node h 0.95 0.85
a b
b c
b e
b f
c d
c g
d c
d h
e a
e f
f g
g f
g h`;

const UNW = { weighted: false };
const GRAPH_SIZE = { min: 3, max: 12, default: 7, label: "|V|" };
const BIG_SIZES = [16, 32, 64, 128, 256, 512];

// ───────────── graph representations ─────────────

interface ReprIn { g: Graph; directed: boolean; q: [string, string] | null }

export const graphRepr = defineViz<ReprIn>({
  id: "graph-repr",
  title: "Adjacency lists vs. adjacency matrix",
  signature: "IS-EDGE(G, u, v)",
  describe: (x) => descGraph(x.g, `, ${x.directed ? "directed" : "undirected"}${x.q ? `, u = ${x.q[0]}, v = ${x.q[1]}` : ""}`),
  code: [
    "matrix:  return A[u][v] == 1                    // one lookup",
    "lists:   for each x in G.Adj[u]",
    "             if x == v  return TRUE",
    "         return FALSE",
  ],
  counters: [{ key: "ops", label: "lookups" }],
  inputHelp: 'Edges "a b" one per line. Add a line "directed" for a directed graph and "query a c" to look up an edge.',
  parse(t) {
    const lines = t.split("\n");
    let directed = false;
    let q: [string, string] | null = null;
    const rest = lines.filter((l) => {
      const p = l.trim().split(/\s+/);
      if (p[0]?.toLowerCase() === "directed") { directed = true; return false; }
      if (p[0]?.toLowerCase() === "query") { q = [p[1], p[2]]; return false; }
      return true;
    });
    const g = parseGraph(rest.join("\n"), UNW);
    if (q && !(g.nodes.some((n) => n.id === q![0]) && g.nodes.some((n) => n.id === q![1]))) throw new Error("The query vertices must exist.");
    return { g, directed, q };
  },
  format: (x) => `${x.directed ? "directed\n" : ""}${x.q ? `query ${x.q[0]} ${x.q[1]}\n` : ""}${formatGraph(x.g, false)}`,
  presets: [
    { label: "Example", make: () => ({ g: parseGraph(G_UNDIR, UNW), directed: false, q: ["b", "e"] }) },
    { label: "Random undirected", make: (n, r) => { const g = randomGraph(n, r, { extra: 0.6 }); return { g, directed: false, q: [g.nodes[0].id, g.nodes[n - 1].id] }; } },
    { label: "Random directed", make: (n, r) => { const g = randomGraph(n, r, { directed: true, extra: 0.6 }); return { g, directed: true, q: [g.nodes[0].id, g.nodes[n - 1].id] }; } },
  ],
  size: GRAPH_SIZE,
  run(x, rec) {
    const { g, directed } = x;
    const adj = adjacency(g, directed);
    const ids = g.nodes.map((n) => n.id);
    const idx = new Map(ids.map((id, i) => [id, i]));
    const M = ids.map((u) => ids.map((v) => (adj.get(u)!.some((e) => e.v === v) ? 1 : 0)));
    const sc = (o: { cell?: [number, number]; listRow?: number; listCol?: number; hit?: boolean } = {}) => (): Scene => ({
      kind: "multi",
      row: true,
      parts: [
        graphScene(g, directed, { edgeLabel: () => undefined, tone: (id) => (x.q && (id === x.q[0] || id === x.q[1]) ? "active" : undefined) }),
        {
          kind: "multi",
          parts: [
            {
              kind: "table",
              label: `Adjacency lists — Θ(V + E) memory (${ids.length} + ${[...adj.values()].reduce((s, l) => s + l.length, 0)} entries)`,
              rowHeaders: ids,
              cells: ids.map((u) => (adj.get(u)!.length ? adj.get(u)!.map((e) => e.v) : ["/"])),
              tones: o.listRow !== undefined && o.listCol !== undefined ? [{ r: o.listRow, c: o.listCol, tone: o.hit ? "good" : "compare" }] : [],
            },
            {
              kind: "table",
              label: `Adjacency matrix — Θ(V²) memory (${ids.length}² = ${ids.length ** 2} entries)`,
              rowHeaders: ids,
              colHeaders: ids,
              cells: M,
              tones: o.cell ? [{ r: o.cell[0], c: o.cell[1], tone: M[o.cell[0]][o.cell[1]] ? "good" : "bad" }] : [],
            },
          ],
        },
      ],
    });
    rec.step(null, `|V| = ${ids.length}, |E| = ${g.edges.length}. ${directed ? "Directed" : "Undirected: every edge appears in two lists and the matrix is symmetric"}.`, sc());
    if (!x.q) return;
    const [u, v] = x.q;
    rec.enter(`IS-EDGE(G, ${u}, ${v})`, { u, v, x: null });
    rec.step(1, `Matrix: return A[${u}][${v}] == 1, which is ${yes(!!M[idx.get(u)!][idx.get(v)!])}. One lookup, Θ(1).`, sc({ cell: [idx.get(u)!, idx.get(v)!] }));
    rec.count("ops");
    const list = adj.get(u)!;
    for (let k = 0; ; k++) {
      rec.step(2, k < list.length ? `Lists: x = entry ${k + 1} of Adj[${u}] = ${list[k].v}.` : `Lists: no entries left in Adj[${u}]; the loop ends.`, sc(k < list.length ? { listRow: idx.get(u)!, listCol: k } : {}));
      if (k >= list.length) break;
      rec.set({ x: list[k].v });
      const hit = list[k].v === v;
      rec.step(3, `Test x == v: ${list[k].v} == ${v} is ${yes(hit)}.${hit ? " Return TRUE." : ""}`, sc({ listRow: idx.get(u)!, listCol: k, hit }));
      rec.count("ops");
      if (hit) { rec.leave(); return; }
    }
    rec.step(4, `Return FALSE: (${u}, ${v}) is not an edge. The lists cost Θ(out-degree(${u})).`, sc());
    rec.leave();
  },
});

// ───────────── BFS (+ PRINT-PATH) ─────────────

export const bfs = defineViz<Graph>({
  id: "bfs",
  title: "BFS",
  signature: "BFS(G, s)",
  describe: (g) => descGraph(g),
  code: [
    "for each vertex u ∈ G.V − {s}:  u.color = WHITE;  u.d = ∞;  u.π = NIL",
    "s.color = GRAY;  s.d = 0;  s.π = NIL;  Q = ⟨s⟩",
    "while Q ≠ ∅",
    "    u = DEQUEUE(Q)",
    "    for each vertex v in G.Adj[u]",
    "        if v.color == WHITE",
    "            v.color = GRAY;  v.d = u.d + 1;  v.π = u",
    "            ENQUEUE(Q, v)",
    "    u.color = BLACK",
    "PRINT-PATH(G, s, v)",
    "    if v == s  print s;   elseif v.π == NIL  print \"no path\"",
    "    else  PRINT-PATH(G, s, v.π);  print v",
  ],
  counters: [{ key: "ops", label: "vertex + edge steps" }, { key: "edge", label: "adjacency entries scanned" }],
  inputHelp: 'Undirected edges "a b". Lines "source s" and optionally "target t" (then PRINT-PATH runs at the end).',
  parse: (t) => parseGraph(t, { weighted: false, needSource: true }),
  format: (g) => formatGraph(g, false),
  presets: [
    { label: "Example", make: () => parseGraph(G_UNDIR, UNW) },
    { label: "Random", make: (n, r) => ({ ...randomGraph(n, r, { extra: 0.6 }), source: "a", target: "abcdefghijklmnop"[n - 1] }) },
    { label: "Random dense", make: (n, r) => ({ ...randomGraph(n, r, { extra: 1.6 }), source: "a", target: "abcdefghijklmnop"[n - 1] }) },
  ],
  size: GRAPH_SIZE,
  run(g, rec) {
    const adj = adjacency(g, false);
    const s = g.source ?? g.nodes[0].id;
    const color = new Map<string, "w" | "g" | "b">(), d = new Map<string, number>(), pi = new Map<string, string | null>();
    let inited = false;
    const Q: string[] = [];
    const printed: string[] = [];
    const sc = (o: { u?: string; e?: [string, string]; path?: string[] } = {}) => (): Scene => ({
      kind: "multi",
      parts: [
        graphScene(g, false, {
          edgeLabel: () => undefined,
          tone: (id) => (id === o.u ? "active" : o.path?.includes(id) ? "good" : !inited ? undefined : color.get(id) === "g" ? "gray" : color.get(id) === "b" ? "black" : undefined),
          sub: (id) => (inited ? `d=${d.get(id) === Infinity ? "∞" : d.get(id)}` : undefined),
          edgeTone: (a, b) => (o.e && ((o.e[0] === a && o.e[1] === b) || (o.e[0] === b && o.e[1] === a)) ? "active" : pi.get(b) === a || pi.get(a) === b ? "good" : undefined),
        }),
        arr(Q, { label: "Q (front → back)", hideIndex: true }),
        ...(printed.length ? [arr(printed, { label: "printed", hideIndex: true })] : []),
      ],
    });
    rec.step(null, `Call BFS(G, ${s}).`, sc());
    rec.enter(`BFS(G, ${s})`, { s, u: null, v: null });
    rec.step(1, `Every vertex except ${s}: WHITE, d = ∞, π = NIL.`, sc());
    for (const n of g.nodes) { color.set(n.id, "w"); d.set(n.id, Infinity); pi.set(n.id, null); }
    inited = true;
    rec.step(2, `Discover the source: ${s}.color = GRAY, ${s}.d = 0, Q = ⟨${s}⟩.`, sc({ u: s }));
    color.set(s, "g"); d.set(s, 0); Q.push(s);
    for (;;) {
      rec.step(3, `Test Q ≠ ∅: Q = ⟨${Q.join(", ")}⟩, ${yes(Q.length > 0)}.`, sc());
      if (!Q.length) break;
      rec.step(4, `u = DEQUEUE(Q) = ${Q[0]} (d = ${d.get(Q[0])}).`, sc({ u: Q[0] }));
      const u = Q.shift()!;
      rec.count("ops");
      rec.set({ u, "u.d": d.get(u), v: null });
      const nb = adj.get(u)!;
      for (let k = 0; ; k++) {
        rec.step(5, k < nb.length ? `for loop: v = ${nb[k].v}.` : `No more neighbours of ${u}; the loop ends.`, sc({ u, e: k < nb.length ? [u, nb[k].v] : undefined }));
        if (k >= nb.length) break;
        const v = nb[k].v;
        rec.set({ v, "v.color": color.get(v) === "w" ? "WHITE" : color.get(v) === "g" ? "GRAY" : "BLACK" });
        rec.count("ops"); rec.count("edge");
        const white = color.get(v) === "w";
        rec.step(6, `Test v.color == WHITE: ${v} is ${color.get(v) === "w" ? "WHITE" : color.get(v) === "g" ? "GRAY" : "BLACK"}, ${yes(white)}.${white ? "" : " Already discovered; skip it."}`, sc({ u, e: [u, v] }));
        if (!white) continue;
        rec.step(7, `Discover ${v}: GRAY, d = ${d.get(u)! + 1}, π = ${u}.`, sc({ u, e: [u, v] }));
        color.set(v, "g"); d.set(v, d.get(u)! + 1); pi.set(v, u);
        rec.set({ "v.color": "GRAY" });
        rec.step(8, `ENQUEUE(Q, ${v}).`, sc({ u, e: [u, v] }));
        Q.push(v);
      }
      rec.set({ v: null, "v.color": null });
      rec.step(9, `${u}.color = BLACK: it is finished.`, sc({ u }));
      color.set(u, "b");
    }
    rec.leave();
    rec.step(null, `BFS done: ${rec.counters.edge ?? 0} adjacency entries scanned (each list once) and each vertex dequeued at most once: O(V + E). The green edges form the breadth-first tree; d is the fewest-edges distance from ${s}.`, sc());
    if (!g.target) return;
    const t = g.target;
    const path: string[] = [];
    const pp = (v: string) => {
      rec.enter(`PRINT-PATH(G, ${s}, ${v})`, { s, v, "v.π": pi.get(v) ?? null });
      if (v === s) {
        rec.step(11, `Test v == s: ${v} == ${s} is true. print ${s}.`, sc({ path: [...path, s] }));
        printed.push(s); path.push(s);
      } else if (!pi.get(v)) {
        rec.step(11, `Test v == s: false. Test v.π == NIL: true. print "no path".`, sc());
        printed.push("no path");
      } else {
        rec.step(11, `Test v == s: ${v} == ${s} is false. Test v.π == NIL: false.`, sc({ path }));
        rec.step(12, `Call PRINT-PATH(G, ${s}, ${pi.get(v)}) for the path to v.π first.`, sc({ path }));
        pp(pi.get(v)!);
        rec.step(12, `Returned; now print ${v}.`, sc({ path: [...path, v] }));
        printed.push(v); path.push(v);
      }
      rec.leave();
    };
    rec.step(null, `Call PRINT-PATH(G, ${s}, ${t}).`, sc());
    pp(t);
    rec.step(null, path.length ? `Shortest path ${path.join(" → ")} (${path.length - 1} edges). PRINT-PATH makes one call per vertex on the path: O(V).` : `${t} is not reachable from ${s}.`, sc({ path }));
  },
  measure: {
    sizes: BIG_SIZES,
    families: [
      { label: "E ≈ 2V", make: (n, r) => bigRandomGraph(n, 2 * n, r) },
      { label: "E ≈ 8V", make: (n, r) => bigRandomGraph(n, 8 * n, r) },
    ],
    x: (g) => g.nodes.length + g.edges.length,
    xLabel: "V + E",
    curves: ["n", "nlgn"],
  },
});

// ───────────── DFS (shared engine) ─────────────

interface DfsLines { init: number[]; outer: number; outerIf: number; visit: number; loop: number; edge: number; finish: number; after?: number }

interface DfsOpts {
  name: string; // name of the outer call, e.g. "DFS(G)"
  lines: DfsLines;
  order?: string[]; // main-loop order
  comp?: Map<string, number>;
  onFinish?: (u: string) => void;
  extra?: () => Scene[];
  label?: string;
  classify?: boolean;
  keepFrame?: boolean; // leave the outer call open for the caller
}

/** DFS with DFS-VISIT as real recursive calls, stepped line by line. */
function dfsRun(g: Graph, rec: Rec, o: DfsOpts) {
  const adj = adjacency(g, true);
  const color = new Map<string, "w" | "g" | "b">(), dt = new Map<string, number>(), ft = new Map<string, number>();
  const kind = new Map<string, Tone>();
  let time = 0;
  let inited = false;
  let compNo = -1;
  const setTime = () => { for (const c of rec.calls) if ("time" in c.vars) c.vars.time = time; };
  const sc = (cur?: string, e?: [string, string]) => (): Scene => ({
    kind: "multi",
    parts: [
      graphScene(g, true, {
        label: o.label,
        edgeLabel: () => undefined,
        tone: (id) => (id === cur ? "active" : o.comp?.has(id) ? (`c${o.comp.get(id)! % 6}` as Tone) : !inited ? undefined : color.get(id) === "g" ? "gray" : color.get(id) === "b" ? "black" : undefined),
        sub: (id) => (dt.has(id) ? `${dt.get(id)}/${ft.get(id) ?? ""}` : undefined),
        edgeTone: (a, b) => (e && e[0] === a && e[1] === b ? "active" : kind.get(`${a}>${b}`)),
        dashed: (a, b) => kind.get(`${a}>${b}`) === "c3",
      }),
      ...(o.extra?.() ?? []),
    ],
  });
  const colorName = (v: string) => (color.get(v) === "w" ? "WHITE" : color.get(v) === "g" ? "GRAY" : "BLACK");
  const visit = (u: string) => {
    rec.enter(`DFS-VISIT(G, ${u})`, { u, time, v: null });
    rec.step(o.lines.visit, `time = ${time + 1};  ${u}.d = ${time + 1};  ${u}.color = GRAY.`, sc(u));
    time++; dt.set(u, time); color.set(u, "g");
    setTime();
    rec.count("ops");
    if (o.comp) o.comp.set(u, compNo);
    const nb = adj.get(u)!;
    for (let k = 0; ; k++) {
      rec.step(o.lines.loop, k < nb.length ? `for loop: v = ${nb[k].v}.` : `No more neighbours of ${u}; the loop ends.`, sc(u, k < nb.length ? [u, nb[k].v] : undefined));
      if (k >= nb.length) break;
      const v = nb[k].v;
      rec.set({ v, "v.color": colorName(v) });
      rec.count("ops"); rec.count("edge");
      const c = color.get(v)!;
      const key = `${u}>${v}`;
      if (c === "w") {
        rec.step(o.lines.edge, `Test v.color == WHITE: ${v} is WHITE, true.${o.classify ? " (u, v) is a tree edge." : ""} Set ${v}.π = ${u} and call DFS-VISIT(G, ${v}).`, sc(u, [u, v]));
        kind.set(key, "good");
        visit(v);
        rec.set({ time, "v.color": colorName(v) });
        rec.step(o.lines.edge, `DFS-VISIT(G, ${v}) returned.`, sc(u));
      } else {
        const t: Tone = c === "g" ? "bad" : dt.get(u)! < dt.get(v)! ? "c4" : "c3";
        const name = t === "bad" ? "a back edge (to an ancestor on the call stack — a cycle!)" : t === "c4" ? "a forward edge (to a descendant)" : "a cross edge";
        rec.step(o.lines.edge, `Test v.color == WHITE: ${v} is ${colorName(v)}, false.${o.classify ? ` (u, v) is ${name}.` : ""}`, sc(u, [u, v]));
        if (o.classify) kind.set(key, t);
      }
    }
    rec.set({ v: null, "v.color": null });
    rec.step(o.lines.finish, `time = ${time + 1};  ${u}.f = ${time + 1};  ${u}.color = BLACK.`, sc(u));
    time++; ft.set(u, time); color.set(u, "b");
    setTime();
    rec.set({ "u.f": time });
    if (o.lines.after) {
      rec.step(o.lines.after, `Insert ${u} at the front of the list.`, sc(u));
      o.onFinish?.(u);
    } else o.onFinish?.(u);
    rec.leave();
  };
  rec.enter(o.name, { time: null, u: null });
  const initMsgs = o.lines.init.length > 1 ? ["Every vertex: color = WHITE, π = NIL.", "time = 0."] : ["time = 0; every vertex WHITE."];
  o.lines.init.forEach((ln, k) => {
    rec.step(ln, initMsgs[k] + (k === o.lines.init.length - 1 && o.classify ? " Edge colours: green = tree, red = back, purple = forward, yellow dashed = cross." : ""), sc());
    if (k === 0) { for (const n of g.nodes) color.set(n.id, "w"); inited = true; }
  });
  rec.set({ time: 0 });
  const order = o.order ?? g.nodes.map((n) => n.id);
  for (let k = 0; ; k++) {
    rec.step(o.lines.outer, k < order.length ? `Main loop: u = ${order[k]}.` : "Main loop: no vertices left; it ends.", sc(order[k]));
    if (k >= order.length) break;
    const u = order[k];
    rec.set({ u });
    rec.count("ops");
    const white = color.get(u) === "w";
    rec.step(o.lines.outerIf, `Test u.color == WHITE: ${u} is ${colorName(u)}, ${yes(white)}.${white ? ` Call DFS-VISIT(G, ${u}).` : ""}`, sc(u));
    if (white) {
      compNo++;
      visit(u);
      rec.step(o.lines.outerIf, `DFS-VISIT(G, ${u}) returned.`, sc());
    }
  }
  if (!o.keepFrame) rec.leave();
  return { dt, ft, sc, kind };
}

const dirPresets = (dag = false) => [
  { label: "Random", make: (n: number, r: () => number) => randomGraph(n, r, { directed: true, dag, extra: 0.6 }) },
  { label: "Random dense", make: (n: number, r: () => number) => randomGraph(n, r, { directed: true, dag, extra: 1.4 }) },
];

export const dfs = defineViz<Graph>({
  id: "dfs",
  title: "DFS",
  describe: (g) => descGraph(g, ", directed"),
  code: [
    "DFS(G)",
    "    for each vertex u ∈ G.V:  u.color = WHITE;  u.π = NIL",
    "    time = 0",
    "    for each vertex u ∈ G.V",
    "        if u.color == WHITE  DFS-VISIT(G, u)",
    "DFS-VISIT(G, u)",
    "    time = time + 1;  u.d = time;  u.color = GRAY",
    "    for each vertex v in G.Adj[u]",
    "        if v.color == WHITE:  v.π = u;  DFS-VISIT(G, v)",
    "    time = time + 1;  u.f = time;  u.color = BLACK",
  ],
  counters: [{ key: "ops", label: "vertex + edge steps" }, { key: "edge", label: "edges scanned" }],
  inputHelp: 'Directed edges "a b", one per line. Vertices are visited in the order listed.',
  parse: (t) => parseGraph(t, UNW),
  format: (g) => formatGraph(g, false),
  presets: [{ label: "Example", make: () => parseGraph(G_DIR, UNW) }, ...dirPresets()],
  size: GRAPH_SIZE,
  run(g, rec) {
    rec.step(null, "Call DFS(G).", () => graphScene(g, true, { edgeLabel: () => undefined }));
    const { sc } = dfsRun(g, rec, { name: "DFS(G)", classify: true, lines: { init: [2, 3], outer: 4, outerIf: 5, visit: 7, loop: 8, edge: 9, finish: 10 } });
    rec.step(null, `Done: every vertex is visited once and every adjacency list scanned once: Θ(V + E). The labels show d/f; nested intervals = the parenthesis theorem.`, sc());
  },
  measure: {
    sizes: BIG_SIZES,
    families: [
      { label: "E ≈ 2V", make: (n, r) => bigRandomGraph(n, 2 * n, r, { directed: true }) },
      { label: "E ≈ 8V", make: (n, r) => bigRandomGraph(n, 8 * n, r, { directed: true }) },
    ],
    x: (g) => g.nodes.length + g.edges.length,
    xLabel: "V + E",
    curves: ["n", "nlgn"],
  },
});

export const topologicalSort = defineViz<Graph>({
  id: "topological-sort",
  title: "TOPOLOGICAL-SORT",
  describe: (g) => descGraph(g, ", directed acyclic"),
  code: [
    "TOPOLOGICAL-SORT(G)",
    "    L = ∅;  time = 0;  every vertex WHITE",
    "    for each vertex u ∈ G.V",
    "        if u.color == WHITE  DFS-VISIT(G, u)",
    "    return L",
    "DFS-VISIT(G, u)",
    "    time = time + 1;  u.d = time;  u.color = GRAY",
    "    for each vertex v in G.Adj[u]",
    "        if v.color == WHITE:  DFS-VISIT(G, v)",
    "    time = time + 1;  u.f = time;  u.color = BLACK",
    "    insert u onto the front of L",
  ],
  counters: [{ key: "ops", label: "vertex + edge steps" }],
  inputHelp: 'Directed acyclic graph, edges "a b" (a must come before b).',
  parse: (t) => parseGraph(t, UNW),
  format: (g) => formatGraph(g, false),
  presets: [{ label: "Example DAG", make: () => parseGraph(G_DAG, UNW) }, ...dirPresets(true)],
  size: GRAPH_SIZE,
  run(g, rec) {
    const list: string[] = [];
    const extra = () => [arr(list, { label: "L (output list)", hideIndex: true, arrows: true })];
    rec.step(null, "Call TOPOLOGICAL-SORT(G).", () => graphScene(g, true, { edgeLabel: () => undefined }));
    const res = dfsRun(g, rec, {
      name: "TOPOLOGICAL-SORT(G)",
      classify: true,
      keepFrame: true,
      lines: { init: [2], outer: 3, outerIf: 4, visit: 7, loop: 8, edge: 9, finish: 10, after: 11 },
      onFinish: (u) => list.unshift(u),
      extra,
    });
    const cyclic = [...res.kind.values()].includes("bad");
    rec.step(5, cyclic ? "There was a back edge (red), so G has a cycle: the list is not a topological order." : `return L = ⟨${list.join(", ")}⟩.`, res.sc());
    rec.leave();
    rec.step(null, cyclic
      ? "A DAG has no back edges. This graph has one, so no topological order exists."
      : `Order: ${list.join(", ")}. Every edge goes left to right, because for each edge (u, v) we have v.f < u.f. Time Θ(V + E).`, res.sc());
  },
  measure: {
    sizes: BIG_SIZES,
    families: [{ label: "Random DAG, E ≈ 3V", make: (n, r) => bigRandomGraph(n, 3 * n, r, { directed: true, dag: true }) }],
    x: (g) => g.nodes.length + g.edges.length,
    xLabel: "V + E",
    curves: ["n", "nlgn"],
  },
});

export const scc = defineViz<Graph>({
  id: "scc",
  title: "STRONGLY-CONNECTED-COMPONENTS",
  describe: (g) => descGraph(g, ", directed"),
  code: [
    "STRONGLY-CONNECTED-COMPONENTS(G)",
    "    DFS(G) to compute finishing times u.f",
    "    compute Gᵀ (reverse every edge)",
    "    DFS(Gᵀ), main loop in order of decreasing u.f",
    "    output each tree of the forest from line 4 as one SCC",
    "DFS(G)",
    "    time = 0;  every vertex WHITE",
    "    for each vertex u (in the given order)",
    "        if u.color == WHITE  DFS-VISIT(G, u)",
    "DFS-VISIT(G, u)",
    "    time = time + 1;  u.d = time;  u.color = GRAY",
    "    for each vertex v in G.Adj[u]",
    "        if v.color == WHITE:  DFS-VISIT(G, v)",
    "    time = time + 1;  u.f = time;  u.color = BLACK",
  ],
  counters: [{ key: "ops", label: "vertex + edge steps" }],
  inputHelp: 'Directed edges "a b", one per line.',
  parse: (t) => parseGraph(t, UNW),
  format: (g) => formatGraph(g, false),
  presets: [{ label: "Example", make: () => parseGraph(G_SCC, UNW) }, ...dirPresets()],
  size: GRAPH_SIZE,
  run(g, rec) {
    const L: DfsLines = { init: [7], outer: 8, outerIf: 9, visit: 11, loop: 12, edge: 13, finish: 14 };
    const plain = () => graphScene(g, true, { edgeLabel: () => undefined });
    rec.step(null, "Call STRONGLY-CONNECTED-COMPONENTS(G).", plain);
    rec.enter("STRONGLY-CONNECTED-COMPONENTS(G)", {});
    rec.step(2, "Call DFS(G) to compute finishing times.", plain);
    const first = dfsRun(g, rec, { name: "DFS(G)", lines: L, label: "Pass 1: DFS on G" });
    rec.step(2, "DFS(G) returned: every vertex has a finishing time.", first.sc());
    const order = [...first.ft.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const gt: Graph = { ...g, edges: g.edges.map((e) => ({ u: e.v, v: e.u, w: e.w })) };
    rec.step(3, `Compute Gᵀ by reversing every edge (Θ(V + E)).`, first.sc());
    rec.count("ops", g.edges.length + g.nodes.length);
    rec.set({ "order for line 4": order });
    rec.step(4, `Call DFS(Gᵀ), taking vertices in order of decreasing f: ${order.join(", ")}.`, () => graphScene(gt, true, { edgeLabel: () => undefined, label: "Gᵀ", sub: (id) => `f=${first.ft.get(id)}` }));
    const comp = new Map<string, number>();
    dfsRun(gt, rec, { name: "DFS(Gᵀ)", order, comp, lines: L, label: "Pass 2: DFS on Gᵀ — each tree is one SCC" });
    const groups = new Map<number, string[]>();
    for (const [v, c] of comp) groups.set(c, [...(groups.get(c) ?? []), v]);
    const coloured = () => graphScene(g, true, { edgeLabel: () => undefined, tone: (id) => `c${comp.get(id)! % 6}` as Tone });
    rec.step(4, "DFS(Gᵀ) returned.", coloured);
    rec.step(5, `Output ${groups.size} components: ${[...groups.values()].map((m) => `{${m.join(", ")}}`).join(", ")}.`, coloured);
    rec.leave();
    rec.step(null, `${groups.size} strongly connected components. Two DFS passes plus a transpose: Θ(V + E).`, coloured);
  },
  measure: {
    sizes: BIG_SIZES,
    families: [{ label: "E ≈ 3V", make: (n, r) => bigRandomGraph(n, 3 * n, r, { directed: true }) }],
    x: (g) => g.nodes.length + g.edges.length,
    xLabel: "V + E",
    curves: ["n", "nlgn"],
  },
});
