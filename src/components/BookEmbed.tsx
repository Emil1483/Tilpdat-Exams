"use client";

import { useState } from "react";
import { BOOK, bookUrl } from "@/lib/book";

/** CLRS pages for an algorithm: a tab per section, the PDF embedded at that page, and a link to open it in a new tab. */
export function BookEmbed({ algoId, height = 720 }: { algoId: string; height?: number }) {
  const refs = BOOK[algoId];
  const [i, setI] = useState(0);
  if (!refs?.length) return null;
  const ref = refs[Math.min(i, refs.length - 1)];
  const url = bookUrl(ref.page);
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-wrap gap-1">
          {refs.map((r, k) => (
            <button
              key={r.label}
              onClick={() => setI(k)}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors ${k === i ? "bg-panel-2 font-medium text-ink" : "text-muted hover:text-ink"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <a href={url} target="_blank" rel="noreferrer" className="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs text-accent hover:bg-panel-2">
          Open in new tab ↗
        </a>
      </div>
      {/* key forces a reload: browsers ignore a changed #page on an already loaded PDF */}
      <iframe key={url} src={url} title={`CLRS: ${ref.label}`} className="block w-full bg-white" style={{ height }} />
    </div>
  );
}
