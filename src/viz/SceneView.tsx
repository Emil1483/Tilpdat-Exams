"use client";

import type { ArrayScene, GraphScene, IntervalScene, Scene, TableScene, Tone, TreeScene } from "./core";

const FILL: Record<Tone, string> = {
  none: "var(--node)",
  active: "var(--t-active)",
  compare: "var(--t-compare)",
  swap: "var(--t-swap)",
  done: "var(--t-done)",
  pivot: "var(--t-pivot)",
  muted: "var(--t-muted)",
  good: "var(--t-good)",
  bad: "var(--t-bad)",
  gray: "var(--t-gray)",
  black: "var(--t-black)",
  c0: "var(--t-c0)",
  c1: "var(--t-c1)",
  c2: "var(--t-c2)",
  c3: "var(--t-c3)",
  c4: "var(--t-c4)",
  c5: "var(--t-c5)",
};
const DARK_TEXT = new Set<Tone>(["active", "swap", "done", "pivot", "good", "bad", "black"]);
const fill = (t?: Tone) => FILL[t ?? "none"];
const ink = (t?: Tone) => (t && DARK_TEXT.has(t) ? "#fff" : "var(--ink)");

export function SceneView({ scene }: { scene: Scene }) {
  switch (scene.kind) {
    case "array":
      return <ArrayView s={scene} />;
    case "tree":
      return <TreeView s={scene} />;
    case "graph":
      return <GraphView s={scene} />;
    case "table":
      return <TableView s={scene} />;
    case "intervals":
      return <IntervalView s={scene} />;
    case "note":
      return <p className="math whitespace-pre-wrap text-sm">{scene.text}</p>;
    case "multi":
      return (
        <div className={scene.row ? "flex flex-wrap items-start gap-x-6 gap-y-4" : "flex flex-col gap-4"}>
          {scene.parts.map((p, i) => (
            <div key={i} className={scene.row ? "min-w-[220px] flex-1" : ""}>
              <SceneView scene={p} />
            </div>
          ))}
        </div>
      );
  }
}

function Label({ text }: { text?: string }) {
  if (!text) return null;
  return <div className="mb-1 text-xs font-medium text-muted">{text}</div>;
}

// ───────────── array ─────────────

