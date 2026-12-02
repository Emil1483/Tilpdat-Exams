// Curriculum data for TDT4120 (2026), based on the pensumhefte lecture plan
// (algdat.idi.ntnu.no/pensumhefte.pdf) and CLRS 4th edition.

import { EXTRA_FACTS } from "./learn";

export type LectureId = string;

export interface Lecture {
  id: LectureId;
  no: string; // display number, e.g. "1", "2a"
  title: string; // Norwegian course title
  en: string; // English gloss
  clrs: string;
  support?: boolean; // støttelitteratur (not pensum)
}

export const LECTURES: Lecture[] = [
  { id: "1", no: "1", title: "Algoritmer og kompleksitet", en: "Algorithms and complexity", clrs: "Ch. 1, 2.1–2.2, 3.1–3.2" },
  { id: "2a", no: "2a", title: "Datastrukturer", en: "Data structures", clrs: "Ch. 10.1–10.2, 11–11.3.1, 16 (p. 460–463)", support: true },
  { id: "3", no: "3", title: "Splitt og hersk", en: "Divide and conquer", clrs: "Ch. 2.3, 4.3–4.5, 7, App. C–D" },
  { id: "4", no: "4", title: "Rangering i lineær tid", en: "Sorting & selection in linear time", clrs: "Ch. 8, 9" },
  { id: "5", no: "5", title: "Rotfaste trestrukturer", en: "Rooted trees: heaps & BSTs", clrs: "Ch. 6, 10.3, 12" },
  { id: "6", no: "6", title: "Dynamisk programmering", en: "Dynamic programming", clrs: "Ch. 14.1, 14.3–14.4, App. E" },
  { id: "7", no: "7", title: "Grådighet", en: "Greedy algorithms", clrs: "Ch. 15.1–15.3" },
  { id: "8", no: "8", title: "Traversering av grafer", en: "Graph traversal", clrs: "Ch. 20, App. F" },
  { id: "9", no: "9", title: "Minimale spenntrær", en: "Minimum spanning trees", clrs: "Ch. 19.1, 19.3, 21" },
  { id: "10", no: "10", title: "Korteste vei fra én til alle", en: "Single-source shortest paths", clrs: "Ch. 22.1–22.3" },
  { id: "11", no: "11", title: "Korteste vei fra alle til alle", en: "All-pairs shortest paths", clrs: "Ch. 23.2" },
  { id: "12", no: "12", title: "Maksimal flyt", en: "Maximum flow", clrs: "Ch. 24" },
];

export type Topic = "time" | "memory" | "concept";
export const TOPICS: { id: Topic; label: string }[] = [
  { id: "time", label: "Running time" },
  { id: "memory", label: "Memory" },
  { id: "concept", label: "Concepts" },
];

// Distractor pools. If the correct answer uses O(...) the pool is converted to O(...) too,
// so the notation itself never gives the answer away.
export const POOLS = {
  n: ["Θ(1)", "Θ(lg n)", "Θ(√n)", "Θ(n)", "Θ(n lg n)", "Θ(n²)", "Θ(n² lg n)", "Θ(n³)", "Θ(2ⁿ)", "Θ(n lg² n)"],
  graph: ["Θ(V)", "Θ(E)", "Θ(V + E)", "Θ(V²)", "Θ(V³)", "Θ(VE)", "Θ(E lg V)", "Θ(V lg V + E)", "Θ(VE²)", "Θ(V²E)", "Θ(V² lg V)", "Θ(E²)"],
  h: ["Θ(1)", "Θ(lg h)", "Θ(h)", "Θ(h lg h)", "Θ(h²)", "Θ(2ʰ)"],
  rec: ["Θ(1)", "Θ(lg n)", "Θ(n)", "Θ(n lg n)", "Θ(n²)", "Θ(n² lg n)", "Θ(n³)", "Θ(2ⁿ)", "Θ(n^lg 7)", "Θ(lg² n)"],
} as const;

export type PoolName = keyof typeof POOLS;

export interface FactInput {
  key: string; // unique within algorithm
  topic?: Topic; // default "time"
  kind: string; // e.g. "Worst case"
  answer: string;
  prompt?: string; // overrides generated question text
  pool?: PoolName; // default "n"
  options?: string[]; // explicit distractor list (replaces pool)
  extra?: string[]; // distractors that should always be shown (tricky ones)
  exclude?: string[]; // pool entries that would also be correct / ambiguous
  explain: string;
}

export interface AlgorithmInput {
  id: string;
  name: string;
  lecture: LectureId;
  ref: string;
  about: string;
  facts: FactInput[];
}

export interface Fact extends FactInput {
  id: string;
  topic: Topic;
  algoId: string;
  algoName: string;
  lecture: LectureId;
  question: string;
}

const W = "Worst case";
const B = "Best case";
const A = "Average case";
const E = "Expected";
const R = "Running time";

