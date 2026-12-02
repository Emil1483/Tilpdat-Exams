import { defineViz, parseLines, parseNumbers, randInt, shuffleArr, type ArrayScene, type Scene, type Tone } from "../core";

// Debugger semantics: rec.step(line, …) is recorded before that line executes.

const arr = (values: (number | string | null)[], o: Partial<ArrayScene> = {}): ArrayScene => ({ kind: "array", values: [...values], ...o });
const yes = (b: boolean) => (b ? "true" : "false");

// ───────────── hash table with chaining ─────────────

type HOp = { op: "insert" | "search" | "delete"; keys: number[] };
interface HashIn { m: number; ops: HOp[] }

export const hashChaining = defineViz<HashIn>({
  id: "hash-chaining",
  title: "Hash table with chaining",
  describe: (x) => `m = ${x.m} slots; ${x.ops.map((o) => `${o.op} ${o.keys.join(" ")}`).join("; ")}`,
  code: [
    "h(k) = k mod m",
    "CHAINED-HASH-INSERT(T, x):  insert x at the head of list T[h(x.key)]",
    "CHAINED-HASH-SEARCH(T, k):  search for an element with key k in list T[h(k)]",
    "CHAINED-HASH-DELETE(T, x):  delete x from the list T[h(x.key)]",
  ],
  counters: [{ key: "probe", label: "list elements examined" }],
  inputHelp: "m = number of slots, then lines: insert 15 8 22 …, search 22, delete 8.",
  parse(t) {
    const { kv, rest } = parseLines(t);
    const m = Number(kv.m);
    if (!Number.isInteger(m) || m < 1 || m > 16) throw new Error("Add a line m = number of slots (1–16).");
    const ops = rest.map((l) => {
      const [c, ...xs] = l.split(/\s+/);
      const op = c.toLowerCase();
      if (op !== "insert" && op !== "search" && op !== "delete") throw new Error(`Unknown operation "${c}".`);
      return { op, keys: parseNumbers(xs.join(" ")) } as HOp;
    });
    return { m, ops };
  },
  format: (x) => [`m = ${x.m}`, ...x.ops.map((o) => `${o.op} ${o.keys.join(" ")}`)].join("\n"),
  presets: [
    { label: "Example", make: () => ({ m: 7, ops: [{ op: "insert", keys: [15, 8, 22, 4, 11, 30, 1, 29] }, { op: "search", keys: [22, 5] }, { op: "delete", keys: [8] }] }) },
    { label: "Random, α ≈ 1", make: (n, r) => { const keys = shuffleArr(Array.from({ length: 60 }, (_, i) => i + 1), r).slice(0, n); return { m: n, ops: [{ op: "insert", keys }, { op: "search", keys: keys.slice(0, 3) }] }; } },
    { label: "Bad: all collide", make: (n) => ({ m: 5, ops: [{ op: "insert", keys: Array.from({ length: n }, (_, i) => 5 * (i + 1)) }, { op: "search", keys: [5] }] }) },
  ],
  size: { min: 2, max: 16, default: 8, label: "keys" },
  run(x, rec) {
    const T: number[][] = Array.from({ length: x.m }, () => []);
    let n = 0;
    const sc = (slot: number | null, hl: number | null = null, tone: Tone = "compare") => (): Scene => ({
      kind: "table",
      label: `m = ${x.m} slots, n = ${n} keys, load factor α = n/m = ${(n / x.m).toFixed(2)}`,
      rowHeaders: T.map((_, i) => `T[${i}]`),
      cells: T.map((l) => (l.length ? l.map((v) => v) : ["/"])),
      tones: slot !== null ? (hl !== null ? [{ r: slot, c: hl, tone }] : [{ r: slot, c: 0, tone: "active" as Tone }]) : [],
    });
    const search = (k: number): number => {
      const h = k % x.m;
      rec.enter(`CHAINED-HASH-SEARCH(T, ${k})`, { k, "h(k)": h, "x.key": null });
      const list = T[h];
      for (let i = 0; ; i++) {
        if (i >= list.length) {
          rec.step(3, `h(${k}) = ${h}. ${list.length ? `No more elements in T[${h}]` : `T[${h}] is empty`}: ${k} is not in the table (return NIL).`, sc(h));
          rec.leave();
          return -1;
        }
        rec.set({ "x.key": list[i] });
        const hit = list[i] === k;
        rec.step(3, `h(${k}) = ${h}. Element ${i + 1} of T[${h}]: test x.key == ${k}: ${list[i]} == ${k} is ${yes(hit)}.${hit ? " Found." : ""}`, sc(h, i, hit ? "good" : "compare"));
        rec.count("probe");
        if (hit) { rec.leave(); return i; }
      }
    };
    rec.step(null, `Empty table with ${x.m} slots.`, sc(null));
    for (const o of x.ops) {
      for (const k of o.keys) {
        const h = k % x.m;
        if (o.op === "insert") {
          rec.step(null, `Call CHAINED-HASH-INSERT(T, ${k}).`, sc(null));
          rec.enter(`CHAINED-HASH-INSERT(T, ${k})`, { k, "h(k)": h, n, m: x.m });
          rec.step(2, `h(${k}) = ${k} mod ${x.m} = ${h}: put ${k} at the head of T[${h}] — O(1).`, sc(h));
          T[h].unshift(k);
          n++;
          rec.leave();
        } else if (o.op === "search") {
          rec.step(null, `Call CHAINED-HASH-SEARCH(T, ${k}).`, sc(null));
          const i = search(k);
          rec.step(null, i >= 0 ? `Found ${k} in T[${h}].` : `${k} is not in the table.`, sc(h, i >= 0 ? i : null, "good"));
        } else {
          rec.step(null, `Find the element with key ${k} first: call CHAINED-HASH-SEARCH(T, ${k}).`, sc(null));
          const i = search(k);
          if (i < 0) { rec.step(null, `${k} is not in the table; nothing to delete.`, sc(null)); continue; }
          rec.step(null, `Call CHAINED-HASH-DELETE(T, x) for that element.`, sc(h, i, "bad"));
          rec.enter(`CHAINED-HASH-DELETE(T, x)`, { "x.key": k, "h(x.key)": h });
          rec.step(4, `Unlink x from T[${h}]: O(1) with a doubly linked list, given x.`, sc(h, i, "bad"));
          T[h].splice(i, 1);
          n--;
          rec.leave();
        }
      }
    }
    rec.step(null, `Average chain length is α = ${(n / x.m).toFixed(2)}. A search examines Θ(1 + α) elements on average; if all keys collide, Θ(n).`, sc(null));
  },
  measure: {
    sizes: [16, 32, 64, 128, 256, 512],
    families: [
      { label: "m = n (α = 1)", make: (n, r) => { const keys = Array.from({ length: n }, () => randInt(r, 1, 1e6)); return { m: n, ops: [{ op: "insert", keys }, { op: "search", keys }] }; } },
      { label: "m = 8 (α = n/8)", make: (n, r) => { const keys = Array.from({ length: n }, () => randInt(r, 1, 1e6)); return { m: 8, ops: [{ op: "insert", keys }, { op: "search", keys }] }; } },
    ],
    x: (i) => i.ops[0].keys.length,
    curves: ["n", "n2"],
    note: "Cost of searching once for each of the n keys: about n·(1 + α/2). With m = Θ(n) that is linear in total, so Θ(1) per search.",
  },
});

