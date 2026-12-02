// Core types for algorithm visualizations.
// A tracer runs the real algorithm on an input and records a list of frames.
// Each frame is a declarative "scene" (arrays, trees, graphs, tables) plus the active
// pseudocode line, a message and the operation counters so far.

export type Tone =
  | "none" | "active" | "compare" | "swap" | "done" | "pivot" | "muted" | "good" | "bad"
  | "gray" | "black" | "c0" | "c1" | "c2" | "c3" | "c4" | "c5";

export interface ArrayScene {
  kind: "array";
  label?: string;
  values: (number | string | null)[];
  tones?: Record<number, Tone>;
  pointers?: { at: number; label: string }[];
  ranges?: { from: number; to: number; tone: Tone; label?: string }[];
  base?: number; // displayed index of element 0 (default 1, like CLRS)
  hideIndex?: boolean;
  bars?: boolean;
  arrows?: boolean; // draw → between cells (linked lists)
}

export interface TreeNode {
  id: string;
  label: string;
  sub?: string;
  tone?: Tone;
  children: (string | null)[];
}

export interface TreeScene {
  kind: "tree";
  label?: string;
  nodes: TreeNode[];
  roots: string[];
  binary?: boolean; // place left/right children by in-order position
  edgeLabels?: Record<string, string>; // key "parent>child"
  edgeTones?: Record<string, Tone>;
}

export interface GNode { id: string; x: number; y: number; label?: string; sub?: string; tone?: Tone }
export interface GEdge { from: string; to: string; label?: string; tone?: Tone; dashed?: boolean }

export interface GraphScene {
  kind: "graph";
  label?: string;
  directed: boolean;
  nodes: GNode[];
  edges: GEdge[];
}

export interface TableScene {
  kind: "table";
  label?: string;
  colHeaders?: string[];
  rowHeaders?: string[];
  cells: (string | number | null)[][];
  tones?: { r: number; c: number; tone: Tone }[];
}

export interface IntervalScene {
  kind: "intervals";
  label?: string;
  items: { label: string; start: number; end: number; tone?: Tone }[];
}

export interface NoteScene { kind: "note"; text: string }
export interface MultiScene { kind: "multi"; parts: Scene[]; row?: boolean }

export type Scene = ArrayScene | TreeScene | GraphScene | TableScene | IntervalScene | NoteScene | MultiScene;

export type Val = number | string | boolean | null | undefined | (number | string)[];

/** One procedure call on the call stack, with its local variables. */
export interface CallFrame {
  name: string;
  vars: Record<string, Val>;
}

export interface Frame {
  line: number | null;
  msg: string;
  scene: Scene;
  counters: Record<string, number>;
  calls: CallFrame[];
}

export class Rec {
  frames: Frame[] = [];
  counters: Record<string, number> = {};
  calls: CallFrame[] = [];
  truncated = false;
  constructor(public record = true, public limit = 2500) {}
  count(key: string, by = 1) {
    this.counters[key] = (this.counters[key] ?? 0) + by;
  }
  /** Push a procedure call (shown in the variables panel). */
  enter(name: string, vars: Record<string, Val> = {}) {
    if (this.record) this.calls.push({ name, vars: { ...vars } });
  }
  /** Pop the current procedure call. */
  leave() {
    if (this.record) this.calls.pop();
  }
  /** Set local variables of the current call. */
  set(vars: Record<string, Val>) {
    if (!this.record) return;
    if (!this.calls.length) this.calls.push({ name: "", vars: {} });
    Object.assign(this.calls[this.calls.length - 1].vars, vars);
  }
  /** Remove local variables from the current call. */
  unset(...names: string[]) {
    if (!this.record || !this.calls.length) return;
    for (const n of names) delete this.calls[this.calls.length - 1].vars[n];
  }
  step(line: number | null, msg: string, scene: () => Scene) {
    if (!this.record) return;
    if (this.frames.length >= this.limit) {
      this.truncated = true;
      return;
    }
    this.frames.push({
      line, msg, scene: scene(), counters: { ...this.counters },
      calls: this.calls.map((c) => ({ name: c.name, vars: Object.fromEntries(Object.entries(c.vars).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v])) })),
    });
  }
}

