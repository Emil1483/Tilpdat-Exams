"use client";

import { useState } from "react";
import { fmtVal, type CallFrame, type Frame, type Val } from "./core";

// ───────────── shared helpers ─────────────

export function visibleCalls(frame: Frame | undefined): CallFrame[] {
  return (frame?.calls ?? []).filter((c) => c.name || Object.keys(c.vars).length);
}

function valueClass(v: Val) {
  if (v === null || v === undefined || typeof v === "boolean") return "text-[var(--t-pivot)]";
  if (typeof v === "number") return "text-[var(--t-active)]";
  if (Array.isArray(v)) return "text-ink";
  return "text-[var(--t-swap)]";
}

const ROW = "math flex items-baseline gap-1 whitespace-nowrap px-3 py-[1px] text-[12px] leading-5";

// ───────────── Variables + Call stack (VS Code style) ─────────────

export function DebugPanel({
  frame, prev, selected, onSelect,
}: {
  frame: Frame | undefined;
  prev: Frame | undefined;
  selected: number; // index into visibleCalls(frame)
  onSelect: (k: number) => void;
}) {
  const calls = visibleCalls(frame);
  const prevCalls = visibleCalls(prev);
  const cur = calls[selected];
  const before = prevCalls[selected]?.name === cur?.name ? prevCalls[selected] : undefined;

  return (
    <div className="flex h-full flex-col text-xs">
      <Section title="Variables">
        {!cur ? (
          <p className="px-3 py-1 text-muted">No active call.</p>
        ) : (
          <>
            <div className="px-3 pb-0.5 text-[11px] text-muted">
              Locals{cur.name ? <> — <span className="math">{cur.name}</span></> : null}
            </div>
            {Object.keys(cur.vars).length === 0 && <p className="px-3 text-muted">(none)</p>}
            {Object.entries(cur.vars).map(([name, v]) => {
              const changed = !!before && fmtVal(before.vars[name]) !== fmtVal(v);
              return (
                <div key={name} className={`${ROW} ${changed ? "bg-accent/15" : ""}`} title={changed ? `changed from ${fmtVal(before!.vars[name])}` : undefined}>
                  <span className="text-ink">{name}</span>
                  <span className="text-muted">:</span>
                  <span className={`${valueClass(v)} truncate`}>{fmtVal(v)}</span>
                  {changed && <span className="ml-auto pl-2 text-[10px] text-muted">changed</span>}
                </div>
              );
            })}
          </>
        )}
      </Section>
      <Section title={`Call stack${calls.length ? ` (${calls.length})` : ""}`} grow>
        {calls.length === 0 && <p className="px-3 py-1 text-muted">Empty.</p>}
        {[...calls].map((c, k) => ({ c, k })).reverse().map(({ c, k }) => (
          <button
            key={k}
            onClick={() => onSelect(k)}
            className={`${ROW} w-full text-left ${k === selected ? "bg-accent/20 text-ink" : "text-muted hover:bg-panel-2"}`}
          >
            <span className="w-3 shrink-0 text-accent">{k === calls.length - 1 ? "▸" : ""}</span>
            <span className="truncate" title={c.name}>{c.name || "(main)"}</span>
            {k === calls.length - 1 && frame?.line ? <span className="ml-auto pl-2 text-[10px] text-muted">line {frame.line}</span> : null}
          </button>
        ))}
      </Section>
    </div>
  );
}

function Section({ title, children, grow = false }: { title: string; children: React.ReactNode; grow?: boolean }) {
  return (
    <div className={`flex min-h-0 flex-col border-b border-line last:border-b-0 ${grow ? "flex-1" : "max-h-[60%]"}`}>
      <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted">{title}</div>
      <div className="min-h-0 flex-1 overflow-auto pb-2">{children}</div>
    </div>
  );
}

// ───────────── pseudocode with hover values ─────────────

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Split a pseudocode line into plain text and variable references (longest names first). */
function tokenize(line: string, names: string[]): (string | { name: string; text: string })[] {
  const usable = names.filter((n) => n.length > 0 && !/\s/.test(n)).sort((a, b) => b.length - a.length);
  if (!usable.length) return [line];
  const re = new RegExp(`(?<![\\w.'])(${usable.map(escapeRe).join("|")})(?![\\w'])`, "g");
  const out: (string | { name: string; text: string })[] = [];
  let last = 0;
  // Don't match inside "// comments".
  const comment = line.indexOf("//");
  for (const m of line.matchAll(re)) {
    if (comment >= 0 && m.index! >= comment) break;
    if (m.index! > last) out.push(line.slice(last, m.index));
    out.push({ name: m[1], text: m[1] });
    last = m.index! + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

export function CodeView({
  code, signature, inputLine, activeLine, vars,
}: {
  code: string[];
  signature?: string;
  inputLine?: string;
  activeLine: number | null;
  vars: Record<string, Val>;
}) {
  const [tip, setTip] = useState<{ x: number; y: number; name: string } | null>(null);
  const names = Object.keys(vars);

  const renderLine = (text: string) =>
    tokenize(text, names).map((t, k) =>
      typeof t === "string" ? (
        <span key={k}>{t}</span>
      ) : (
        <span
          key={k}
          className="cursor-help rounded-sm underline decoration-dotted decoration-1 underline-offset-2 hover:bg-accent/25"
          onMouseEnter={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setTip({ x: r.left, y: r.bottom + 4, name: t.name });
          }}
          onMouseLeave={() => setTip(null)}
        >
          {t.text}
        </span>
      ),
    );

  const inlineValues = (text: string) => {
    const used = [...new Set(tokenize(text, names).filter((t): t is { name: string; text: string } => typeof t !== "string").map((t) => t.name))];
    if (!used.length) return null;
    const txt = used.map((n) => `${n} = ${fmtVal(vars[n])}`).join(",  ");
    return <span className="ml-4 min-w-0 flex-1 truncate font-normal italic text-[var(--t-active)] opacity-80" title={txt}>{txt}</span>;
  };

  return (
    <>
      <ol className="math overflow-x-auto rounded-lg bg-panel-2 py-2 text-[13px] leading-6">
        {signature && (
          <li className="flex whitespace-pre pr-3 font-semibold text-ink">
            <span className="w-8 shrink-0" />
            <span className="border-l-2 border-transparent pl-2">{signature}</span>
          </li>
        )}
        {inputLine && (
          <li className="flex whitespace-pre-wrap pr-3 italic text-muted">
            <span className="w-8 shrink-0" />
            <span className="border-l-2 border-transparent pl-2">{"// input: " + inputLine}</span>
          </li>
        )}
        {code.map((l, k) => {
          const active = activeLine === k + 1;
          return (
            <li key={k} className={`flex whitespace-pre pr-3 ${active ? "bg-accent/20 font-semibold text-ink" : "text-muted"}`}>
              <span className="w-8 shrink-0 select-none pr-2 text-right text-[11px] opacity-60">{k + 1}</span>
              <span className={`shrink-0 border-l-2 pl-2 ${active ? "border-accent" : "border-transparent"}`}>{renderLine(l)}</span>
              {active && inlineValues(l)}
            </li>
          );
        })}
      </ol>
      {tip && (
        <div
          className="math pointer-events-none fixed z-50 max-w-sm rounded-md border border-line bg-panel px-2 py-1 text-xs shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          <span className="text-ink">{tip.name}</span>
          <span className="text-muted"> = </span>
          <span className={valueClass(vars[tip.name])}>{fmtVal(vars[tip.name])}</span>
        </div>
      )}
    </>
  );
}
