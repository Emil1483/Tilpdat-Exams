import { Suspense } from "react";
import { Practice } from "./Practice";
import type { Mode } from "@/lib/srs";
import type { Topic } from "@/lib/data";

type SP = PageProps<"/practice">["searchParams"];

export default function PracticePage({ searchParams }: PageProps<"/practice">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-panel" />}>
      <PracticeFromParams searchParams={searchParams} />
    </Suspense>
  );
}

const MODES: Mode[] = ["unmastered", "unseen", "weakest", "all"];
const TOPICS: Topic[] = ["time", "memory", "concept"];

async function PracticeFromParams({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const list = (v: string | undefined) => (v ? v.split(",").filter(Boolean) : null);
  const mode = one(sp.mode) as Mode | undefined;
  const topics = list(one(sp.t))?.filter((t): t is Topic => TOPICS.includes(t as Topic)) ?? null;
  return (
    <Practice
      key={JSON.stringify(sp)}
      initial={{
        lectures: list(one(sp.l)),
        algos: list(one(sp.a)),
        topics: topics && topics.length ? topics : null,
        mode: mode && MODES.includes(mode) ? mode : "unmastered",
      }}
      autoStart={one(sp.start) === "1"}
    />
  );
}