export function fmtVal(v: Val): string {
  if (v === null || v === undefined) return "NIL";
  if (v === Infinity) return "∞";
  if (v === -Infinity) return "−∞";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (Array.isArray(v)) return `⟨${v.join(", ")}⟩`;
  if (typeof v === "number" && !Number.isInteger(v)) return String(+v.toFixed(3));
  return String(v);
}

export type Rand = () => number;
export type CurveName = "1" | "lgn" | "n" | "nlgn" | "n2" | "n3" | "2n";

export interface Preset<I> {
  label: string;
  make: (n: number, rand: Rand) => I;
}

export interface Measure<I> {
  sizes: number[];
  families: Preset<I>[];
  x?: (input: I) => number;
  xLabel?: string;
  counter?: string; // default: first counter
  curves: CurveName[];
  note?: string;
}

export interface VizDef<I = unknown> {
  id: string;
  title: string;
  signature?: string; // procedure header shown above the code, when the code doesn't start with one
  describe?: (input: I) => string; // the concrete input, shown as a comment above the code
  code: string[]; // pseudocode, line numbers are 1-based indices into this array
  counters: { key: string; label: string }[]; // first is the primary counter
  inputHelp: string;
  parse: (text: string) => I; // throws Error with a helpful message
  format: (input: I) => string;
  presets: Preset<I>[];
  size?: { min: number; max: number; default: number; label?: string };
  run: (input: I, rec: Rec) => void;
  measure?: Measure<I>;
}

/** Helper so each definition keeps its own input type. */
export function defineViz<I>(def: VizDef<I>): VizDef<unknown> {
  return def as unknown as VizDef<unknown>;
}

// ───────────── random ─────────────

export function mulberry32(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

export function randomArray(n: number, rand: Rand, max = 99) {
  return Array.from({ length: n }, () => randInt(rand, 1, max));
}

// ───────────── parsing ─────────────

export function parseNumbers(text: string, { min = 1, max = 400, int = true } = {}): number[] {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map((p) => Number(p));
  if (nums.some((x) => Number.isNaN(x))) throw new Error("Use numbers separated by spaces or commas.");
  if (int && nums.some((x) => !Number.isInteger(x))) throw new Error("Use whole numbers.");
  if (nums.length < min) throw new Error(`Need at least ${min} number${min === 1 ? "" : "s"}.`);
  if (nums.length > max) throw new Error(`At most ${max} numbers.`);
  return nums;
}

/** Splits "key = value" / "key: value" lines from free lines. */
export function parseLines(text: string) {
  const kv: Record<string, string> = {};
  const rest: string[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z][\w-]*)\s*[:=]\s*(.*)$/);
    if (m) kv[m[1].toLowerCase()] = m[2].trim();
    else rest.push(line);
  }
  return { kv, rest };
}

// ───────────── graphs ─────────────

export interface GVertex { id: string; x: number; y: number }
export interface GEdgeIn { u: string; v: string; w: number }
export interface Graph {
  nodes: GVertex[];
  edges: GEdgeIn[];
  source?: string;
  target?: string;
}

