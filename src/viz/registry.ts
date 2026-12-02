import type { VizDef } from "./core";
import * as sorting from "./algos/sorting";
import * as linear from "./algos/linear";
import * as trees from "./algos/trees";
import * as dp from "./algos/dp";
import * as traversal from "./algos/traversal";
import * as paths from "./algos/paths";
import * as ds from "./algos/ds";

const ALL: VizDef[] = [
  sorting.insertionSort, sorting.mergeViz, sorting.mergeSort, sorting.partitionViz, sorting.quicksort,
  sorting.randomizedQuicksort, sorting.bisect, sorting.recurrenceTree, sorting.decisionTree,
  linear.countingSort, linear.radixSort, linear.bucketSort, linear.randomizedSelect, linear.select,
  trees.maxHeapify, trees.buildMaxHeap, trees.heapByInserts, trees.heapsort, trees.heapOps,
  trees.bstOps, trees.inorderWalk, trees.bstHeight,
  dp.cutRod, dp.dpCutRod, dp.lcs, dp.knapsack, dp.activitySelector, dp.fractionalKnapsack, dp.huffman,
  traversal.graphRepr, traversal.bfs, traversal.dfs, traversal.topologicalSort, traversal.scc,
  paths.disjointSet, paths.kruskal, paths.prim, paths.bellmanFord, paths.dagShortestPaths, paths.dijkstra,
  paths.floydWarshall, paths.transitiveClosure, paths.fordFulkerson, paths.edmondsKarp, paths.bipartiteMatching,
  ds.hashChaining, ds.dynamicArray, ds.linkedList,
];

export const VIZ = new Map(ALL.map((v) => [v.id, v]));

/** Algorithm id (from data.ts) → visualizer id, where they differ. */
const ALIAS: Record<string, string> = {
  "print-path": "bfs",
  relax: "bellman-ford",
  "apsp-repeated": "dijkstra",
};

export function vizFor(algoId: string): VizDef | undefined {
  return VIZ.get(ALIAS[algoId] ?? algoId);
}

const L = (...lines: string[]) => lines.join("\n");

const FACT_INPUT: Record<string, string> = {
  "insertion-sort:best": "1 2 3 4 5 6 7 8",
  "insertion-sort:worst": "8 7 6 5 4 3 2 1",
  "quicksort:sorted": "1 2 3 4 5 6 7 8",
  "quicksort:worst": "1 2 3 4 5 6 7 8",
  "quicksort:equal": "5 5 5 5 5 5 5 5",
  "quicksort:equal-random": "5 5 5 5 5 5 5 5",
  "randomized-quicksort:worst": L("5 5 5 5 5 5 5 5", "seed = 1"),
  "bisect:best": L("2 4 7 9 12 15 20", "v = 9"),
  "bisect:worst": L("2 4 7 9 12 15 20", "v = 21"),
  "bucket-sort:worst": "0.01 0.02 0.03 0.04 0.05 0.06 0.07 0.08",
  "bst-height:build-worst": "1 2 3 4 5 6 7 8 9 10",
  "bst-height:sorted": "1 2 3 4 5 6 7 8 9 10",
  "bst-ops:search-n": L("insert 1 2 3 4 5 6 7 8", "search 8"),
  "dynamic-array:additive": L("appends = 17", "growth = +4"),
  "hash-chaining:search-worst": L("m = 5", "insert 5 10 15 20 25 30", "search 5"),
  "dijkstra:negative": paths.G_DIJKSTRA_NEG,
  "floyd-warshall:negative": paths.G_NEGCYCLE,
  "floyd-warshall:detect": paths.G_NEGCYCLE,
  "bellman-ford:false": paths.G_NEGCYCLE,
  "disjoint-set:compression": L("compression = on", "rank = off", "make a b c d e f", "union a b", "union b c", "union c d", "union d e", "union e f", "find a"),
  "disjoint-set:rank": L("compression = off", "rank = on", "make a b c d e f g h", "union a b", "union c d", "union a c", "union e f", "union g h", "union e g", "union a e", "find b"),
  "radix-sort:trace": "011 110 001 100",
  "fractional-knapsack:calc": L("W = 20", "8 32", "12 30", "15 45"),
  "huffman:len": "a:8 b:4 c:2 d:4",
  "heap-by-inserts:worst": "1 2 3 4 5 6 7 8 9 10",
  "build-max-heap:min-to-max": "1 2 3 4 5 6 7 8 9 10",
};

/** Starting input for the visualizer shown with a specific question, if one fits better than the default. */
export function initialInputFor(factId: string, kind: string, algoId: string): string | undefined {
  if (FACT_INPUT[factId]) return FACT_INPUT[factId];
  if (algoId === "recurrences" && /^T\(n\)/.test(kind)) return L(kind, `n = ${/n[−-]/.test(kind) ? 8 : 16}`);
  return undefined;
}

export { traversal };
