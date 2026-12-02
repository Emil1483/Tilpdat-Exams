"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/algorithms", label: "Algorithms" },
  { href: "/practice", label: "Practice" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="border-b border-line bg-panel">
      <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3">
        <Link href="/" className="mr-3 flex items-center gap-2 font-semibold tracking-tight">
          <span className="math rounded bg-accent px-1.5 py-0.5 text-xs text-accent-ink">Θ(n)</span>
          <span className="hidden sm:inline">Algdat Trainer</span>
        </Link>
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${active ? "bg-panel-2 font-medium text-ink" : "text-muted hover:text-ink"}`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