export function parseGraph(text: string, { weighted = true, needSource = false, needTarget = false } = {}): Graph {
  const nodes = new Map<string, GVertex>();
  const edges: GEdgeIn[] = [];
  let source: string | undefined;
  let target: string | undefined;
  const positioned = new Set<string>();
  const ensure = (id: string) => {
    if (!/^[\w'-]{1,6}$/.test(id)) throw new Error(`Bad vertex name "${id}" (use up to 6 letters/digits).`);
    if (!nodes.has(id)) nodes.set(id, { id, x: 0, y: 0 });
    return nodes.get(id)!;
  };
  for (const raw of text.split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const t = line.split(/\s+/);
    const head = t[0].toLowerCase();
    if (head === "node" || head === "vertex") {
      const n = ensure(t[1] ?? "");
      if (t.length >= 4) {
        n.x = Number(t[2]);
        n.y = Number(t[3]);
        if (Number.isNaN(n.x) || Number.isNaN(n.y)) throw new Error(`Bad position on line "${line}".`);
        positioned.add(n.id);
      }
    } else if (head === "source" || head === "s:" || head === "source:") {
      source = t[t.length - 1];
    } else if (head === "target" || head === "sink" || head === "target:" || head === "sink:") {
      target = t[t.length - 1];
    } else {
      if (t.length < 2) throw new Error(`Edge lines look like "a b${weighted ? " 4" : ""}". Got "${line}".`);
      ensure(t[0]);
      ensure(t[1]);
      const w = t.length >= 3 ? Number(t[2]) : 1;
      if (Number.isNaN(w)) throw new Error(`Bad weight on line "${line}".`);
      if (t[0] === t[1]) throw new Error(`Self-loops aren't supported ("${line}").`);
      edges.push({ u: t[0], v: t[1], w: weighted ? w : 1 });
    }
  }
  if (nodes.size === 0) throw new Error("Add at least one edge, e.g. \"a b 3\".");
  if (nodes.size > 26) throw new Error("At most 26 vertices.");
  const list = [...nodes.values()];
  if (positioned.size < list.length) circleLayout(list);
  if (source && !nodes.has(source)) throw new Error(`Source "${source}" is not a vertex.`);
  if (target && !nodes.has(target)) throw new Error(`Target "${target}" is not a vertex.`);
  if (needSource && !source) source = list[0].id;
  if (needTarget && !target) target = list[list.length - 1].id;
  return { nodes: list, edges, source, target };
}

export function formatGraph(g: Graph, weighted = true): string {
  const lines: string[] = [];
  if (g.source) lines.push(`source ${g.source}`);
  if (g.target) lines.push(`target ${g.target}`);
  for (const n of g.nodes) lines.push(`node ${n.id} ${round2(n.x)} ${round2(n.y)}`);
  for (const e of g.edges) lines.push(weighted ? `${e.u} ${e.v} ${e.w}` : `${e.u} ${e.v}`);
  return lines.join("\n");
}

const round2 = (x: number) => Math.round(x * 100) / 100;

function circleLayout(nodes: GVertex[]) {
  const n = nodes.length;
  nodes.forEach((v, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    v.x = 0.5 + 0.42 * Math.cos(a);
    v.y = 0.5 + 0.42 * Math.sin(a);
  });
}

export const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

/**
 * Random graph with vertices on a jittered grid. Edges join nearby vertices, so drawings stay readable.
 * dag: edges always go from lower to higher index (acyclic). connected: includes a spanning tree.
 */
export function randomGraph(
  n: number,
  rand: Rand,
  { directed = false, dag = false, extra = 1, minW = 1, maxW = 9, connected = true }: {
    directed?: boolean; dag?: boolean; extra?: number; minW?: number; maxW?: number; connected?: boolean;
  } = {},
): Graph {
  n = Math.max(2, Math.min(26, n));
  const cols = Math.ceil(Math.sqrt(n * 1.6));
  const rows = Math.ceil(n / cols);
  const cells = shuffleArr(Array.from({ length: cols * rows }, (_, i) => i), rand).slice(0, n).sort((a, b) => a - b);
  const nodes: GVertex[] = cells.map((c, i) => ({
    id: LETTERS[i],
    x: (c % cols + 0.5 + (rand() - 0.5) * 0.5) / cols,
    y: (Math.floor(c / cols) + 0.5 + (rand() - 0.5) * 0.5) / rows,
  }));
  const d = (a: GVertex, b: GVertex) => Math.hypot(a.x - b.x, (a.y - b.y) * (rows / cols));
  const key = (i: number, j: number) => (i < j ? `${i}-${j}` : `${j}-${i}`);
  const used = new Set<string>();
  const pairs: [number, number][] = [];
  if (connected) {
    for (let i = 1; i < n; i++) {
      let best = 0;
      for (let j = 0; j < i; j++) if (d(nodes[i], nodes[j]) < d(nodes[i], nodes[best])) best = j;
      used.add(key(i, best));
      pairs.push([best, i]);
    }
  }
  const cand: [number, number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!used.has(key(i, j))) cand.push([i, j, d(nodes[i], nodes[j]) * (0.7 + rand() * 0.6)]);
  cand.sort((a, b) => a[2] - b[2]);
  const want = Math.round(n * extra);
  for (const [i, j] of cand.slice(0, want)) pairs.push([i, j]);
  const edges = pairs.map(([i, j]) => {
    let [a, b] = [i, j];
    if (directed && !dag && rand() < 0.5) [a, b] = [j, i];
    if (dag) [a, b] = [Math.min(i, j), Math.max(i, j)];
    return { u: nodes[a].id, v: nodes[b].id, w: randInt(rand, minW, maxW) };
  });
  return { nodes, edges };
}

export function shuffleArr<T>(a: T[], rand: Rand): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Adjacency lists, neighbours sorted alphabetically (as in CLRS figures). */
export function adjacency(g: Graph, directed: boolean) {
  const adj = new Map<string, { v: string; w: number }[]>();
  for (const n of g.nodes) adj.set(n.id, []);
  for (const e of g.edges) {
    adj.get(e.u)!.push({ v: e.v, w: e.w });
    if (!directed) adj.get(e.v)!.push({ v: e.u, w: e.w });
  }
  for (const l of adj.values()) l.sort((a, b) => (a.v < b.v ? -1 : a.v > b.v ? 1 : 0));
  return adj;
}

export const ekey = (u: string, v: string) => `${u}>${v}`;

/** Build a graph scene with per-vertex/edge decorations. For undirected graphs edge tones are looked up both ways. */
export function graphScene(
  g: Graph,
  directed: boolean,
  o: {
    tone?: (id: string) => Tone | undefined;
    sub?: (id: string) => string | undefined;
    edgeTone?: (u: string, v: string) => Tone | undefined;
    edgeLabel?: (e: GEdgeIn) => string | undefined;
    label?: string;
    dashed?: (u: string, v: string) => boolean;
  } = {},
): GraphScene {
  return {
    kind: "graph",
    label: o.label,
    directed,
    nodes: g.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, label: n.id, tone: o.tone?.(n.id), sub: o.sub?.(n.id) })),
    edges: g.edges.map((e) => ({
      from: e.u,
      to: e.v,
      label: o.edgeLabel ? o.edgeLabel(e) : String(e.w),
      tone: o.edgeTone?.(e.u, e.v) ?? (directed ? undefined : o.edgeTone?.(e.v, e.u)),
      dashed: o.dashed?.(e.u, e.v),
    })),
  };
}

