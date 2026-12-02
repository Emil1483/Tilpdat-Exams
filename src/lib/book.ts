// Where each algorithm is covered in CLRS, 4th edition.
// Page numbers are PDF page numbers in public/clrs.pdf (book page + 22), not printed page numbers.

export const BOOK_FILE = "/clrs.pdf";

export interface BookRef {
  label: string;
  page: number;
}

export const bookUrl = (page: number) => `${BOOK_FILE}#page=${page}`;

export const BOOK: Record<string, BookRef[]> = {
  // Lecture 1
  "asymptotic-notation": [
    { label: "3.1 O-, Ω- and Θ-notation", page: 72 },
    { label: "3.2 Formal definitions", page: 75 },
  ],
  "insertion-sort": [
    { label: "2.1 Insertion sort", page: 39 },
    { label: "2.2 Analyzing algorithms", page: 47 },
  ],

  // Lecture 2a
  "hash-chaining": [{ label: "11.2 Hash tables", page: 297 }],
  "dynamic-array": [{ label: "16.4 Dynamic tables", page: 482 }],
  "linked-list": [{ label: "10.2 Linked lists", page: 280 }],

  // Lecture 3
  bisect: [{ label: "Exercise 2.3-6 (binary search)", page: 66 }],
  merge: [{ label: "2.3.1 The divide-and-conquer method", page: 56 }],
  "merge-sort": [{ label: "2.3 Designing algorithms", page: 56 }],
  partition: [{ label: "7.1 Description of quicksort", page: 205 }],
  quicksort: [
    { label: "7.1 Description of quicksort", page: 205 },
    { label: "7.2 Performance of quicksort", page: 209 },
  ],
  "randomized-quicksort": [
    { label: "7.3 Randomized quicksort", page: 213 },
    { label: "7.4 Analysis of quicksort", page: 215 },
  ],
  recurrences: [
    { label: "4.3 Substitution method", page: 112 },
    { label: "4.4 Recursion-tree method", page: 117 },
    { label: "4.5 Master method", page: 123 },
  ],

  // Lecture 4
  "comparison-lower-bound": [{ label: "8.1 Lower bounds for sorting", page: 227 }],
  "counting-sort": [{ label: "8.2 Counting sort", page: 230 }],
  "radix-sort": [{ label: "8.3 Radix sort", page: 233 }],
  "bucket-sort": [{ label: "8.4 Bucket sort", page: 237 }],
  "randomized-select": [{ label: "9.2 Selection in expected linear time", page: 252 }],
  select: [{ label: "9.3 Selection in worst-case linear time", page: 258 }],

  // Lecture 5
  "max-heapify": [{ label: "6.2 Maintaining the heap property", page: 186 }],
  "build-max-heap": [{ label: "6.3 Building a heap", page: 189 }],
  "heap-by-inserts": [{ label: "Problem 6-1", page: 200 }],
  heapsort: [{ label: "6.4 The heapsort algorithm", page: 192 }],
  "heap-ops": [{ label: "6.5 Priority queues", page: 194 }],
  "bst-ops": [
    { label: "12.2 Querying a BST", page: 338 },
    { label: "12.3 Insertion and deletion", page: 343 },
  ],
  "inorder-tree-walk": [{ label: "12.1 What is a binary search tree?", page: 334 }],
  "bst-height": [
    { label: "12 Binary search trees (intro)", page: 334 },
    { label: "Problem 12-3 (randomly built BSTs)", page: 350 },
  ],

  // Lecture 6
  "cut-rod": [{ label: "14.1 Rod cutting", page: 385 }],
  "dp-cut-rod": [{ label: "14.1 Memoized and bottom-up rod cutting", page: 390 }],
  lcs: [{ label: "14.4 Longest common subsequence", page: 415 }],
  knapsack: [{ label: "15.2 0-1 vs. fractional knapsack", page: 451 }],

  // Lecture 7
  "activity-selector": [{ label: "15.1 Activity selection", page: 440 }],
  "fractional-knapsack": [{ label: "15.2 Elements of the greedy strategy", page: 451 }],
  huffman: [{ label: "15.3 Huffman codes", page: 453 }],

  // Lecture 8
  "graph-repr": [{ label: "20.1 Representations of graphs", page: 571 }],
  bfs: [{ label: "20.2 Breadth-first search", page: 576 }],
  "print-path": [{ label: "20.2 PRINT-PATH", page: 584 }],
  dfs: [{ label: "20.3 Depth-first search", page: 585 }],
  "topological-sort": [{ label: "20.4 Topological sort", page: 595 }],
  scc: [{ label: "20.5 Strongly connected components", page: 598 }],

  // Lecture 9
  "disjoint-set": [{ label: "19.3 Disjoint-set forests", page: 549 }],
  kruskal: [
    { label: "21.1 Growing an MST", page: 608 },
    { label: "21.2 Kruskal's algorithm", page: 614 },
  ],
  prim: [
    { label: "21.1 Growing an MST", page: 608 },
    { label: "21.2 Prim's algorithm", page: 616 },
  ],

  // Lecture 10
  relax: [{ label: "22 Initialization and relaxation", page: 631 }],
  "bellman-ford": [{ label: "22.1 Bellman-Ford", page: 634 }],
  "dag-sp": [{ label: "22.2 Shortest paths in DAGs", page: 638 }],
  dijkstra: [{ label: "22.3 Dijkstra's algorithm", page: 642 }],

  // Lecture 11
  "floyd-warshall": [{ label: "23.2 Floyd-Warshall", page: 677 }],
  "transitive-closure": [{ label: "23.2 Transitive closure", page: 681 }],
  "apsp-repeated": [{ label: "23 All-pairs shortest paths (intro)", page: 668 }],

  // Lecture 12
  "ford-fulkerson": [
    { label: "24.1 Flow networks", page: 693 },
    { label: "24.2 Ford-Fulkerson", page: 698 },
  ],
  "edmonds-karp": [{ label: "24.2 Edmonds-Karp", page: 711 }],
  "bipartite-matching": [{ label: "24.3 Maximum bipartite matching", page: 715 }],
};