// ───────────── dynamic array (table doubling) ─────────────

interface DynIn { n: number; grow: "double" | number }

export const dynamicArray = defineViz<DynIn>({
  id: "dynamic-array",
  title: "Dynamic array (table doubling)",
  describe: (x) => `${x.n} calls TABLE-INSERT(T, 1), …, TABLE-INSERT(T, ${x.n}); growth: ${x.grow === "double" ? "double" : `+${x.grow}`}`,
  code: [
    "TABLE-INSERT(T, x)",
    "    if T.num == T.size                   // full",
    "        allocate a new table with 2 · T.size slots",
    "        copy the T.num items into the new table",
    "    insert x;  T.num = T.num + 1",
  ],
  counters: [{ key: "cost", label: "total cost (writes + copies)" }],
  inputHelp: "appends = how many appends, growth = double (or +4 to grow by a constant).",
  parse(t) {
    const { kv } = parseLines(t);
    const n = Number(kv.appends ?? 17);
    if (!Number.isInteger(n) || n < 1 || n > 64) throw new Error("appends must be 1–64.");
    const g = (kv.growth ?? "double").trim();
    let grow: "double" | number = "double";
    if (g !== "double") {
      grow = Number(g.replace("+", ""));
      if (!Number.isInteger(grow) || grow < 1) throw new Error("growth must be double or +k.");
    }
    return { n, grow };
  },
  format: (x) => `appends = ${x.n}\ngrowth = ${x.grow === "double" ? "double" : `+${x.grow}`}`,
  presets: [
    { label: "Doubling", make: (n) => ({ n: Math.max(n, 9), grow: "double" }) },
    { label: "Grow by +4", make: (n) => ({ n: Math.max(n, 9), grow: 4 }) },
  ],
  size: { min: 5, max: 33, default: 17, label: "appends" },
  run(x, rec) {
    let size = 1, num = 0;
    const costs: number[] = [];
    let cells: (number | null)[] = [null];
    const sc = (tones: Record<number, Tone> = {}) => (): Scene => ({
      kind: "multi",
      parts: [
        arr(cells, { label: `table: size ${size}, num ${num}`, tones }),
        arr(costs, { label: "cost of each append", bars: true, tones: Object.fromEntries(costs.map((c, i) => [i, c > 1 ? "swap" : "c0"])) as Record<number, Tone> }),
      ],
    });
    rec.step(null, "Start with an empty table of size 1.", sc());
    for (let i = 1; i <= x.n; i++) {
      let c = 1;
      rec.step(null, `Call TABLE-INSERT(T, ${i}).`, sc());
      rec.enter(`TABLE-INSERT(T, ${i})`, { x: i, "T.num": num, "T.size": size });
      const full = num === size;
      rec.step(2, `Test T.num == T.size: ${num} == ${size} is ${yes(full)}.`, sc());
      if (full) {
        const newSize = x.grow === "double" ? 2 * size : size + x.grow;
        rec.step(3, `Allocate a new table with ${newSize} slots${x.grow === "double" ? " (twice as big)" : ` (${x.grow} more)`}.`, sc());
        cells = [...cells.slice(0, num), ...Array(newSize - size).fill(null)];
        const old = size;
        size = newSize;
        rec.set({ "T.size": size });
        rec.step(4, `Copy the ${num} items into the new table (cost ${num}).`, sc(Object.fromEntries(Array.from({ length: num }, (_, k) => [k, "swap"]))));
        c += num;
        rec.count("cost", num);
        void old;
      }
      rec.step(5, `Put ${i} in slot ${num + 1}; T.num = ${num + 1}. This append cost ${c}.`, sc({ [num]: "good" }));
      cells[num] = i;
      num++;
      rec.count("cost");
      costs.push(c);
      rec.set({ "T.num": num });
      rec.leave();
    }
    rec.step(null, x.grow === "double"
      ? `Total cost ${rec.counters.cost} for ${x.n} appends = ${(rec.counters.cost / x.n).toFixed(2)} per append. Copies happen at sizes 1, 2, 4, …, so they sum to less than 2n: Θ(1) amortized, even though a single append can cost Θ(n).`
      : `Total cost ${rec.counters.cost} for ${x.n} appends. Growing by a constant copies every ${x.grow} appends: about n²/(2·${x.grow}) = Θ(n²) in total, i.e. Θ(n) amortized per append.`, sc());
  },
  measure: {
    sizes: [8, 16, 32, 64, 128, 256, 512],
    families: [
      { label: "Doubling", make: (n) => ({ n, grow: "double" }) },
      { label: "Grow by +4", make: (n) => ({ n, grow: 4 }) },
    ],
    x: (i) => i.n,
    curves: ["n", "n2"],
  },
});