export const fmtInf = (x: number) => (x === Infinity ? "∞" : x === -Infinity ? "−∞" : String(x));
export const lg = (x: number) => Math.log2(Math.max(1, x));

/** Large random graph for measurements (no layout). m ≈ edges. dag: edges go from lower to higher index. */
export function bigRandomGraph(
  n: number, m: number, rand: Rand,
  { directed = false, dag = false, minW = 1, maxW = 9 }: { directed?: boolean; dag?: boolean; minW?: number; maxW?: number } = {},
): Graph {
  const nodes: GVertex[] = Array.from({ length: n }, (_, i) => ({ id: `v${i}`, x: 0, y: 0 }));
  const seen = new Set<string>();
  const edges: GEdgeIn[] = [];
  const add = (a: number, b: number) => {
    if (a === b) return;
    if (dag && a > b) [a, b] = [b, a];
    const k = directed ? `${a}>${b}` : a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(k) || (directed && seen.has(`${b}>${a}`))) return;
    seen.add(k);
    edges.push({ u: `v${a}`, v: `v${b}`, w: randInt(rand, minW, maxW) });
  };
  for (let i = 1; i < n; i++) add(randInt(rand, 0, i - 1), i);
  let guard = 0;
  while (edges.length < m && guard++ < m * 20) add(randInt(rand, 0, n - 1), randInt(rand, 0, n - 1));
  return { nodes, edges, source: "v0", target: `v${n - 1}` };
}

/** "A = ⟨5, 2, 4⟩, n = 3" */
export const descArr = (A: (number | string)[], name = "A") => `${name} = ⟨${A.join(", ")}⟩, n = ${A.length}`;
/** "G = (V, E) with |V| = 6, |E| = 9, s = a" */
export const descGraph = (g: Graph, extra = "") =>
  `G with |V| = ${g.nodes.length}, |E| = ${g.edges.length}${g.source ? `, s = ${g.source}` : ""}${g.target ? `, t = ${g.target}` : ""}${extra}`;