export const ALGORITHMS: AlgorithmInput[] = [
  // ───────────── Lecture 1 ─────────────
  {
    id: "asymptotic-notation", name: "Asymptotic notation", lecture: "1", ref: "CLRS 3.1–3.2",
    about: "O, Ω and Θ; counting loop iterations; best, average and worst case.",
    facts: [],
  },
  {
    id: "insertion-sort", name: "INSERTION-SORT", lecture: "1", ref: "CLRS 2.1–2.2",
    about: "Builds a sorted prefix by inserting A[i] into A[1:i−1], shifting larger elements right.",
    facts: [
      { key: "best", kind: B, answer: "Θ(n)", extra: ["Θ(n lg n)"], explain: "Already sorted input: the inner while loop test fails immediately each time, so each of the n−1 iterations is Θ(1)." },
      { key: "avg", kind: A, answer: "Θ(n²)", extra: ["Θ(n lg n)"], explain: "On average each element is shifted past about half of the sorted prefix: Σ i/2 = Θ(n²)." },
      { key: "worst", kind: W, answer: "Θ(n²)", extra: ["Θ(n lg n)"], explain: "Reverse-sorted input: element i is compared with all i−1 before it, Σ (i−1) = n(n−1)/2 = Θ(n²) (the handshake formula)." },
    ],
  },

  // ───────────── Lecture 2a (support literature) ─────────────
  {
    id: "hash-chaining", name: "Hash table (chaining)", lecture: "2a", ref: "CLRS 11.2",
    about: "Hash table with chaining; load factor α = n/m. Simple uniform hashing assumed for the average case.",
    facts: [
      { key: "search-avg", kind: "Average-case search", answer: "Θ(1 + α)", exclude: ["Θ(1)"], options: ["Θ(1 + α)", "Θ(lg n)", "Θ(n)", "Θ(α²)", "Θ(n/α)", "Θ(lg α)"], explain: "Under independent uniform hashing a search examines on average α elements of one list, plus Θ(1) to hash: Θ(1 + α). If m = Θ(n), this is O(1)." },
      { key: "search-worst", kind: "Worst-case search", answer: "Θ(n)", extra: ["Θ(1)"], explain: "All n keys may hash to the same slot, giving one list of length n." },
      { key: "insert", kind: "Worst-case insert", answer: "Θ(1)", extra: ["Θ(n)"], explain: "Insert at the head of the doubly linked list in slot h(k): O(1), assuming the key is not already present." },
    ],
  },
  {
    id: "dynamic-array", name: "Dynamic array (table doubling)", lecture: "2a", ref: "CLRS 16 (p. 460–463)",
    about: "Array that doubles its capacity when full, copying all elements into the new array.",
    facts: [
      { key: "amortized", kind: "Amortized append", answer: "Θ(1)", extra: ["Θ(lg n)", "Θ(n)"], explain: "Copies happen at sizes 1, 2, 4, …, so n appends cost n + (1 + 2 + … + n) < 3n in total: Θ(1) amortized per append." },
      { key: "worst", kind: "Worst-case single append", answer: "Θ(n)", extra: ["Θ(1)"], explain: "The append that triggers a resize must copy all n elements." },
    ],
  },
  {
    id: "linked-list", name: "Linked list", lecture: "2a", ref: "CLRS 10.2",
    about: "Doubly linked list with head pointer.",
    facts: [
      { key: "search", kind: "Worst-case LIST-SEARCH", answer: "Θ(n)", explain: "May have to walk through the whole list." },
      { key: "delete", kind: "LIST-DELETE given a pointer to the element", answer: "Θ(1)", extra: ["Θ(n)"], explain: "With a doubly linked list we only splice out x by updating prev/next pointers. (Deleting by key needs a search first: Θ(n).)" },
    ],
  },

  // ───────────── Lecture 3 ─────────────
  {
    id: "bisect", name: "BISECT (binary search)", lecture: "3", ref: "Pensumhefte app. D",
    about: "Recursive binary search in sorted A[p:r]; returns as soon as A[q] == v.",
    facts: [
      { key: "best", kind: B, answer: "Θ(1)", explain: "v is found at the first midpoint q, so BISECT returns immediately." },
      { key: "worst", kind: W, answer: "Θ(lg n)", extra: ["Θ(n)"], explain: "T(n) = T(n/2) + 1 ⇒ lg n + 1 halvings before the segment is empty or v is found." },
    ],
  },
  {
    id: "merge", name: "MERGE", lecture: "3", ref: "CLRS 2.3.1",
    about: "Merges sorted A[p:q] and A[q+1:r] into one sorted subarray.",
    facts: [
      { key: "rt", kind: R, answer: "Θ(n)", extra: ["Θ(n lg n)"], prompt: "What is the running time of MERGE on n = r − p + 1 elements?", explain: "Each element is copied out once and copied back once; constant work per element." },
    ],
  },
  {
    id: "merge-sort", name: "MERGE-SORT", lecture: "3", ref: "CLRS 2.3",
    about: "Split in half, sort each half recursively, MERGE the results.",
    facts: [
      { key: "best", kind: B, answer: "Θ(n lg n)", extra: ["Θ(n)"], explain: "The recursion structure doesn't depend on input: T(n) = 2T(n/2) + Θ(n) always." },
      { key: "worst", kind: W, answer: "Θ(n lg n)", extra: ["Θ(n²)"], explain: "T(n) = 2T(n/2) + Θ(n) ⇒ Θ(n lg n) (master theorem case 2, or lg n levels of Θ(n) work)." },
    ],
  },
  {
    id: "partition", name: "PARTITION", lecture: "3", ref: "CLRS 7.1",
    about: "Lomuto partition around pivot x = A[r].",
    facts: [
      { key: "rt", kind: R, answer: "Θ(n)", extra: ["Θ(lg n)", "Θ(n lg n)"], prompt: "What is the running time of PARTITION on a subarray of n elements?", explain: "One pass with j from p to r − 1, constant work per element." },
    ],
  },
  {
    id: "quicksort", name: "QUICKSORT", lecture: "3", ref: "CLRS 7",
    about: "Deterministic quicksort with the last element as pivot.",
    facts: [
      { key: "best", kind: B, answer: "Θ(n lg n)", extra: ["Θ(n)"], explain: "Balanced splits: T(n) = 2T(n/2) + Θ(n) = Θ(n lg n)." },
      { key: "avg", kind: A, answer: "Θ(n lg n)", extra: ["Θ(n²)"], explain: "Any constant-proportion split (even 9:1) gives depth O(lg n); averaged over all input permutations Θ(n lg n)." },
      { key: "worst", kind: W, answer: "Θ(n²)", extra: ["Θ(n lg n)"], explain: "Maximally unbalanced partitions (sizes n−1 and 0): T(n) = T(n−1) + Θ(n) = Θ(n²)." },
      { key: "sorted", kind: "Already sorted input", answer: "Θ(n²)", extra: ["Θ(n lg n)", "Θ(n)"], prompt: "What is the running time of QUICKSORT (pivot = last element) on an already sorted array?", explain: "The pivot is always the maximum, so every partition is n−1 : 0. This is the worst case." },
      { key: "equal", kind: "All elements equal", answer: "Θ(n²)", extra: ["Θ(n lg n)", "Θ(n)"], prompt: "What is the running time of QUICKSORT when all n elements have the same value?", explain: "With A[j] ≤ x every element goes to the low side, so PARTITION returns q = r every time (CLRS ex. 7.1-2)." },
    ],
  },
  {
    id: "randomized-quicksort", name: "RANDOMIZED-QUICKSORT", lecture: "3", ref: "CLRS 7.3–7.4",
    about: "Quicksort with a uniformly random pivot.",
    facts: [
      { key: "exp", kind: "Expected", answer: "Θ(n lg n)", extra: ["Θ(n)", "Θ(n²)"], prompt: "What is the expected running time of RANDOMIZED-QUICKSORT (on any input)?", explain: "Expected number of comparisons is O(n lg n) for every input, since bad pivots are unlikely (CLRS 7.4.2)." },
      { key: "worst", kind: W, answer: "Θ(n²)", extra: ["Θ(n lg n)"], explain: "Randomization doesn't remove the worst case; you can still be unlucky and pick the extreme element every time." },
    ],
  },
  {
    id: "recurrences", name: "Recurrences", lecture: "3", ref: "CLRS 4.3–4.5, App. C",
    about: "Solve with substitution, recursion trees, the master theorem, or iteration (pensumhefte app. C).",
    facts: [
      { key: "r1", kind: "T(n) = T(n/2) + Θ(1)", pool: "rec", answer: "Θ(lg n)", prompt: "Solve T(n) = T(n/2) + Θ(1).", explain: "a = 1, b = 2: n^log_b a = 1 = f(n) ⇒ case 2: Θ(lg n). (Binary search.)" },
      { key: "r2", kind: "T(n) = 2T(n/2) + Θ(n)", pool: "rec", answer: "Θ(n lg n)", prompt: "Solve T(n) = 2T(n/2) + Θ(n).", explain: "n^log₂2 = n = f(n) ⇒ master case 2: Θ(n lg n). (Merge sort.)" },
      { key: "r3", kind: "T(n) = T(n−1) + Θ(n)", pool: "rec", answer: "Θ(n²)", prompt: "Solve T(n) = T(n − 1) + Θ(n).", explain: "Iterating: n + (n−1) + … + 1 = Θ(n²). (Quicksort worst case, insertion sort.)" },
      { key: "r4", kind: "T(n) = T(n−1) + Θ(1)", pool: "rec", answer: "Θ(n)", prompt: "Solve T(n) = T(n − 1) + Θ(1).", explain: "n expansions of constant work each (pensumhefte app. C)." },
      { key: "r5", kind: "T(n) = 2T(n/2) + Θ(1)", pool: "rec", answer: "Θ(n)", prompt: "Solve T(n) = 2T(n/2) + Θ(1).", explain: "n^log₂2 = n dominates f(n) = 1 ⇒ master case 1: Θ(n). (E.g. recursive tree traversal / finding max by halving.)" },
      { key: "r6", kind: "T(n) = 4T(n/2) + Θ(n)", pool: "rec", answer: "Θ(n²)", prompt: "Solve T(n) = 4T(n/2) + Θ(n).", explain: "n^log₂4 = n² dominates f(n) = n ⇒ case 1: Θ(n²)." },
      { key: "r7", kind: "T(n) = 7T(n/2) + Θ(n²)", pool: "rec", answer: "Θ(n^lg 7)", prompt: "Solve T(n) = 7T(n/2) + Θ(n²).", explain: "n^log₂7 ≈ n^2.81 dominates n² ⇒ case 1: Θ(n^lg 7). (Strassen.)" },
      { key: "r8", kind: "T(n) = T(n/2) + Θ(n)", pool: "rec", answer: "Θ(n)", prompt: "Solve T(n) = T(n/2) + Θ(n).", explain: "f(n) = n dominates n^0 = 1 and regularity holds ⇒ case 3: Θ(n). Geometric series n + n/2 + n/4 + … < 2n." },
      { key: "r9", kind: "T(n) = 2T(n−1) + Θ(1)", pool: "rec", answer: "Θ(2ⁿ)", prompt: "Solve T(n) = 2T(n − 1) + Θ(1).", explain: "The recursion tree is a complete binary tree of height n: 2⁰ + 2¹ + … + 2ⁿ⁻¹ = 2ⁿ − 1 nodes. (Naive CUT-ROD / KNAPSACK.)" },
      { key: "r10", kind: "T(n) = 2T(n/2) + Θ(n²)", pool: "rec", answer: "Θ(n²)", prompt: "Solve T(n) = 2T(n/2) + Θ(n²).", explain: "f(n) = n² dominates n^log₂2 = n ⇒ case 3: Θ(n²)." },
      { key: "r11", kind: "T(n) = 2T(n/2) + Θ(n lg n)", pool: "rec", answer: "Θ(n lg² n)", options: ["Θ(n lg n)", "Θ(n lg² n)", "Θ(n²)", "Θ(n² lg n)", "Θ(n lg lg n)", "Θ(n)"], prompt: "Solve T(n) = 2T(n/2) + Θ(n lg n).", explain: "Extended case 2 (CLRS 4th ed.): f(n) = Θ(n^log_b a · lg^k n) with k = 1 ⇒ Θ(n lg^(k+1) n) = Θ(n lg² n)." },
    ],
  },

  // ───────────── Lecture 4 ─────────────
  {
    id: "comparison-lower-bound", name: "Comparison sorting (lower bound)", lecture: "4", ref: "CLRS 8.1",
    about: "Decision-tree argument: any comparison sort needs lg(n!) comparisons in the worst case.",
    facts: [
      { key: "lb", kind: "Worst-case lower bound", answer: "Ω(n lg n)", options: ["Ω(n)", "Ω(n lg n)", "Ω(n²)", "Ω(lg n)", "Ω(n lg lg n)", "Ω(√n lg n)"], prompt: "Any comparison sort must, in the worst case, use how many comparisons?", explain: "A decision tree with n! leaves has height ≥ lg(n!) = Θ(n lg n). Note: a lower bound on the worst case — the best case can be better." },
    ],
  },
  {
    id: "counting-sort", name: "COUNTING-SORT", lecture: "4", ref: "CLRS 8.2",
    about: "Stable sort for integers in the range 0..k using counts and prefix sums.",
    facts: [
      { key: "rt", kind: R, answer: "Θ(n + k)", options: ["Θ(n)", "Θ(k)", "Θ(n + k)", "Θ(nk)", "Θ(n lg k)", "Θ(n lg n)"], exclude: ["Θ(n)"], prompt: "What is the running time of COUNTING-SORT on n integers in the range 0..k?", explain: "Loops over k + 1 counters and over n elements: Θ(n + k), for every input." },
      { key: "k-small", kind: "When k = O(n)", answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(n + k²)"], prompt: "What is the running time of COUNTING-SORT when k = O(n)?", explain: "Θ(n + k) = Θ(n) when k = O(n) — this is when counting sort beats the Ω(n lg n) bound." },
    ],
  },
  {
    id: "radix-sort", name: "RADIX-SORT", lecture: "4", ref: "CLRS 8.3",
    about: "Sorts d-digit numbers digit by digit from least significant, using a stable sort (e.g. COUNTING-SORT).",
    facts: [
      { key: "rt", kind: R, answer: "Θ(d(n + k))", options: ["Θ(d(n + k))", "Θ(n + k)", "Θ(dn lg n)", "Θ(n^d)", "Θ(d + n + k)", "Θ(dnk)"], prompt: "What is the running time of RADIX-SORT on n d-digit numbers where each digit takes one of k values (stable sort = COUNTING-SORT)?", explain: "d passes of COUNTING-SORT, each Θ(n + k)." },
    ],
  },
  {
    id: "bucket-sort", name: "BUCKET-SORT", lecture: "4", ref: "CLRS 8.4",
    about: "Input uniformly distributed on [0, 1); n buckets, each sorted with INSERTION-SORT.",
    facts: [
      { key: "avg", kind: A, answer: "Θ(n)", extra: ["Θ(n lg n)"], prompt: "What is the average-case running time of BUCKET-SORT (uniformly distributed input)?", explain: "Expected Σ E[nᵢ²] = Σ (2 − 1/n) = Θ(n), so total Θ(n)." },
      { key: "worst", kind: W, answer: "Θ(n²)", extra: ["Θ(n)", "Θ(n lg n)"], explain: "All elements in one bucket ⇒ one INSERTION-SORT on n elements." },
    ],
  },
  {
    id: "randomized-select", name: "RANDOMIZED-SELECT", lecture: "4", ref: "CLRS 9.2",
    about: "Find the i-th smallest by random partitioning and recursing on one side only.",
    facts: [
      { key: "exp", kind: E, answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(lg n)"], prompt: "What is the expected running time of RANDOMIZED-SELECT?", explain: "Recurse on only one side; expected sizes shrink geometrically: n + 3n/4 + … = Θ(n)." },
      { key: "worst", kind: W, answer: "Θ(n²)", extra: ["Θ(n)", "Θ(n lg n)"], explain: "Unlucky pivots (always the extreme) shrink the problem by only 1 each time." },
    ],
  },
  {
    id: "select", name: "SELECT (median of medians)", lecture: "4", ref: "CLRS 9.3",
    about: "Deterministic selection using groups of 5 and the median of medians as pivot.",
    facts: [
      { key: "worst", kind: W, answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(n²)"], explain: "The pivot guarantees a constant-fraction split: T(n) ≤ T(n/5) + T(7n/10) + Θ(n) = Θ(n)." },
      { key: "k-smallest", kind: "k smallest elements", answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(n lg k)", "Θ(nk)"], options: ["Θ(n)", "Θ(n lg n)", "Θ(n lg k)", "Θ(nk)", "Θ(k lg n)", "Θ(n + k lg k)"], exclude: ["Θ(n + k lg k)"], prompt: "Using SELECT, how fast can you find the k smallest elements (in any order) of an unsorted array?", explain: "SELECT the k-th smallest in Θ(n), then PARTITION around it — everything left of it is the k smallest (learning goal D7)." },
    ],
  },

  // ───────────── Lecture 5 ─────────────
  {
    id: "max-heapify", name: "MAX-HEAPIFY", lecture: "5", ref: "CLRS 6.2",
    about: "Lets A[i] float down until the subtree rooted at i is a max-heap.",
    facts: [
      { key: "worst", kind: W, answer: "Θ(lg n)", extra: ["Θ(n)"], explain: "Can float down the whole height of the heap, h = ⌊lg n⌋ (T(n) ≤ T(2n/3) + Θ(1))." },
      { key: "best", kind: B, answer: "Θ(1)", extra: ["Θ(lg n)"], explain: "If A[i] is already larger than both children, no recursion happens." },
    ],
  },
  {
    id: "build-max-heap", name: "BUILD-MAX-HEAP", lecture: "5", ref: "CLRS 6.3",
    about: "Calls MAX-HEAPIFY on nodes ⌊n/2⌋ down to 1.",
    facts: [
      { key: "rt", kind: W, answer: "Θ(n)", extra: ["Θ(n lg n)"], explain: "Most nodes are near the bottom: Σ_h ⌈n/2^(h+1)⌉·O(h) = O(n·Σ h/2^h) = O(n). The naive bound O(n lg n) is not tight — this week's snubletråd!" },
    ],
  },
  {
    id: "heap-by-inserts", name: "Build heap with repeated MAX-HEAP-INSERT", lecture: "5", ref: "CLRS problem 6-1",
    about: "Building a heap by inserting elements one at a time (not the same as BUILD-MAX-HEAP!).",
    facts: [
      { key: "worst", kind: W, answer: "Θ(n lg n)", extra: ["Θ(n)"], explain: "With increasing input each insert bubbles all the way to the root: Σ lg i = Θ(n lg n). BUILD-MAX-HEAP is Θ(n)." },
    ],
  },
  {
    id: "heapsort", name: "HEAPSORT", lecture: "5", ref: "CLRS 6.4",
    about: "BUILD-MAX-HEAP, then repeatedly swap the root to the end and MAX-HEAPIFY.",
    facts: [
      { key: "worst", kind: W, answer: "Θ(n lg n)", extra: ["Θ(n)", "Θ(n²)"], explain: "BUILD-MAX-HEAP is Θ(n), then n − 1 calls to MAX-HEAPIFY at O(lg n) each." },
    ],
  },
  {
    id: "heap-ops", name: "Max-priority queue (binary heap)", lecture: "5", ref: "CLRS 6.5",
    about: "Priority-queue operations on a binary max-heap with n elements.",
    facts: [
      { key: "max", kind: "MAX-HEAP-MAXIMUM", answer: "Θ(1)", prompt: "What is the running time of MAX-HEAP-MAXIMUM?", explain: "The maximum is the root, A[1]." },
      { key: "extract", kind: "MAX-HEAP-EXTRACT-MAX", answer: "Θ(lg n)", extra: ["Θ(1)", "Θ(n)"], prompt: "What is the worst-case running time of MAX-HEAP-EXTRACT-MAX?", explain: "Move last element to root and MAX-HEAPIFY: O(lg n)." },
      { key: "inc", kind: "MAX-HEAP-INCREASE-KEY", answer: "Θ(lg n)", extra: ["Θ(1)", "Θ(n)"], prompt: "What is the worst-case running time of MAX-HEAP-INCREASE-KEY?", explain: "The element moves up towards the root, at most the height ⌊lg n⌋." },
      { key: "insert", kind: "MAX-HEAP-INSERT", answer: "Θ(lg n)", extra: ["Θ(1)", "Θ(n)"], prompt: "What is the worst-case running time of MAX-HEAP-INSERT?", explain: "Add a leaf with key −∞, then INCREASE-KEY: O(lg n)." },
    ],
  },
  {
    id: "bst-ops", name: "Binary search tree operations", lecture: "5", ref: "CLRS 12.1–12.3",
    about: "TREE-SEARCH, TREE-MINIMUM/MAXIMUM, TREE-SUCCESSOR/PREDECESSOR, TREE-INSERT and TREE-DELETE on a BST of height h.",
    facts: [
      { key: "search-h", kind: "TREE-SEARCH (height h)", pool: "h", answer: "Θ(h)", prompt: "As a function of the tree height h, what is the worst-case running time of TREE-SEARCH?", explain: "Follows one root-to-leaf path: O(h)." },
      { key: "search-n", kind: "TREE-SEARCH worst case in n", answer: "Θ(n)", extra: ["Θ(lg n)"], prompt: "As a function of n, what is the worst-case running time of TREE-SEARCH in an (unbalanced) BST?", explain: "The tree can degenerate into a path of height n − 1 (e.g. inserting sorted keys)." },
      { key: "min-h", kind: "TREE-MINIMUM (height h)", pool: "h", answer: "Θ(h)", prompt: "As a function of the tree height h, what is the worst-case running time of TREE-MINIMUM?", explain: "Follow left pointers from the root: at most h steps." },
      { key: "succ-h", kind: "TREE-SUCCESSOR (height h)", pool: "h", answer: "Θ(h)", prompt: "As a function of the tree height h, what is the worst-case running time of TREE-SUCCESSOR?", explain: "Either go down (TREE-MINIMUM of right subtree) or up the ancestors — one path either way: O(h)." },
      { key: "insert-h", kind: "TREE-INSERT (height h)", pool: "h", answer: "Θ(h)", prompt: "As a function of the tree height h, what is the worst-case running time of TREE-INSERT?", explain: "Walk down to the correct leaf position: O(h)." },
      { key: "delete-h", kind: "TREE-DELETE (height h)", pool: "h", answer: "Θ(h)", prompt: "As a function of the tree height h, what is the worst-case running time of TREE-DELETE?", explain: "Possibly finds the successor (O(h)) plus a constant number of TRANSPLANTs (O(1) each)." },
      { key: "transplant", kind: "TRANSPLANT", pool: "h", answer: "Θ(1)", prompt: "What is the running time of TRANSPLANT?", explain: "Only a constant number of pointer updates." },
    ],
  },
  {
    id: "inorder-tree-walk", name: "INORDER-TREE-WALK", lecture: "5", ref: "CLRS 12.1",
    about: "Prints all keys of a BST in sorted order.",
    facts: [
      { key: "rt", kind: R, answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(lg n)"], prompt: "What is the running time of INORDER-TREE-WALK on a tree with n nodes?", explain: "Constant work per node, each node visited once (Theorem 12.1)." },
    ],
  },
  {
    id: "bst-height", name: "BST height", lecture: "5", ref: "CLRS 12.4 (intro)",
    about: "Height of binary search trees built by insertions.",
    facts: [
      { key: "random", kind: "Expected height, random BST", answer: "Θ(lg n)", extra: ["Θ(√n)", "Θ(n)"], prompt: "What is the expected height of a randomly built BST with n distinct keys?", explain: "Learning goal E5: a randomly built BST has expected height Θ(lg n)." },
      { key: "build-worst", kind: "n × TREE-INSERT, worst case", answer: "Θ(n²)", extra: ["Θ(n lg n)"], prompt: "What is the worst-case time to build a BST by inserting n keys one at a time with TREE-INSERT?", explain: "Sorted input gives a path; insertion i costs Θ(i): Σ i = Θ(n²)." },
    ],
  },

  // ───────────── Lecture 6 ─────────────
  {
    id: "cut-rod", name: "CUT-ROD (naive recursive)", lecture: "6", ref: "CLRS 14.1",
    about: "Top-down recursive rod cutting without memoization.",
    facts: [
      { key: "rt", kind: R, answer: "Θ(2ⁿ)", extra: ["Θ(n²)", "Θ(n!)"], options: ["Θ(n)", "Θ(n lg n)", "Θ(n²)", "Θ(n³)", "Θ(2ⁿ)", "Θ(n!)"], prompt: "What is the running time of the naive recursive CUT-ROD on a rod of length n?", explain: "T(n) = 1 + Σ_{j=0}^{n−1} T(j) = 2ⁿ: the same subproblems are solved over and over (overlapping subproblems)." },
    ],
  },
  {
    id: "dp-cut-rod", name: "MEMOIZED-CUT-ROD / BOTTOM-UP-CUT-ROD", lecture: "6", ref: "CLRS 14.1",
    about: "Rod cutting with dynamic programming (top-down memoization or bottom-up iteration).",
    facts: [
      { key: "rt", kind: R, answer: "Θ(n²)", extra: ["Θ(n)", "Θ(2ⁿ)"], prompt: "What is the running time of BOTTOM-UP-CUT-ROD (or MEMOIZED-CUT-ROD) for a rod of length n?", explain: "n subproblems; subproblem j loops over j choices: Σ j = Θ(n²)." },
    ],
  },
  {
    id: "lcs", name: "LCS-LENGTH / PRINT-LCS", lecture: "6", ref: "CLRS 14.4",
    about: "Longest common subsequence of X (length m) and Y (length n).",
    facts: [
      { key: "len", kind: "LCS-LENGTH", answer: "Θ(mn)", options: ["Θ(m + n)", "Θ(mn)", "Θ(mn lg n)", "Θ(2^m · n)", "Θ((m + n)²)", "Θ(m² n²)"], exclude: ["Θ((m + n)²)"], prompt: "What is the running time of LCS-LENGTH for sequences of length m and n?", explain: "Fills an (m + 1) × (n + 1) table, Θ(1) per entry." },
      { key: "print", kind: "PRINT-LCS", answer: "Θ(m + n)", options: ["Θ(m + n)", "Θ(mn)", "Θ(min(m, n))", "Θ(lg(mn))", "Θ(2^min(m,n))", "Θ(m² + n²)"], prompt: "What is the worst-case running time of PRINT-LCS (reconstructing the LCS from the b-table)?", explain: "Each recursive call decrements i or j (or both): at most m + n calls." },
    ],
  },
  {
    id: "knapsack", name: "KNAPSACK (0-1, DP)", lecture: "6", ref: "Pensumhefte app. E",
    about: "0-1 knapsack with n items and capacity W, solved by memoization or bottom-up DP.",
    facts: [
      { key: "nw", kind: "As function of n and W", answer: "Θ(nW)", options: ["Θ(nW)", "Θ(n lg W)", "Θ(n + W)", "Θ(2ⁿ)", "Θ(nW²)", "Θ(n² W)"], prompt: "What is the running time of the DP solution to 0-1 KNAPSACK, as a function of n and W?", explain: "There are n·W subproblems (i, w), each solved in Θ(1)." },
      { key: "bits", kind: "As function of input size", answer: "Θ(n · 2^m)", options: ["Θ(nm)", "Θ(n · 2^m)", "Θ(n + m)", "Θ(n^m)", "Θ(nm²)", "Θ(2^(nm))"], prompt: "Let m = number of bits needed to encode W. What is the DP running time for 0-1 KNAPSACK as a function of n and m?", explain: "W can be as large as 2^m, so Θ(nW) = Θ(n·2^m): pseudopolynomial, not polynomial in the input size (goal M2)." },
      { key: "naive", kind: "Naive recursion", answer: "Θ(2ⁿ)", options: ["Θ(nW)", "Θ(2ⁿ)", "Θ(n²)", "Θ(n!)", "Θ(n lg n)", "Θ(W)"], prompt: "What is the worst-case running time of the naive recursive KNAPSACK (no memoization), in terms of n?", explain: "Each item gives two branches (take / don't take): T(n) = 2T(n−1) + Θ(1) = Θ(2ⁿ)." },
    ],
  },

  // ───────────── Lecture 7 ─────────────
  {
    id: "activity-selector", name: "GREEDY-ACTIVITY-SELECTOR", lecture: "7", ref: "CLRS 15.1",
    about: "Picks the compatible activity with the earliest finish time, repeatedly.",
    facts: [
      { key: "sorted", kind: "Activities pre-sorted by finish time", answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(n²)"], prompt: "What is the running time of GREEDY-ACTIVITY-SELECTOR (or RECURSIVE-ACTIVITY-SELECTOR) when the activities are already sorted by finish time?", explain: "Each activity is examined exactly once." },
      { key: "unsorted", kind: "Including sorting", answer: "Θ(n lg n)", extra: ["Θ(n)", "Θ(n²)"], prompt: "What is the total running time of activity selection if the activities first have to be sorted by finish time?", explain: "Sorting dominates: Θ(n lg n) + Θ(n)." },
    ],
  },
  {
    id: "fractional-knapsack", name: "Fractional knapsack (greedy)", lecture: "7", ref: "CLRS 15.2",
    about: "Take items in order of value per weight, the last one possibly fractional.",
    facts: [
      { key: "rt", kind: R, answer: "Θ(n lg n)", extra: ["Θ(nW)", "Θ(n)"], prompt: "What is the running time of the greedy algorithm for the fractional knapsack problem (sorting by value/weight)?", explain: "Sort by vᵢ/wᵢ in Θ(n lg n), then one linear pass." },
    ],
  },
  {
    id: "huffman", name: "HUFFMAN", lecture: "7", ref: "CLRS 15.3",
    about: "Builds an optimal prefix code by repeatedly merging the two least frequent trees (min-priority queue).",
    facts: [
      { key: "rt", kind: R, answer: "O(n lg n)", extra: ["O(n)", "O(n²)"], prompt: "What is the running time of HUFFMAN on n characters, using a binary min-heap?", explain: "BUILD-MIN-HEAP in O(n), then n − 1 iterations each doing EXTRACT-MIN twice and INSERT once at O(lg n)." },
    ],
  },

  // ───────────── Lecture 8 ─────────────
  {
    id: "graph-repr", name: "Graph representations", lecture: "8", ref: "CLRS 20.1",
    about: "Adjacency lists vs. adjacency matrix for G = (V, E).",
    facts: [
      { key: "list-mem", kind: "Adjacency-list memory", pool: "graph", answer: "Θ(V + E)", extra: ["Θ(V²)"], prompt: "How much memory does an adjacency-list representation use?", explain: "One list head per vertex plus one entry per edge (two for undirected)." },
      { key: "matrix-mem", kind: "Adjacency-matrix memory", pool: "graph", answer: "Θ(V²)", extra: ["Θ(V + E)"], prompt: "How much memory does an adjacency-matrix representation use?", explain: "A |V| × |V| matrix, independent of the number of edges." },
      { key: "matrix-edge", kind: "Edge lookup, matrix", answer: "Θ(1)", options: ["Θ(1)", "Θ(deg(u))", "Θ(V)", "Θ(E)", "Θ(lg V)", "Θ(V + E)"], prompt: "How long does it take to check whether (u, v) ∈ E with an adjacency matrix?", explain: "Just read entry a_uv." },
      { key: "list-edge", kind: "Edge lookup, lists", answer: "Θ(deg(u))", options: ["Θ(1)", "Θ(deg(u))", "Θ(V²)", "Θ(E)", "Θ(lg V)", "Θ(V + E)"], prompt: "Worst case: how long does it take to check whether (u, v) ∈ E with adjacency lists?", explain: "You must scan u's adjacency list, which has length out-degree(u) (≤ |V|)." },
    ],
  },
  {
    id: "bfs", name: "BFS", lecture: "8", ref: "CLRS 20.2",
    about: "Breadth-first search from source s with a FIFO queue.",
    facts: [
      { key: "list", kind: "Adjacency lists", pool: "graph", answer: "O(V + E)", extra: ["O(V²)", "O(E lg V)"], prompt: "What is the running time of BFS with adjacency lists?", explain: "Each vertex is enqueued/dequeued at most once (O(V)); each adjacency list is scanned at most once (O(E))." },
      { key: "matrix", kind: "Adjacency matrix", pool: "graph", answer: "Θ(V²)", extra: ["Θ(V + E)"], prompt: "What is the running time of BFS (all vertices reachable) with an adjacency matrix?", explain: "Finding the neighbours of a vertex means scanning a whole row of length |V|." },
    ],
  },
  {
    id: "print-path", name: "PRINT-PATH", lecture: "8", ref: "CLRS 20.2",
    about: "Prints the path from s to v in the breadth-first tree using the π attributes.",
    facts: [
      { key: "rt", kind: W, pool: "graph", answer: "O(V)", extra: ["O(V + E)", "O(E)"], prompt: "What is the worst-case running time of PRINT-PATH?", explain: "Linear in the number of vertices on the printed path, which is at most |V|." },
    ],
  },
  {
    id: "dfs", name: "DFS", lecture: "8", ref: "CLRS 20.3",
    about: "Depth-first search over the whole graph (all start vertices), with discovery and finish times.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "Θ(V + E)", extra: ["Θ(V²)", "Θ(E lg V)"], prompt: "What is the running time of DFS with adjacency lists?", explain: "DFS-VISIT is called exactly once per vertex and scans each adjacency list exactly once. Θ (not just O), since DFS visits every vertex." },
    ],
  },
  {
    id: "topological-sort", name: "TOPOLOGICAL-SORT", lecture: "8", ref: "CLRS 20.4",
    about: "DFS, inserting each vertex at the front of a linked list when it finishes.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "Θ(V + E)", extra: ["Θ(V lg V + E)", "Θ(V²)"], prompt: "What is the running time of TOPOLOGICAL-SORT?", explain: "One DFS, Θ(V + E), plus O(1) to insert each vertex in the list." },
    ],
  },
  {
    id: "scc", name: "STRONGLY-CONNECTED-COMPONENTS", lecture: "8", ref: "CLRS 20.5",
    about: "DFS on G, compute Gᵀ, DFS on Gᵀ in decreasing finish time order.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "Θ(V + E)", extra: ["Θ(V²)", "Θ(V(V + E))"], options: ["Θ(V + E)", "Θ(V²)", "Θ(V(V + E))", "Θ(E lg V)", "Θ(VE)", "Θ(V³)"], prompt: "What is the running time of STRONGLY-CONNECTED-COMPONENTS?", explain: "Two DFS passes and building Gᵀ, each Θ(V + E)." },
    ],
  },

  // ───────────── Lecture 9 ─────────────
  {
    id: "disjoint-set", name: "Disjoint-set forest", lecture: "9", ref: "CLRS 19.3",
    about: "m operations (MAKE-SET, UNION, FIND-SET), n of which are MAKE-SET.",
    facts: [
      { key: "both", kind: "Union by rank + path compression", answer: "O(m α(n))", options: ["O(m α(n))", "O(m lg n)", "O(mn)", "O(m + n²)", "O(m)", "O(n lg m)"], exclude: ["O(m)"], prompt: "With union by rank and path compression, what is the worst-case time for m disjoint-set operations (n MAKE-SETs)?", explain: "Tarjan's bound O(m α(n)); α grows so slowly that α(n) ≤ 4 in practice — but it is not O(m) in theory." },
      { key: "rank", kind: "Union by rank only", answer: "O(m lg n)", options: ["O(m α(n))", "O(m lg n)", "O(mn)", "O(m²)", "O(m)", "O(n lg n)"], prompt: "With union by rank alone (no path compression), what is the worst-case time for m operations?", explain: "Union by rank keeps tree height O(lg n), so each FIND-SET is O(lg n) (CLRS 19.3)." },
      { key: "makeset", kind: "MAKE-SET", answer: "Θ(1)", options: ["Θ(1)", "Θ(lg n)", "Θ(α(n))", "Θ(n)", "Θ(n lg n)", "Θ(lg* n)"], prompt: "What is the running time of a single MAKE-SET?", explain: "Creates a single-node tree: x.p = x, x.rank = 0." },
    ],
  },
  {
    id: "kruskal", name: "MST-KRUSKAL", lecture: "9", ref: "CLRS 21.2",
    about: "Sort edges by weight, add each edge that joins two different trees (disjoint-set forest).",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "O(E lg V)", extra: ["O(V + E)", "O(V lg V + E)"], exclude: ["O(E lg E)"], prompt: "What is the running time of MST-KRUSKAL?", explain: "Sorting edges takes O(E lg E) = O(E lg V) (since E < V², lg E < 2 lg V); the disjoint-set operations are O(E α(V)), dominated by the sort." },
    ],
  },
  {
    id: "prim", name: "MST-PRIM", lecture: "9", ref: "CLRS 21.2",
    about: "Grow a single tree from r, always adding the lightest edge crossing the cut (min-priority queue).",
    facts: [
      { key: "binary", kind: "Binary min-heap", pool: "graph", answer: "O(E lg V)", extra: ["O(V lg V + E)", "O(V²)"], exclude: ["O(E lg E)"], prompt: "What is the running time of MST-PRIM with a binary min-heap?", explain: "V EXTRACT-MINs at O(lg V) and up to E DECREASE-KEYs at O(lg V): O((V + E) lg V) = O(E lg V) for a connected graph." },
      { key: "fib", kind: "Fibonacci heap", pool: "graph", answer: "O(E + V lg V)", extra: ["O(E lg V)", "O(V + E)"], exclude: ["O(V lg V + E)"], prompt: "What is the running time of MST-PRIM with a Fibonacci heap?", explain: "EXTRACT-MIN is O(lg V) amortized (V times); DECREASE-KEY is O(1) amortized (E times)." },
    ],
  },

  // ───────────── Lecture 10 ─────────────
  {
    id: "relax", name: "RELAX / INITIALIZE-SINGLE-SOURCE", lecture: "10", ref: "CLRS 22 intro",
    about: "Basic operations of all single-source shortest-path algorithms.",
    facts: [
      { key: "relax", kind: "RELAX", pool: "graph", answer: "Θ(1)", options: ["Θ(1)", "Θ(lg V)", "Θ(V)", "Θ(E)", "Θ(deg(u))", "Θ(V + E)"], prompt: "What is the running time of a single RELAX(u, v, w) (no priority queue involved)?", explain: "One comparison and possibly two assignments." },
      { key: "init", kind: "INITIALIZE-SINGLE-SOURCE", pool: "graph", answer: "Θ(V)", extra: ["Θ(V + E)", "Θ(1)"], prompt: "What is the running time of INITIALIZE-SINGLE-SOURCE?", explain: "Sets v.d = ∞ and v.π = NIL for every vertex." },
    ],
  },
  {
    id: "bellman-ford", name: "BELLMAN-FORD", lecture: "10", ref: "CLRS 22.1",
    about: "Relax all edges |V| − 1 times, then check for negative-weight cycles.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "O(VE)", extra: ["O(V + E)", "O(E lg V)", "O(V³)"], prompt: "What is the running time of BELLMAN-FORD?", explain: "|V| − 1 passes, each relaxing all |E| edges, plus one final pass: O(VE). (With adjacency lists CLRS 4th ed. writes Θ(V² + VE), since each pass also scans all V lists.)" },
    ],
  },
  {
    id: "dag-sp", name: "DAG-SHORTEST-PATHS", lecture: "10", ref: "CLRS 22.2",
    about: "Topologically sort the DAG, then relax outgoing edges of each vertex in that order.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "Θ(V + E)", extra: ["Θ(VE)", "Θ(E lg V)"], prompt: "What is the running time of DAG-SHORTEST-PATHS?", explain: "Topological sort Θ(V + E), then each edge relaxed exactly once." },
    ],
  },
  {
    id: "dijkstra", name: "DIJKSTRA", lecture: "10", ref: "CLRS 22.3",
    about: "Greedy SSSP for non-negative weights, using a min-priority queue keyed on v.d.",
    facts: [
      { key: "binary", kind: "Binary min-heap", pool: "graph", answer: "O((V + E) lg V)", extra: ["O(V lg V + E)", "O(VE)", "O(V²)"], exclude: ["O(E lg V)"], prompt: "What is the running time of DIJKSTRA with a binary min-heap?", explain: "V EXTRACT-MINs + up to E DECREASE-KEYs, each O(lg V). (= O(E lg V) if all vertices are reachable from s.)" },
      { key: "fib", kind: "Fibonacci heap", pool: "graph", answer: "O(V lg V + E)", extra: ["O(E lg V)", "O(V + E)"], prompt: "What is the running time of DIJKSTRA with a Fibonacci heap?", explain: "EXTRACT-MIN O(lg V) amortized × V; DECREASE-KEY O(1) amortized × E." },
      { key: "array", kind: "Array (linear scan)", pool: "graph", answer: "O(V²)", extra: ["O(V + E)", "O(E lg V)"], exclude: ["O(V² + E)"], prompt: "What is the running time of DIJKSTRA if the priority queue is a plain array indexed by vertex?", explain: "Each EXTRACT-MIN scans the array: O(V) × V = O(V²); DECREASE-KEY is O(1), O(E) total. Good for dense graphs." },
    ],
  },

  // ───────────── Lecture 11 ─────────────
  {
    id: "floyd-warshall", name: "FLOYD-WARSHALL", lecture: "11", ref: "CLRS 23.2",
    about: "DP over which intermediate vertices 1..k may be used: d_ij^(k) = min(d_ij^(k−1), d_ik^(k−1) + d_kj^(k−1)).",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "Θ(V³)", extra: ["Θ(V² lg V)", "Θ(V²E)", "Θ(VE)"], prompt: "What is the running time of FLOYD-WARSHALL?", explain: "Three nested loops k, i, j over n = |V|, Θ(1) work inside." },
    ],
  },
  {
    id: "transitive-closure", name: "TRANSITIVE-CLOSURE", lecture: "11", ref: "CLRS 23.2",
    about: "Floyd-Warshall with ∨ and ∧ instead of min and +.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "Θ(V³)", extra: ["Θ(V + E)", "Θ(V²)"], prompt: "What is the running time of TRANSITIVE-CLOSURE (the Floyd-Warshall variant)?", explain: "Same triple loop as FLOYD-WARSHALL, just with logical operations." },
    ],
  },
  {
    id: "apsp-repeated", name: "APSP by repeated SSSP", lecture: "11", ref: "CLRS 23 intro",
    about: "Solve all-pairs shortest paths by running a single-source algorithm from every vertex.",
    facts: [
      { key: "bf", kind: "V × BELLMAN-FORD", pool: "graph", answer: "O(V²E)", extra: ["Θ(V³)", "O(VE)"], prompt: "What is the running time of solving all-pairs shortest paths by running BELLMAN-FORD once from every vertex?", explain: "|V| runs × O(VE) = O(V²E); on dense graphs that is O(V⁴) — worse than FLOYD-WARSHALL." },
      { key: "dij-fib", kind: "V × DIJKSTRA (Fibonacci heap)", pool: "graph", answer: "O(V² lg V + VE)", options: ["O(V² lg V + VE)", "O(V³)", "O(V²E)", "O(VE lg V)", "O(V lg V + E)", "O(V⁴)"], prompt: "What is the running time of all-pairs shortest paths via DIJKSTRA (Fibonacci heap) from every vertex (non-negative weights)?", explain: "|V| × O(V lg V + E). On dense graphs that's O(V³), like FLOYD-WARSHALL; on sparse graphs it is better." },
    ],
  },

  // ───────────── Lecture 12 ─────────────
  {
    id: "ford-fulkerson", name: "FORD-FULKERSON", lecture: "12", ref: "CLRS 24.2",
    about: "Repeatedly augment along any path in the residual network (integer capacities).",
    facts: [
      { key: "rt", kind: R, answer: "O(E |f*|)", options: ["O(E |f*|)", "O(VE²)", "O(V + E)", "O(E lg |f*|)", "O(V²E)", "O(V |f*|²)"], prompt: "With integer capacities and max-flow value |f*|, what is the running time of FORD-FULKERSON?", explain: "At most |f*| augmentations (each increases the flow by ≥ 1), and each finds a path in O(E) time." },
      { key: "iter", kind: "One iteration", pool: "graph", answer: "O(E)", extra: ["O(V²)", "O(VE)"], prompt: "Assuming every vertex lies on some s–t path (so |E| ≥ |V| − 1), how long does one iteration of FORD-FULKERSON take (find an augmenting path with BFS/DFS + augment)?", explain: "Search in the residual network is O(V + E′) = O(E)." },
    ],
  },
  {
    id: "edmonds-karp", name: "EDMONDS-KARP", lecture: "12", ref: "CLRS 24.2",
    about: "Ford-Fulkerson that always augments along a shortest (fewest edges) path, found by BFS.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "O(VE²)", extra: ["O(V²E)", "O(VE)"], prompt: "What is the running time of EDMONDS-KARP?", explain: "O(VE) augmentations (each edge can be critical O(V) times), each found by BFS in O(E)." },
    ],
  },
  {
    id: "bipartite-matching", name: "Max bipartite matching via flow", lecture: "12", ref: "CLRS 24.3",
    about: "Add source and sink, unit capacities, run FORD-FULKERSON.",
    facts: [
      { key: "rt", kind: R, pool: "graph", answer: "O(VE)", extra: ["O(VE²)", "O(V + E)"], prompt: "What is the running time of finding a maximum bipartite matching with FORD-FULKERSON?", explain: "The matching size, and hence |f*|, is at most min(|L|, |R|) = O(V), and each augmentation is O(E)." },
    ],
  },
];