// ───────────── linked list ─────────────

type LOp = { op: "search" | "insert" | "delete"; k: number };
interface ListIn { list: number[]; ops: LOp[] }

export const linkedList = defineViz<ListIn>({
  id: "linked-list",
  title: "Doubly linked list",
  describe: (x) => `L = ⟨${x.list.join(", ")}⟩; ${x.ops.map((o) => `${o.op} ${o.k}`).join("; ")}`,
  code: [
    "LIST-SEARCH(L, k):  x = L.head",
    "    while x ≠ NIL and x.key ≠ k:  x = x.next",
    "    return x",
    "LIST-PREPEND(L, x):  x.next = L.head;  if L.head ≠ NIL:  L.head.prev = x",
    "    L.head = x;  x.prev = NIL",
    "LIST-DELETE(L, x):  link x.prev and x.next to each other (or move L.head)",
  ],
  counters: [{ key: "steps", label: "nodes visited" }],
  inputHelp: "list = 9 16 4 1, then lines: search 4, insert 25 (at the head), delete 16 (search, then splice out).",
  parse(t) {
    const { kv, rest } = parseLines(t);
    const list = kv.list ? parseNumbers(kv.list, { min: 0, max: 14 }) : [];
    const ops = rest.map((l) => {
      const [c, v] = l.split(/\s+/);
      const op = c.toLowerCase();
      if (op !== "search" && op !== "insert" && op !== "delete") throw new Error(`Unknown operation "${c}".`);
      if (Number.isNaN(Number(v))) throw new Error(`"${l}" needs a number.`);
      return { op, k: Number(v) } as LOp;
    });
    return { list, ops };
  },
  format: (x) => [`list = ${x.list.join(" ")}`, ...x.ops.map((o) => `${o.op} ${o.k}`)].join("\n"),
  presets: [
    { label: "Example", make: () => ({ list: [9, 16, 4, 1], ops: [{ op: "search", k: 4 }, { op: "insert", k: 25 }, { op: "delete", k: 16 }, { op: "search", k: 7 }] }) },
    { label: "Search last", make: (n, r) => { const list = Array.from({ length: n }, () => randInt(r, 1, 99)); return { list, ops: [{ op: "search", k: list[n - 1] }] }; } },
  ],
  size: { min: 2, max: 12, default: 7 },
  run(x, rec) {
    const L = [...x.list];
    const sc = (tones: Record<number, Tone> = {}) => () => arr(L, { arrows: true, label: "L.head →", tones });
    const search = (k: number): number => {
      rec.enter(`LIST-SEARCH(L, ${k})`, { k, "x.key": null });
      rec.step(1, `x = L.head${L.length ? ` (key ${L[0]})` : " = NIL"}.`, sc(L.length ? { 0: "active" } : {}));
      let i = 0;
      rec.set({ "x.key": L[0] ?? null });
      for (;;) {
        const cond = i < L.length && L[i] !== k;
        rec.step(2, i < L.length ? `Test x ≠ NIL and x.key ≠ k: ${L[i]} ≠ ${k} is ${yes(cond)}.${cond ? " x = x.next." : ""}` : "x = NIL: the loop ends.", sc(i < L.length ? { [i]: cond ? "compare" : "good" } : {}));
        if (i < L.length) rec.count("steps");
        if (!cond) break;
        i++;
        rec.set({ "x.key": L[i] ?? null });
      }
      rec.step(3, i < L.length ? `return x (key ${L[i]}).` : "return NIL.", sc(i < L.length ? { [i]: "good" } : {}));
      rec.leave();
      return i < L.length ? i : -1;
    };
    rec.step(null, `List with ${L.length} elements.`, sc());
    for (const o of x.ops) {
      if (o.op === "insert") {
        rec.step(null, `Call LIST-PREPEND(L, ${o.k}).`, sc());
        rec.enter(`LIST-PREPEND(L, ${o.k})`, { "x.key": o.k });
        rec.step(4, `x.next = L.head${L.length ? ` (${L[0]})` : ""}; fix the old head's prev pointer.`, sc());
        rec.step(5, `L.head = x: ${o.k} is now first. A constant number of pointer updates: Θ(1).`, sc());
        L.unshift(o.k);
        rec.leave();
        continue;
      }
      rec.step(null, o.op === "search" ? `Call LIST-SEARCH(L, ${o.k}).` : `Find the node with key ${o.k} first: call LIST-SEARCH(L, ${o.k}).`, sc());
      const i = search(o.k);
      if (o.op === "search") { rec.step(null, i >= 0 ? `Found ${o.k} after visiting ${i + 1} node(s).` : `${o.k} is not in the list (Θ(n) nodes visited).`, sc(i >= 0 ? { [i]: "good" } : {})); continue; }
      if (i < 0) { rec.step(null, `${o.k} is not in the list; nothing to delete.`, sc()); continue; }
      rec.step(null, `Call LIST-DELETE(L, x).`, sc({ [i]: "bad" }));
      rec.enter("LIST-DELETE(L, x)", { "x.key": o.k });
      rec.step(6, `Link x.prev and x.next to each other: Θ(1) given x. (The search before it was Θ(n) in the worst case.)`, sc({ [i]: "bad" }));
      L.splice(i, 1);
      rec.leave();
    }
    rec.step(null, "Done.", sc());
  },
  measure: {
    sizes: [16, 64, 256, 1024, 4096],
    families: [
      { label: "Search for a missing key", make: (n) => ({ list: Array.from({ length: n }, (_, i) => i), ops: [{ op: "search", k: -1 }] }) },
      { label: "Prepend", make: (n) => ({ list: Array.from({ length: n }, (_, i) => i), ops: [{ op: "insert", k: -1 }] }) },
    ],
    x: (i) => i.list.length,
    curves: ["1", "n"],
  },
});
