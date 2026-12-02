"use client";

import { useState } from "react";
import type { SessionRecord } from "@/lib/srs";

const W = 640;
const H = 200;
const PAD = { l: 36, r: 12, t: 12, b: 24 };

export function ProgressChart({ sessions }: { sessions: SessionRecord[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (sessions.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-line text-sm text-muted">
        Your progress over time appears here after your first session.
      </div>
    );
  }
  const pts = sessions.slice(-60);
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
  const y = (v: number) => PAD.t + (1 - v) * ih;
  const line = (f: (s: SessionRecord) => number) => pts.map((s, i) => `${i ? "L" : "M"}${x(i)},${y(f(s))}`).join(" ");
  const acc = (s: SessionRecord) => (s.asked ? s.correct / s.asked : 0);
  const h = hover !== null ? pts[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = pts.length === 1 ? 0 : Math.round(((px - PAD.l) / iw) * (pts.length - 1));
          setHover(Math.max(0, Math.min(pts.length - 1, i)));
        }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
            <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" fontSize={10} fill="var(--muted)">
              {v * 100}%
            </text>
          </g>
        ))}
        <path d={line(acc)} fill="none" stroke="var(--learn)" strokeWidth={1.5} strokeDasharray="4 3" />
        <path d={line((s) => s.mastery)} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" />
        {pts.map((s, i) => (
          <circle key={i} cx={x(i)} cy={y(s.mastery)} r={hover === i ? 4.5 : 2.5} fill="var(--accent)" />
        ))}
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--muted)" strokeWidth={1} opacity={0.4} />
        )}
        <text x={PAD.l} y={H - 6} fontSize={10} fill="var(--muted)">
          {new Date(pts[0].t).toLocaleDateString()}
        </text>
        <text x={W - PAD.r} y={H - 6} fontSize={10} textAnchor="end" fill="var(--muted)">
          {new Date(pts[pts.length - 1].t).toLocaleDateString()}
        </text>
      </svg>
      <div className="mt-1 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-accent" /> Mastery score</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 border-t border-dashed border-learn" /> Session accuracy</span>
      </div>
      {h && (
        <div className="pointer-events-none absolute right-2 top-2 rounded-md border border-line bg-panel px-3 py-2 text-xs shadow-sm">
          <div className="font-medium">{new Date(h.t).toLocaleString()}</div>
          <div>Mastery score: {Math.round(h.mastery * 100)}% ({h.mastered} mastered)</div>
          <div>Session: {h.correct}/{h.asked} correct</div>
        </div>
      )}
    </div>
  );
}
