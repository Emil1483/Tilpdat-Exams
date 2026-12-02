"use client";

import { useEffect, useState } from "react";
import { mulberry32, Rec, type CurveName, type VizDef } from "./core";

const CURVES: Record<CurveName, { label: string; f: (n: number) => number }> = {
  "1": { label: "1", f: () => 1 },
  lgn: { label: "lg n", f: (n) => Math.log2(Math.max(2, n)) },
  n: { label: "n", f: (n) => n },
  nlgn: { label: "n lg n", f: (n) => n * Math.log2(Math.max(2, n)) },
  n2: { label: "n²", f: (n) => n * n },
  n3: { label: "n³", f: (n) => n ** 3 },
  "2n": { label: "2ⁿ", f: (n) => 2 ** n },
};

const COLORS = ["var(--t-active)", "var(--t-swap)", "var(--t-good)", "var(--t-pivot)"];

interface Series { label: string; pts: { x: number; y: number }[] }

const W = 640, H = 280, PAD = { l: 56, r: 64, t: 14, b: 34 };

export function GrowthChart({ def }: { def: VizDef }) {
  const m = def.measure;
  const [data, setData] = useState<Series[] | null>(null);

  useEffect(() => {
    if (!m) return;
    // Measurement runs after paint so the page appears first.
    const id = setTimeout(() => {
      const counter = m.counter ?? def.counters[0].key;
      const series = m.families.map((fam, fi) => ({
        label: fam.label,
        pts: m.sizes.map((n) => {
          const input = fam.make(n, mulberry32(1000 + fi * 97 + n));
          const rec = new Rec(false);
          try { def.run(input, rec); } catch { /* ignore */ }
          return { x: m.x ? m.x(input) : n, y: rec.counters[counter] ?? 0 };
        }),
      }));
      setData(series);
    }, 30);
    return () => clearTimeout(id);
  }, [def, m]);

  if (!m) return null;
  if (!data) return <div className="h-64 animate-pulse rounded-lg bg-panel-2" />;

  const xs = data.flatMap((s) => s.pts.map((p) => p.x));
  const ys = data.flatMap((s) => s.pts.map((p) => p.y));
  const xMax = Math.max(...xs), yMax = Math.max(1, ...ys);
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const px = (x: number) => PAD.l + (x / xMax) * iw;
  const py = (y: number) => PAD.t + ih - Math.min(1.05, y / yMax) * ih;
  // Scale each reference curve so that it passes through the highest measured point at the largest x.
  const top = data.map((s) => s.pts[s.pts.length - 1]).reduce((a, b) => (b.y > a.y ? b : a));
  const curves = m.curves.map((c) => {
    const k = top.y / CURVES[c].f(top.x);
    const steps = 60;
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const x = Math.max(xs.length ? Math.min(...xs) : 1, (xMax * i) / steps);
      return { x, y: k * CURVES[c].f(x) };
    }).filter((p) => p.y <= yMax * 1.05);
    return { c, pts };
  });
  const fmt = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}k` : String(Math.round(v)));
  const counterLabel = def.counters.find((c) => c.key === (m.counter ?? def.counters[0].key))?.label ?? "";

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={py(t * yMax)} y2={py(t * yMax)} stroke="var(--line)" />
            <text x={PAD.l - 6} y={py(t * yMax) + 4} fontSize={10} textAnchor="end" fill="var(--muted)">{fmt(t * yMax)}</text>
          </g>
        ))}
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={px(t * xMax)} y={H - 16} fontSize={10} textAnchor="middle" fill="var(--muted)">{fmt(t * xMax)}</text>
        ))}
        <text x={PAD.l + iw / 2} y={H - 3} fontSize={11} textAnchor="middle" fill="var(--muted)">{m.xLabel ?? "n"}</text>
        {curves.map(({ c, pts }) => (
          <g key={c}>
            <path d={pts.map((p, i) => `${i ? "L" : "M"}${px(p.x)},${py(p.y)}`).join(" ")} fill="none" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1.2} />
            {pts.length > 0 && (
              <text x={px(pts[pts.length - 1].x) + 4} y={py(pts[pts.length - 1].y) + 4} fontSize={11} fill="var(--muted)" className="math">{CURVES[c].label}</text>
            )}
          </g>
        ))}
        {data.map((s, si) => (
          <g key={s.label}>
            <path d={s.pts.map((p, i) => `${i ? "L" : "M"}${px(p.x)},${py(p.y)}`).join(" ")} fill="none" stroke={COLORS[si % COLORS.length]} strokeWidth={2.5} />
            {s.pts.map((p, i) => (
              <circle key={i} cx={px(p.x)} cy={py(p.y)} r={3.5} fill={COLORS[si % COLORS.length]}>
                <title>{`${s.label}: ${m.xLabel ?? "n"} = ${p.x}, ${counterLabel} = ${p.y}`}</title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {data.map((s, si) => (
          <span key={s.label} className="flex items-center gap-1.5">
            <span className="inline-block h-1 w-4 rounded" style={{ background: COLORS[si % COLORS.length] }} /> {s.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5"><span className="inline-block w-4 border-t border-dashed border-muted" /> reference curves, scaled to the top point</span>
      </div>
      <p className="mt-2 text-xs text-muted">
        y = {counterLabel}, measured by running the same code as the animation{m.note ? `. ${m.note}` : "."}
      </p>
    </div>
  );
}