function toO(s: string) {
  return s.replace(/^Θ\(/, "O(");
}

function buildFacts(): Fact[] {
  const out: Fact[] = [];
  for (const a of ALGORITHMS) {
    for (const f of [...a.facts, ...(EXTRA_FACTS[a.id] ?? [])]) {
      const question =
        f.prompt ??
        `What is the ${f.kind.toLowerCase()} running time of ${a.name}?`;
      out.push({ ...f, topic: f.topic ?? "time", id: `${a.id}:${f.key}`, algoId: a.id, algoName: a.name, lecture: a.lecture, question });
    }
  }
  return out;
}

export const FACTS: Fact[] = buildFacts();
export const FACT_BY_ID = new Map(FACTS.map((f) => [f.id, f]));
export const ALGO_BY_ID = new Map(ALGORITHMS.map((a) => [a.id, a]));

/** Concept answers are prose; time/memory answers are formulas. */
export const isFormula = (f: Fact) => f.topic !== "concept" || /^[ΘOΩ]\(|^\d+$|^T\(n\)/.test(f.answer);
export const LECTURE_BY_ID = new Map(LECTURES.map((l) => [l.id, l]));

/** Build up to `count` options (correct + distractors), shuffled. */
export function buildOptions(fact: Fact, count = 6, rand = Math.random): string[] {
  const useO = fact.answer.startsWith("O(");
  const norm = (s: string) => (useO ? toO(s) : s);
  const excluded = new Set([fact.answer, ...(fact.exclude ?? []).map(norm)]);
  const picked: string[] = [];
  const add = (s: string) => {
    const v = norm(s);
    if (!excluded.has(v) && !picked.includes(v)) picked.push(v);
  };
  (fact.extra ?? []).forEach(add);
  const pool = shuffle([...(fact.options ?? POOLS[fact.pool ?? "n"])], rand);
  for (const p of pool) {
    if (picked.length >= count - 1) break;
    add(p);
  }
  return shuffle([fact.answer, ...picked.slice(0, count - 1)], rand);
}

export function shuffle<T>(arr: T[], rand = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
