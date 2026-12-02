"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { mulberry32, Rec, type Frame, type VizDef } from "./core";
import { CodeView, DebugPanel, visibleCalls } from "./Debug";
import { SceneView } from "./SceneView";

const SPEEDS = [0.5, 1, 2, 4, 8];

export function Player({ def, initialText, compact = false }: { def: VizDef; initialText?: string; compact?: boolean }) {
  const [input, setInput] = useState<unknown>(() => initialInput(def, initialText));
  const [text, setText] = useState(() => def.format(input));
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(def.size?.default ?? 8);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const seed = useRef(1);

  const trace = useMemo(() => {
    const rec = new Rec(true);
    let err: string | null = null;
    try {
      def.run(input, rec);
    } catch (e) {
      err = e instanceof Error ? e.message : String(e);
    }
    return { frames: rec.frames, truncated: rec.truncated, err, counters: rec.counters };
  }, [def, input]);

  const frames = trace.frames;
  const last = Math.max(0, frames.length - 1);
  const i = Math.min(idx, last);
  const frame = frames[i];
  const [selCall, setSelCall] = useState<{ step: number; k: number } | null>(null);
  const calls = visibleCalls(frame);
  const selected = selCall && selCall.step === i && selCall.k < calls.length ? selCall.k : calls.length - 1;
  const scopeVars = calls[selected]?.vars ?? {};

  // Reserve the height of the tallest frame so the layout doesn't jump while stepping.
  const sample = useMemo(() => pickSample(frames), [frames]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [stageH, setStageH] = useState(0);
  const [seenH, setSeenH] = useState(0);
  const [measuring, setMeasuring] = useState(true);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    // New run: measure again from scratch.
    /* eslint-disable react-hooks/set-state-in-effect -- reset layout measurements when the trace changes */
    setSeenH(0);
    setStageH(0);
    setMeasuring(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [frames]);

  useLayoutEffect(() => {
    if (!measuring || !measureRef.current) return;
    let h = 0;
    for (const c of Array.from(measureRef.current.children)) h = Math.max(h, (c as HTMLElement).offsetHeight);
     
    setStageH(h);
    setMeasuring(false);
  }, [measuring, sample, width]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      setWidth((old) => {
        if (old && Math.abs(old - w) > 2) {
          setSeenH(0);
          setMeasuring(true);
        }
        return w;
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = liveRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const child = el.firstElementChild as HTMLElement | null;
      if (child) setSeenH((h) => Math.max(h, child.offsetHeight));
    });
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [frame]);

  const isPlaying = playing && i < last;
  useEffect(() => {
    if (!isPlaying) return;
    const t = setTimeout(() => {
      setIdx(i + 1);
      if (i + 1 >= last) setPlaying(false);
    }, 700 / speed);
    return () => clearTimeout(t);
  }, [isPlaying, i, last, speed]);

  const load = (next: unknown) => {
    setInput(next);
    setText(def.format(next));
    setError(null);
    setIdx(0);
    setPlaying(false);
  };

  const apply = () => {
    try {
      const parsed = def.parse(text);
      setInput(parsed);
      setError(null);
      setIdx(0);
      setPlaying(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "TEXTAREA" || (e.target as HTMLElement).tagName === "INPUT") return;
    const map: Record<string, () => void> = {
      ArrowRight: () => setIdx(Math.min(last, i + 1)),
      ArrowLeft: () => setIdx(Math.max(0, i - 1)),
      Home: () => setIdx(0),
      End: () => setIdx(last),
      " ": () => (i >= last ? (setIdx(0), setPlaying(true)) : setPlaying(!isPlaying)),
    };
    if (map[e.key]) {
      e.preventDefault();
      e.stopPropagation();
      map[e.key]();
    }
  };

  const codePanel = (
    <CodeView
      code={def.code}
      signature={def.signature}
      inputLine={def.describe ? safeDescribe(def, input) : undefined}
      activeLine={frame?.line ?? null}
      vars={scopeVars}
    />
  );

  const inputPanel = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {def.presets.map((p) => (
          <button
            key={p.label}
            onClick={() => load(p.make(n, mulberry32(seed.current++ * 7919 + Date.now())))}
            className="rounded-md border border-line px-2.5 py-1 text-xs hover:bg-panel-2"
          >
            {p.label}
          </button>
        ))}
      </div>
      {def.size && (
        <label className="flex items-center gap-2 text-xs text-muted">
          {def.size.label ?? "n"} = <span className="math w-6 text-ink">{n}</span>
          <input
            type="range"
            min={def.size.min}
            max={def.size.max}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="flex-1 accent-[var(--accent)]"
          />
          <span className="text-[11px]">(used by the buttons above)</span>
        </label>
      )}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) apply();
          e.stopPropagation();
        }}
        spellCheck={false}
        rows={Math.min(10, Math.max(3, text.split("\n").length + 1))}
        className="math w-full rounded-lg border border-line bg-panel-2 p-2 text-[13px] outline-none focus:border-accent"
      />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted">{def.inputHelp}</p>
        <button onClick={apply} className="shrink-0 rounded-md bg-accent px-3 py-1 text-xs font-medium text-accent-ink hover:opacity-90">
          Run (Ctrl+Enter)
        </button>
      </div>
      {error && <p className="rounded-md bg-bad-soft px-2 py-1 text-xs text-bad">{error}</p>}
    </div>
  );

  return (
    <div
      tabIndex={0}
      onKeyDown={onKey}
      className="rounded-xl border border-line bg-panel outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <div className="border-b border-line p-4">
        {compact ? (
          <details>
            <summary className="cursor-pointer text-sm font-medium">Change input</summary>
            <div className="mt-2">{inputPanel}</div>
          </details>
        ) : (
          <>
            <div className="mb-2 text-sm font-medium">Input</div>
            {inputPanel}
          </>
        )}
      </div>
      <div className={`grid ${compact ? "md:grid-cols-[minmax(0,1fr)_15rem]" : "lg:grid-cols-[minmax(0,1fr)_17rem]"}`}>
      <div ref={wrapRef} className="relative flex min-w-0 flex-col">
        <div ref={liveRef} className="flex flex-1 flex-col" style={{ minHeight: Math.max(stageH, seenH) }}>
          {trace.err ? (
            <p className="p-4 text-sm text-bad">{trace.err}</p>
          ) : frame ? (
            <Stage frame={frame} def={def} index={i} total={frames.length} truncated={trace.truncated} totals={i === last ? trace.counters : null} />
          ) : (
            <p className="p-4 text-sm text-muted">No steps.</p>
          )}
        </div>
        {measuring && (
          <div ref={measureRef} aria-hidden className="pointer-events-none invisible absolute inset-x-0 top-0">
            {sample.map((k) => (
              <div key={k} className="absolute inset-x-0 top-0">
                <Stage frame={frames[k]} def={def} index={k} total={frames.length} truncated={trace.truncated} totals={k === last ? trace.counters : null} />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={`relative h-64 border-t border-line ${compact ? "md:h-auto md:min-h-[19rem] md:border-l md:border-t-0" : "lg:h-auto lg:min-h-[20rem] lg:border-l lg:border-t-0"}`}>
        <div className="absolute inset-0">
          <DebugPanel frame={frame} prev={frames[i - 1]} selected={selected} onSelect={(k) => setSelCall({ step: i, k })} />
        </div>
      </div>
      </div>

      <div className="border-t border-line px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Btn title="First step (Home)" onClick={() => setIdx(0)}>⏮</Btn>
          <Btn title="Previous step (←)" onClick={() => setIdx(Math.max(0, i - 1))}>◀</Btn>
          <button
            onClick={() => (i >= last ? (setIdx(0), setPlaying(true)) : setPlaying(!isPlaying))}
            className="w-20 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-ink hover:opacity-90"
            title="Play / pause (Space)"
          >
            {isPlaying ? "Pause" : i >= last && last > 0 ? "Replay" : "Play"}
          </button>
          <Btn title="Next step (→)" onClick={() => setIdx(Math.min(last, i + 1))}>▶</Btn>
          <Btn title="Last step (End)" onClick={() => setIdx(last)}>⏭</Btn>
          <input
            type="range"
            min={0}
            max={last}
            value={i}
            onChange={(e) => {
              setIdx(Number(e.target.value));
              setPlaying(false);
            }}
            className="mx-2 min-w-0 flex-1 accent-[var(--accent)]"
            aria-label="Step"
          />
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded-md border border-line bg-panel px-1 py-1 text-xs"
            aria-label="Speed"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>{s}×</option>
            ))}
          </select>
        </div>
        {trace.truncated && (
          <p className="mt-2 text-xs text-muted">Only the first {frames.length} steps are animated for an input this large; the counters show the full run.</p>
        )}
      </div>

      <div className="border-t border-line p-4">
        {compact ? (
          <details open>
            <summary className="cursor-pointer text-sm font-medium">Pseudocode</summary>
            <div className="mt-2">{codePanel}</div>
          </details>
        ) : (
          <>
            <div className="mb-2 text-sm font-medium">Pseudocode</div>
            {codePanel}
          </>
        )}
      </div>
      <p className="px-4 pb-3 text-[11px] text-muted">Click the player, then use ← → to step and Space to play or pause. Hover over a variable in the pseudocode to see its value; click a call in the call stack to inspect its locals.</p>
    </div>
  );
}

function Btn({ children, onClick, title }: { children: React.ReactNode; onClick: () => void; title: string }) {
  return (
    <button onClick={onClick} title={title} className="rounded-md border border-line px-2 py-1 text-sm hover:bg-panel-2">
      {children}
    </button>
  );
}

function initialInput(def: VizDef, text?: string): unknown {
  if (text) {
    try {
      return def.parse(text);
    } catch {}
  }
  return def.presets[0].make(def.size?.default ?? 8, mulberry32(12345));
}

/** Frames that are likely to be the tallest: biggest scenes, deepest stacks, longest messages, plus an even spread. */
function pickSample(frames: Frame[]): number[] {
  if (frames.length <= 60) return frames.map((_, k) => k);
  const picks = new Set<number>();
  const top = (score: (f: Frame) => number, k: number) =>
    frames.map((f, idx) => [score(f), idx] as const).sort((a, b) => b[0] - a[0]).slice(0, k).forEach(([, idx]) => picks.add(idx));
  top((f) => JSON.stringify(f.scene).length, 15);
  top((f) => f.msg.length, 8);
  for (let k = 0; k < 25; k++) picks.add(Math.round((k / 24) * (frames.length - 1)));
  return [...picks];
}

function Stage({ frame, def, index, total, truncated, totals }: { frame: Frame; def: VizDef; index: number; total: number; truncated: boolean; totals: Record<string, number> | null }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 overflow-hidden p-4">
        <SceneView scene={frame.scene} />
      </div>
      <div className="space-y-2 border-t border-line px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm">{frame.msg}</p>
          <span className="math shrink-0 text-xs text-muted">{index + 1}/{total}{truncated && "+"}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {def.counters.map((c, k) => (
            <span key={c.key} className={`rounded-full px-2 py-0.5 text-xs ${k === 0 ? "bg-accent text-accent-ink" : "bg-panel-2 text-muted"}`}>
              {c.label}: <b className="math">{frame.counters[c.key] ?? 0}</b>
              {totals && truncated && <> (total {totals[c.key] ?? 0})</>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function safeDescribe(def: VizDef, input: unknown) {
  try {
    return def.describe!(input);
  } catch {
    return "";
  }
}