function ArrayView({ s }: { s: ArrayScene }) {
  const base = s.base ?? 1;
  const n = s.values.length;
  const nums = s.values.filter((v): v is number => typeof v === "number");
  const max = Math.max(1, ...nums.map(Math.abs));
  const cellW = n > 24 ? 26 : 36;
  return (
    <div>
      <Label text={s.label} />
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col">
          {s.bars && (
            <div className="flex items-end" style={{ height: 90 }}>
              {s.values.map((v, i) => (
                <div key={i} className="flex justify-center" style={{ width: cellW + (s.arrows ? 18 : 0) }}>
                  {typeof v === "number" && (
                    <div
                      className="w-[70%] rounded-t-sm transition-all duration-200"
                      style={{ height: `${Math.max(2, (Math.abs(v) / max) * 86)}px`, background: s.tones?.[i] ? fill(s.tones[i]) : "var(--t-gray)" }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="flex">
            {s.values.map((v, i) => {
              const t = s.tones?.[i];
              return (
                <div key={i} className="flex items-center">
                  <div
                    className="math flex items-center justify-center border border-line text-sm transition-colors duration-200"
                    style={{
                      width: cellW,
                      height: 34,
                      background: v === null ? "transparent" : fill(t),
                      color: ink(t),
                      borderStyle: v === null ? "dashed" : "solid",
                      marginLeft: i && !s.arrows ? -1 : 0,
                    }}
                  >
                    {v === null ? "" : v}
                  </div>
                  {s.arrows && i < n - 1 && <span className="w-[18px] text-center text-muted">→</span>}
                </div>
              );
            })}
            {s.arrows && <span className="ml-1 self-center text-xs text-muted">NIL</span>}
            {n === 0 && <div className="math flex h-[34px] items-center text-sm text-muted">∅ (empty)</div>}
          </div>
          {!s.hideIndex && n > 0 && (
            <div className="flex">
              {s.values.map((_, i) => (
                <div key={i} className="math text-center text-[10px] text-muted" style={{ width: cellW + (s.arrows ? 18 : 0) }}>
                  {i + base}
                </div>
              ))}
            </div>
          )}
          {s.pointers && s.pointers.length > 0 && (
            <div className="relative" style={{ height: 18 * maxStack(s.pointers) }}>
              {stackPointers(s.pointers).map((p, k) => (
                <div
                  key={k}
                  className="math absolute text-center text-xs font-semibold text-accent"
                  style={{ left: p.at * (cellW + (s.arrows ? 18 : 0)), width: cellW, top: p.row * 16 }}
                >
                  ↑{p.label}
                </div>
              ))}
            </div>
          )}
          {s.ranges && s.ranges.length > 0 && (
            <div className="relative mt-1" style={{ height: 17 * s.ranges.length }}>
              {s.ranges.map((r, k) => {
                const step = cellW + (s.arrows ? 18 : 0);
                const left = r.from * step + 2;
                const width = Math.max(4, (r.to - r.from + 1) * step - 4);
                const fits = !r.label || r.label.length * 6 + 8 <= width;
                const rightSide = r.from < n / 2;
                return (
                  <div key={k}>
                    <div
                      className="absolute flex h-3.5 items-center justify-center overflow-hidden whitespace-nowrap rounded-sm text-[10px] font-medium"
                      style={{ left, width, top: k * 17, background: fill(r.tone), color: ink(r.tone) }}
                    >
                      {fits ? r.label : ""}
                    </div>
                    {!fits && (
                      <div
                        className="absolute whitespace-nowrap text-[10px] font-medium leading-[14px] text-ink"
                        style={rightSide ? { left: left + width + 4, top: k * 17 } : { right: `calc(100% - ${left - 4}px)`, top: k * 17 }}
                      >
                        {r.label}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function stackPointers(ps: { at: number; label: string }[]) {
  const rows = new Map<number, number>();
  return ps.map((p) => {
    const row = rows.get(p.at) ?? 0;
    rows.set(p.at, row + 1);
    return { ...p, row };
  });
}
function maxStack(ps: { at: number }[]) {
  const c = new Map<number, number>();
  for (const p of ps) c.set(p.at, (c.get(p.at) ?? 0) + 1);
  return Math.max(1, ...c.values());
}

// ───────────── tree ─────────────

const LEVEL_H = 62;

function TreeView({ s }: { s: TreeScene }) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const pos = new Map<string, { x: number; y: number }>();
  let slot = 0;
  let maxDepth = 0;
  const widthOf = (id: string) => Math.max(30, (byId.get(id)?.label.length ?? 1) * 7.6 + 14);
  const slotW = Math.max(40, ...s.nodes.map((n) => widthOf(n.id) + 8));

  const placeBinary = (id: string | null, depth: number) => {
    if (!id || !byId.has(id)) return;
    const n = byId.get(id)!;
    placeBinary(n.children[0] ?? null, depth + 1);
    pos.set(id, { x: slot++, y: depth });
    maxDepth = Math.max(maxDepth, depth);
    placeBinary(n.children[1] ?? null, depth + 1);
  };
  const placeGeneral = (id: string, depth: number): number => {
    const n = byId.get(id)!;
    maxDepth = Math.max(maxDepth, depth);
    const kids = n.children.filter((c): c is string => !!c && byId.has(c));
    if (kids.length === 0) {
      const x = slot++;
      pos.set(id, { x, y: depth });
      return x;
    }
    const xs = kids.map((k) => placeGeneral(k, depth + 1));
    const x = (xs[0] + xs[xs.length - 1]) / 2;
    pos.set(id, { x, y: depth });
    return x;
  };
  for (const r of s.roots) {
    if (s.binary) placeBinary(r, 0);
    else placeGeneral(r, 0);
    slot += 0.4;
  }
  const W = Math.max(1, slot) * slotW;
  const H = (maxDepth + 1) * LEVEL_H + 10;
  const px = (id: string) => pos.get(id)!.x * slotW + slotW / 2;
  const py = (id: string) => pos.get(id)!.y * LEVEL_H + 24;

  return (
    <div>
      <Label text={s.label} />
      {s.nodes.length === 0 ? (
        <div className="text-sm text-muted">∅ (empty tree)</div>
      ) : (
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: W, minWidth: Math.min(W, 280) }} className="block">
            {s.nodes.flatMap((n) =>
              n.children
                .filter((c): c is string => !!c && pos.has(c))
                .map((c) => {
                  const k = `${n.id}>${c}`;
                  const t = s.edgeTones?.[k];
                  const x1 = px(n.id), y1 = py(n.id), x2 = px(c), y2 = py(c);
                  return (
                    <g key={k}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={t ? fill(t) : "var(--edge)"} strokeWidth={t ? 3 : 1.5} />
                      {s.edgeLabels?.[k] && (
                        <text x={(x1 + x2) / 2 + (x2 < x1 ? -7 : 7)} y={(y1 + y2) / 2} fontSize={11} textAnchor="middle" fill="var(--muted)" className="math">
                          {s.edgeLabels[k]}
                        </text>
                      )}
                    </g>
                  );
                }),
            )}
            {s.nodes.filter((n) => pos.has(n.id)).map((n) => {
              const w = widthOf(n.id);
              return (
                <g key={n.id} style={{ transition: "transform 200ms" }}>
                  <rect x={px(n.id) - w / 2} y={py(n.id) - 14} width={w} height={28} rx={14} fill={fill(n.tone)} stroke="var(--edge)" strokeWidth={1.2} />
                  <text x={px(n.id)} y={py(n.id) + 4.5} fontSize={13} textAnchor="middle" fill={ink(n.tone)} className="math" fontWeight={600}>
                    {n.label}
                  </text>
                  {n.sub && (
                    <text x={px(n.id)} y={py(n.id) + 27} fontSize={10} textAnchor="middle" fill="var(--muted)" className="math">
                      {n.sub}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

// ───────────── graph ─────────────

const GW = 600, GH = 340, R = 17;

function GraphView({ s }: { s: GraphScene }) {
  const pos = new Map(s.nodes.map((n) => [n.id, { x: 34 + n.x * (GW - 68), y: 30 + n.y * (GH - 64) }]));
  const pairs = new Set(s.edges.map((e) => `${e.from}>${e.to}`));
  const tones = [...new Set(s.edges.map((e) => e.tone ?? "none"))];
  return (
    <div>
      <Label text={s.label} />
      <svg viewBox={`0 0 ${GW} ${GH}`} className="block w-full" style={{ maxHeight: 380 }}>
        <defs>
          {tones.map((t) => (
            <marker key={t} id={`arrow-${t}`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={t === "none" ? "var(--edge)" : fill(t)} />
            </marker>
          ))}
        </defs>
        {s.edges.map((e, i) => {
          const a = pos.get(e.from), b = pos.get(e.to);
          if (!a || !b) return null;
          const curved = s.directed && pairs.has(`${e.to}>${e.from}`);
          const dx = b.x - a.x, dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const bend = curved ? 22 : 0;
          const mx = (a.x + b.x) / 2 + nx * bend, my = (a.y + b.y) / 2 + ny * bend;
          // shorten ends to the circle boundary
          const sa = shorten(a, { x: mx, y: my }, R), sb = shorten(b, { x: mx, y: my }, R + (s.directed ? 2 : 0));
          const t = e.tone ?? "none";
          const color = t === "none" ? "var(--edge)" : fill(t);
          const width = t === "none" || t === "muted" ? 1.6 : 3.2;
          const lx = mx + nx * (curved ? 9 : 10), ly = my + ny * (curved ? 9 : 10);
          return (
            <g key={i} opacity={t === "muted" ? 0.45 : 1}>
              <path
                d={`M${sa.x},${sa.y} Q${mx},${my} ${sb.x},${sb.y}`}
                fill="none"
                stroke={color}
                strokeWidth={width}
                strokeDasharray={e.dashed ? "5 4" : undefined}
                markerEnd={s.directed ? `url(#arrow-${t})` : undefined}
              />
              {e.label && (
                <text
                  x={lx}
                  y={ly + 4}
                  fontSize={12}
                  textAnchor="middle"
                  className="math"
                  fill="var(--ink)"
                  stroke="var(--panel)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  fontWeight={t !== "none" && t !== "muted" ? 700 : 400}
                >
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {s.nodes.map((n) => {
          const p = pos.get(n.id)!;
          return (
            <g key={n.id}>
              <circle cx={p.x} cy={p.y} r={R} fill={fill(n.tone)} stroke={n.tone === "active" ? "var(--t-active)" : "var(--edge)"} strokeWidth={n.tone === "active" ? 3 : 1.5} style={{ transition: "fill 200ms" }} />
              <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={14} fontWeight={600} fill={ink(n.tone)} className="math">
                {n.label ?? n.id}
              </text>
              {n.sub && (
                <text x={p.x} y={p.y + R + 13} textAnchor="middle" fontSize={11} fill="var(--ink)" stroke="var(--panel)" strokeWidth={3} paintOrder="stroke" className="math">
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function shorten(from: { x: number; y: number }, toward: { x: number; y: number }, r: number) {
  const dx = toward.x - from.x, dy = toward.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: from.x + (dx / len) * r, y: from.y + (dy / len) * r };
}

// ───────────── table ─────────────

function TableView({ s }: { s: TableScene }) {
  const tone = new Map((s.tones ?? []).map((t) => [`${t.r},${t.c}`, t.tone]));
  return (
    <div>
      <Label text={s.label} />
      <div className="overflow-x-auto">
        <table className="math border-collapse text-sm">
          {s.colHeaders && (
            <thead>
              <tr>
                {s.rowHeaders && <th />}
                {s.colHeaders.map((h, i) => (
                  <th key={i} className="px-2 py-1 text-center text-xs font-medium text-muted">{h}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {s.cells.map((row, r) => (
              <tr key={r}>
                {s.rowHeaders && <th className="px-2 py-1 text-right text-xs font-medium text-muted">{s.rowHeaders[r]}</th>}
                {row.map((v, c) => {
                  const t = tone.get(`${r},${c}`);
                  return (
                    <td
                      key={c}
                      className="min-w-[34px] border border-line px-2 py-1 text-center transition-colors duration-200"
                      style={{ background: t ? fill(t) : undefined, color: t ? ink(t) : undefined }}
                    >
                      {v ?? ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────────── intervals ─────────────

function IntervalView({ s }: { s: IntervalScene }) {
  const max = Math.max(1, ...s.items.map((i) => i.end));
  const W = 600, rowH = 22, left = 44;
  const x = (v: number) => left + (v / max) * (W - left - 10);
  const H = s.items.length * rowH + 22;
  return (
    <div>
      <Label text={s.label} />
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" style={{ maxHeight: 420 }}>
        {Array.from({ length: max + 1 }, (_, t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={0} y2={H - 18} stroke="var(--line)" />
            {(max <= 20 || t % 2 === 0) && (
              <text x={x(t)} y={H - 5} fontSize={10} textAnchor="middle" fill="var(--muted)" className="math">{t}</text>
            )}
          </g>
        ))}
        {s.items.map((it, i) => (
          <g key={i}>
            <text x={left - 6} y={i * rowH + 15} fontSize={11} textAnchor="end" fill="var(--muted)" className="math">{it.label}</text>
            <rect x={x(it.start)} y={i * rowH + 4} width={Math.max(2, x(it.end) - x(it.start))} height={rowH - 8} rx={4} fill={it.tone ? fill(it.tone) : "var(--t-gray)"} opacity={it.tone === "muted" ? 0.5 : 1} />
          </g>
        ))}
      </svg>
    </div>
  );
}
