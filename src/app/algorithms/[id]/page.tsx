import { Suspense } from "react";
import type { Metadata } from "next";
import { ALGORITHMS, ALGO_BY_ID } from "@/lib/data";
import { AlgorithmView } from "./AlgorithmView";

export function generateStaticParams() {
  return ALGORITHMS.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/algorithms/[id]">): Promise<Metadata> {
  const { id } = await params;
  const a = ALGO_BY_ID.get(id);
  return { title: a ? `${a.name} · Algdat Trainer` : "Algdat Trainer" };
}

export default function AlgorithmPage({ params }: PageProps<"/algorithms/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-panel" />}>
      <AlgorithmFromParams params={params} />
    </Suspense>
  );
}

async function AlgorithmFromParams({ params }: { params: PageProps<"/algorithms/[id]">["params"] }) {
  const { id } = await params;
  return <AlgorithmView id={id} />;
}
