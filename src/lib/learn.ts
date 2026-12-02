// Explanations, memory-complexity questions, and concept questions for each algorithm.
// Concept questions are written in the style of recent TDT4120 exams (2024–2026).

import type { FactInput } from "./data";

export interface LearnEntry {
  why: string[]; // intuition behind the running time(s)
  space: string; // memory use
  tips?: string[]; // pitfalls, exam angles
}

const C = "concept" as const;
const M = "memory" as const;
const T = "time" as const;

/** Extra questions per algorithm id, added to the facts in data.ts. */
export const EXTRA_FACTS: Record<string, FactInput[]> = {
  "asymptotic-notation": [
    { key: "best-O", topic: C, kind: "O for best case?", answer: "Yes — O, Ω and Θ bound functions, and best, average and worst case are all functions", options: ["Yes — O, Ω and Θ bound functions, and best, average and worst case are all functions", "No — O is only for the worst case", "No — the best case must always be given with Ω", "Only for randomized algorithms"], prompt: "Can O-notation be used to describe the best-case running time of an algorithm?", explain: "Asymptotic notation just gives upper/lower bounds on a function. \"The worst case is Ω(n)\" is a lower bound on the maximum — like saying the tallest student is at least 1 m tall (pensumhefte, lecture 1)." },
    { key: "most-informative", topic: C, kind: "Which bound to report?", answer: "T(n) = Θ(n³)", options: ["T(n) = O(n³)", "T(n) = Ω(n³)", "T(n) = Θ(n³)", "They are equally informative"], prompt: "Two of these statements about T(n) have been proven, but you don't remember which: O(n³), Ω(n³), Θ(n³). You must report one. Which one?", explain: "Θ is the most informative. If two of them are true, either Θ is one of them, or both O and Ω are — which together imply Θ. (Exam Dec 2025.)" },
    { key: "2n1", topic: C, kind: "2ⁿ⁺¹ = O(2ⁿ)?", answer: "Yes", options: ["Yes", "No", "Only for n ≥ 2"], prompt: "Is 2ⁿ⁺¹ = O(2ⁿ)?", explain: "2ⁿ⁺¹ = 2 · 2ⁿ, which is a constant times 2ⁿ. (Exam Aug 2026.)" },
    { key: "4n", topic: C, kind: "4ⁿ = O(2ⁿ)?", answer: "No", options: ["Yes", "No", "Only for n ≥ 2"], prompt: "Is 4ⁿ = O(2ⁿ)?", explain: "4ⁿ = 2ⁿ · 2ⁿ, so 4ⁿ / 2ⁿ = 2ⁿ grows without bound: no constant c works. (Exam Aug 2026.)" },
    { key: "loops3", topic: T, kind: "Nested loops", answer: "Θ(n³)", extra: ["Θ(n²)", "Θ(3n)"], prompt: "for i = 1 to n { m = m + 1; for j = 1 to n { m = m + 1; for k = 1 to n { m = m + 1 } } }. By how much does m increase, in Θ-notation?", explain: "The three increments run n, n² and n³ times. The largest term dominates: Θ(n³). (Exam Dec 2025.)" },
    { key: "doubling", topic: T, kind: "Doubling loop", answer: "Θ(2ⁿ)", extra: ["Θ(n)", "Θ(n²)"], prompt: "k = 1; for i = 1 to n { m = m + k; k = k + k }. By how much does m increase?", explain: "k doubles every iteration, so m increases by 1 + 2 + 4 + … + 2ⁿ⁻¹ = 2ⁿ − 1 = Θ(2ⁿ). (Exam Dec 2025.)" },
    { key: "theta-O-loop", topic: C, kind: "Loops with Θ and O bounds", answer: "O(n²) and Ω(n)", options: ["O(n²) and Ω(n)", "Θ(n²)", "Θ(n)", "O(n)"], prompt: "for i = 1 to Θ(n) { for j = 1 to O(n) { print \"Hello\" } }. What can you say about the running time?", explain: "The outer loop runs Θ(n) times, and the inner one anywhere from 0 to O(n) times. So the total is O(n²), and at least the Θ(n) outer-loop overhead: Ω(n). (Exam Dec 2024.)" },
    { key: "avg-equal", topic: C, kind: "Average equal to worst?", answer: "Yes — e.g. INSERTION-SORT: best Θ(n), average and worst Θ(n²); Θ hides constant factors", options: ["Yes — e.g. INSERTION-SORT: best Θ(n), average and worst Θ(n²); Θ hides constant factors", "No — the average must lie strictly between best and worst", "Only for randomized algorithms", "Only if best and worst are equal too"], prompt: "Can the average-case running time equal the worst case asymptotically, even though the best case is smaller?", explain: "The average n²/4 and the worst n²/2 differ only by a constant factor, which Θ hides. (Exam Dec 2025.)" },
    { key: "three-avg", topic: C, kind: "Three kinds of average", answer: "Best-case running time", options: ["Average case (over a distribution of inputs)", "Expected (over the algorithm's random choices)", "Amortized (over a sequence of operations)", "Best-case running time"], prompt: "Which of these is NOT one of the three kinds of \"average\" running time used in the course?", explain: "The three are: average over inputs, expectation over random choices, and amortized cost over a sequence of operations. (Exam Dec 2024.)" },
  ],
  "insertion-sort": [
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(1)", extra: ["Θ(n)", "Θ(lg n)"], prompt: "How much extra memory does INSERTION-SORT use (beyond the input array)?", explain: "It sorts in place, using only key, i and j." },
    { key: "stable", topic: C, kind: "Stability", answer: "Yes — the strict test A[j] > key never moves an element past an equal one", options: ["Yes — the strict test A[j] > key never moves an element past an equal one", "No — equal elements may swap places", "Only if all keys are distinct", "Only on already sorted input"], prompt: "Is INSERTION-SORT stable?", explain: "An element only shifts right past strictly larger elements, so equal keys keep their relative order." },
    { key: "invariant", topic: C, kind: "Loop invariant", answer: "A[1:i−1] holds the elements originally in A[1:i−1], in sorted order", options: ["A[1:i−1] holds the elements originally in A[1:i−1], in sorted order", "A[1:i−1] holds the i−1 smallest elements of A, in sorted order", "A[i:n] is sorted", "A[1:i−1] is a max-heap"], prompt: "What is the loop invariant of the outer for loop in INSERTION-SORT?", explain: "The prefix is sorted but contains the original first i−1 elements, not necessarily the smallest ones (that would be selection sort)." },
  ],
  "hash-chaining": [
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(m + n)", options: ["Θ(n)", "Θ(m)", "Θ(m + n)", "Θ(mn)", "Θ(n lg n)", "Θ(m²)"], prompt: "How much memory does a chained hash table with m slots holding n keys use?", explain: "m list heads plus one list node per key." },
    { key: "bad-hash", topic: C, kind: "A bad hash function", answer: "Bad: most keys get h(k) = m and collide", options: ["Bad: most keys get h(k) = m and collide", "Good: it is fast and never negative", "Bad: it can produce negative indices", "Good, as long as m is prime"], prompt: "For positive integer keys k and table size m, how good is the hash function h(k) = min{m, 2k}?", explain: "As soon as 2k ≥ m, every key maps to slot m. Nearly everything ends up in one chain. (Exam Dec 2024.)" },
    { key: "alpha", topic: C, kind: "Load factor", answer: "α = n/m, the average number of elements per slot", options: ["α = n/m, the average number of elements per slot", "α = m/n", "The length of the longest chain", "The fraction of empty slots"], prompt: "What is the load factor α of a hash table?", explain: "n keys spread over m slots: on average n/m per slot. Search cost Θ(1 + α)." },
  ],
  "dynamic-array": [
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(n)", extra: ["Θ(n²)", "Θ(2ⁿ)"], prompt: "How much memory does a doubling dynamic array holding n elements use?", explain: "Right after doubling, at most half the slots are empty: fewer than 2n slots." },
    { key: "additive", topic: T, kind: "Grow by a constant", answer: "Θ(n)", options: ["Θ(1)", "Θ(lg n)", "Θ(n)", "Θ(n²)"], prompt: "If the array grows by a constant number of slots (instead of doubling) when full, what is the amortized cost per append?", explain: "A copy happens every c appends, so n appends cost about n²/(2c) = Θ(n²) in total: Θ(n) per append." },
  ],
  "linked-list": [
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(n)", extra: ["Θ(1)", "Θ(n²)"], prompt: "How much memory does a doubly linked list with n elements use?", explain: "One node per element, each with a key and two pointers." },
    { key: "bisect", topic: C, kind: "Binary search on a list", answer: "No random access: reaching the middle takes Θ(n) steps", options: ["No random access: reaching the middle takes Θ(n) steps", "Linked lists can't be sorted", "It works, in O(lg n)", "Only singly linked lists are a problem"], prompt: "Why can't you binary-search a sorted linked list in O(lg n) time?", explain: "Each halving step must walk to the middle element by following pointers." },
  ],
  bisect: [
    { key: "mem", topic: M, kind: "Call-stack memory", answer: "Θ(lg n)", extra: ["Θ(1)", "Θ(n)"], prompt: "How much call-stack memory does the recursive BISECT use in the worst case?", explain: "One frame per halving: lg n + 1 frames. An iterative version uses Θ(1)." },
    { key: "requires", topic: C, kind: "Requirement", answer: "A must be sorted", options: ["A must be sorted", "The elements must be distinct", "n must be a power of two", "v must be in A"], prompt: "What does BISECT require of its input to be correct?", explain: "Discarding a half is only safe if everything in that half is on the wrong side of v." },
  ],
  merge: [
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(n)", extra: ["Θ(1)", "Θ(lg n)"], prompt: "How much extra memory does MERGE use to merge n elements?", explain: "It copies both halves into the auxiliary arrays L and R." },
  ],
  "merge-sort": [
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(n)", extra: ["Θ(1)", "Θ(lg n)", "Θ(n lg n)"], prompt: "How much extra memory does MERGE-SORT use?", explain: "MERGE needs Θ(n) for L and R (reused across calls), plus Θ(lg n) call stack. Not in place." },
    { key: "stable", topic: C, kind: "Stability", answer: "Yes — MERGE takes from L when L[i] ≤ R[j], so equal keys keep their order", options: ["Yes — MERGE takes from L when L[i] ≤ R[j], so equal keys keep their order", "No — equal keys can end up in either order", "Only if n is a power of two", "Yes, because it never compares equal keys"], prompt: "Is MERGE-SORT stable?", explain: "Ties are resolved in favour of the left half, which held the earlier elements." },
  ],
  partition: [
    { key: "post", topic: C, kind: "Postcondition", answer: "Everything in A[p:q−1] is ≤ A[q], and everything in A[q+1:r] is > A[q]", options: ["Everything in A[p:q−1] is ≤ A[q], and everything in A[q+1:r] is > A[q]", "A[p:q−1] and A[q+1:r] are sorted", "A[q] is the median of A[p:r]", "Both sides have the same size"], prompt: "What holds after PARTITION(A, p, r) returns q?", explain: "The pivot is in its final sorted position; the two sides are not sorted yet." },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(1)", extra: ["Θ(n)", "Θ(lg n)"], prompt: "How much extra memory does PARTITION use?", explain: "In place: only x, i and j." },
  ],
  quicksort: [
    { key: "mem", topic: M, kind: "Worst-case stack depth", answer: "Θ(n)", extra: ["Θ(lg n)", "Θ(1)"], prompt: "How much call-stack memory can QUICKSORT use in the worst case?", explain: "With n−1 : 0 splits the recursion is n levels deep. (Recursing on the smaller side first and looping on the larger keeps it O(lg n).)" },
    { key: "equal-random", topic: C, kind: "All equal + randomization", answer: "No — every pivot gives an n−1 : 0 split, so it is still Θ(n²)", options: ["No — every pivot gives an n−1 : 0 split, so it is still Θ(n²)", "Yes — expected Θ(n lg n)", "Yes — Θ(n), since everything is equal", "Not needed: QUICKSORT is Θ(n lg n) here"], prompt: "QUICKSORT takes Θ(n²) when all n elements are equal. Does RANDOMIZED-QUICKSORT help?", explain: "With A[j] ≤ x every element goes to the low side whichever pivot is chosen. (Exam Aug 2026.)" },
    { key: "stable", topic: C, kind: "Stability", answer: "No — PARTITION's long-distance exchanges can reorder equal keys", options: ["No — PARTITION's long-distance exchanges can reorder equal keys", "Yes", "Yes, if the pivot is the last element", "Only the randomized version is unstable"], prompt: "Is QUICKSORT stable?", explain: "An exchange can jump an element over others with the same key." },
  ],
  "randomized-quicksort": [
    { key: "mem", topic: M, kind: "Expected stack depth", answer: "Θ(lg n)", extra: ["Θ(1)", "Θ(n)"], prompt: "What is the expected recursion depth (call-stack memory) of RANDOMIZED-QUICKSORT?", explain: "Random pivots give balanced-enough splits with high probability, so the depth is O(lg n) in expectation." },
    { key: "over-what", topic: C, kind: "Expected over what?", answer: "Over the algorithm's own random pivot choices, for every fixed input", options: ["Over the algorithm's own random pivot choices, for every fixed input", "Over all input permutations, chosen uniformly", "Over all input sizes", "Over many runs on different machines"], prompt: "RANDOMIZED-QUICKSORT has expected running time O(n lg n). Expected over what?", explain: "Unlike average-case analysis, no assumption about the input is needed: the randomness is inside the algorithm." },
  ],
  recurrences: [
    { key: "r-3half", topic: T, kind: "T(n) = 3T(n/2) + n", pool: "rec", answer: "Θ(n^lg 3)", options: ["Θ(n lg n)", "Θ(n^lg 3)", "Θ(n²)", "Θ(n^1.5 lg n)", "Θ(n)", "Θ(3ⁿ)"], prompt: "Solve T(n) = 3T(n/2) + n.", explain: "log₂ 3 ≈ 1.585 > 1, so the leaves dominate: master theorem case 1, Θ(n^lg 3). (Exam Aug 2026.)" },
    { key: "r-uneven", topic: T, kind: "T(n) = T(n/5) + T(4n/5) + n", pool: "rec", answer: "Θ(n lg n)", options: ["Θ(n)", "Θ(n lg n)", "Θ(n²)", "Θ(n^1.25)", "Θ(lg n)", "Θ(n lg² n)"], prompt: "Solve T(n) = T(n/5) + T(4n/5) + n.", explain: "Recursion tree: every full level costs n. The shortest path down has log₅ n levels and the longest log_{5/4} n — both Θ(lg n). So Θ(n lg n). (Exam Aug 2026.)" },
    { key: "r-exact", topic: C, kind: "Exact solution", answer: "T(n) = n²", options: ["T(n) = n²", "T(n) = n(n + 1)/2", "T(n) = 2n − 1", "T(n) = n² − 1"], prompt: "Solve exactly: T(n) = T(n − 1) + 2n − 1, with T(0) = 0.", explain: "Expanding gives 2(1 + 2 + … + n) − n = n(n + 1) − n = n² (the sum of the first n odd numbers). (Exam Dec 2025.)" },
    { key: "r-sqrt", topic: T, kind: "T(n) = 2T(n/4) + n^½ lg n", pool: "rec", answer: "Θ(√n lg² n)", options: ["Θ(√n lg n)", "Θ(√n lg² n)", "Θ(n)", "Θ(√n)", "Θ(n lg n)", "Θ(lg² n)"], prompt: "Solve T(n) = 2T(n/4) + √n · lg n.", explain: "n^log₄2 = √n, and f(n) = √n · lg¹ n: extended case 2 gives Θ(√n lg² n). (Inspired by exam Dec 2024.)" },
  ],
  "comparison-lower-bound": [
    { key: "init", topic: C, kind: "Hidden lower bound", answer: "Ω(n lg n)", options: ["Ω(n lg n)", "O(n)", "Θ(n)", "O(lg n)"], prompt: "A comparison sort consists of INIT(A, n) followed by MAIN(A, n). MAIN runs in O(n). What can you say about the worst-case running time of INIT?", explain: "The whole sort needs Ω(n lg n) in the worst case, and MAIN only contributes O(n), so INIT must be Ω(n lg n). (Exam Dec 2024.)" },
    { key: "counting-beats", topic: C, kind: "Beating the bound", answer: "It doesn't compare elements: it uses the keys as indices, assuming integers in 0..k", options: ["It doesn't compare elements: it uses the keys as indices, assuming integers in 0..k", "It is a comparison sort with a better constant", "It only works for already sorted input", "The bound only applies to the average case"], prompt: "Why can COUNTING-SORT beat the Ω(n lg n) lower bound?", explain: "The decision-tree bound only covers algorithms that learn about the order by comparing pairs. (Exam Dec 2025.)" },
  ],
  "counting-sort": [
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(n + k)", options: ["Θ(1)", "Θ(n)", "Θ(k)", "Θ(n + k)", "Θ(nk)", "Θ(lg n)"], prompt: "How much extra memory does COUNTING-SORT use?", explain: "The output array B[1:n] and the counting array C[0:k]." },
    { key: "backwards", topic: C, kind: "Why backwards?", answer: "To make it stable", options: ["To make it stable", "To make it faster", "To handle negative numbers", "It makes no difference"], prompt: "Why does the last loop of COUNTING-SORT go from j = n down to 1?", explain: "Equal keys are placed from the back of their block, so the last one seen goes last: the original order is kept. RADIX-SORT depends on this." },
  ],
  "radix-sort": [
    { key: "stable", topic: C, kind: "Why stable?", answer: "So that the order from the earlier (less significant) digits is kept among equal digits", options: ["So that the order from the earlier (less significant) digits is kept among equal digits", "To get Θ(n) per pass", "Because COUNTING-SORT is the only option", "It doesn't need to be stable"], prompt: "Why must the digit sort used by RADIX-SORT be stable?", explain: "After sorting on digit i, numbers with equal digit i must stay sorted by digits 1..i−1." },
    { key: "trace", topic: C, kind: "Trace two passes", answer: "100, 001, 110, 011", options: ["100, 001, 110, 011", "001, 100, 011, 110", "110, 100, 011, 001", "001, 011, 100, 110"], prompt: "RADIX-SORT on A = ⟨011, 110, 001, 100⟩ (3 digits each). What is A after the second pass?", explain: "Pass 1 (last digit): 110, 100, 011, 001. Pass 2 (middle digit, stable): 100, 001, 110, 011. (Exam Aug 2026.)" },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(n + k)", options: ["Θ(1)", "Θ(n + k)", "Θ(dn)", "Θ(nk)", "Θ(n lg n)", "Θ(d)"], prompt: "How much extra memory does RADIX-SORT use (with COUNTING-SORT as the digit sort)?", explain: "Each pass needs Θ(n + k), and the space is reused between passes." },
  ],
  "bucket-sort": [
    { key: "assume", topic: C, kind: "Assumption", answer: "The values are independent and uniformly distributed over [0, 1)", options: ["The values are independent and uniformly distributed over [0, 1)", "The values are distinct integers", "The values are almost sorted", "The values are integers in 0..k"], prompt: "What do we normally assume about the input to BUCKET-SORT?", explain: "Then each bucket gets O(1) elements on average, and the insertion sorts take Θ(n) in total. (Exam Dec 2024.)" },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(n)", extra: ["Θ(1)", "Θ(n²)"], prompt: "How much extra memory does BUCKET-SORT use?", explain: "n bucket lists holding the n elements." },
  ],
  "randomized-select": [
    { key: "one-side", topic: C, kind: "Why linear?", answer: "It recurses on only one side of the pivot", options: ["It recurses on only one side of the pivot", "It uses a better pivot rule", "It doesn't need to partition", "It stops after lg n levels"], prompt: "Why is RANDOMIZED-SELECT expected Θ(n) while RANDOMIZED-QUICKSORT is Θ(n lg n)?", explain: "Expected sizes shrink geometrically: n + 3n/4 + (3/4)²n + … = O(n)." },
  ],
  select: [
    { key: "fives", topic: C, kind: "Why groups of 5?", answer: "The median of medians has ≈ 3n/10 elements on each side, so T(n) ≤ T(n/5) + T(7n/10) + O(n) with 1/5 + 7/10 < 1", options: ["The median of medians has ≈ 3n/10 elements on each side, so T(n) ≤ T(n/5) + T(7n/10) + O(n) with 1/5 + 7/10 < 1", "Sorting 5 elements is the largest O(1) sort", "It makes the recursion depth exactly lg n", "Groups of 3 would be faster but less accurate"], prompt: "Why does SELECT work with groups of 5?", explain: "The two recursive calls together shrink the problem by a constant factor, so the total work is a geometric series: Θ(n)." },
  ],
  "max-heapify": [
    { key: "pre", topic: C, kind: "Precondition", answer: "The subtrees rooted at LEFT(i) and RIGHT(i) are max-heaps", options: ["The subtrees rooted at LEFT(i) and RIGHT(i) are max-heaps", "A is sorted", "A[i] is the largest element", "The whole array is already a max-heap"], prompt: "What must hold before calling MAX-HEAPIFY(A, i)?", explain: "Only A[i] may violate the heap property; MAX-HEAPIFY lets it float down." },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(1)", options: ["Θ(1)", "Θ(lg n)", "Θ(n)", "Θ(h²)"], prompt: "How much extra memory does an iterative MAX-HEAPIFY need?", explain: "It works in place. (The recursive version uses O(lg n) stack, but it is tail recursive.)" },
  ],
  "build-max-heap": [
    { key: "min-to-max", topic: C, kind: "Min-heap to max-heap", answer: "Yes — just run BUILD-MAX-HEAP on the array", options: ["Yes — just run BUILD-MAX-HEAP on the array", "No — that needs Ω(n lg n)", "Yes — reverse the array", "Only if n is a power of two"], prompt: "Your friend claims to turn a min-heap with n elements into a max-heap with the same elements in O(n) time. Possible?", explain: "BUILD-MAX-HEAP works on any array in Θ(n). (Exam Aug 2026.)" },
    { key: "why-half", topic: C, kind: "Why start at ⌊n/2⌋?", answer: "Nodes ⌊n/2⌋+1 … n are leaves, and children must be heaps before their parent is fixed", options: ["Nodes ⌊n/2⌋+1 … n are leaves, and children must be heaps before their parent is fixed", "The second half of the array is already sorted", "To get a Θ(n lg n) bound", "MAX-HEAPIFY only works on the first half"], prompt: "Why does BUILD-MAX-HEAP loop i = ⌊n/2⌋ downto 1?", explain: "Leaves are trivially heaps, and going bottom-up keeps MAX-HEAPIFY's precondition true." },
  ],
  "heap-by-inserts": [
    { key: "why-slower", topic: C, kind: "Why slower?", answer: "Keys bubble up from the bottom, where most nodes are; BUILD-MAX-HEAP moves keys down from the top, where few nodes are", options: ["Keys bubble up from the bottom, where most nodes are; BUILD-MAX-HEAP moves keys down from the top, where few nodes are", "MAX-HEAP-INSERT needs to sort the array first", "BUILD-MAX-HEAP skips half of the elements", "They are equally fast"], prompt: "Why isn't building a heap with n MAX-HEAP-INSERTs as fast as BUILD-MAX-HEAP?", explain: "About half the nodes are leaves, at depth lg n: Σ depth = Θ(n lg n), but Σ height = Θ(n). This week's snubletråd." },
  ],
  heapsort: [
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(1)", extra: ["Θ(n)", "Θ(lg n)"], prompt: "How much extra memory does HEAPSORT use?", explain: "It sorts in place: the sorted part grows at the end of the same array." },
    { key: "stable", topic: C, kind: "Stability", answer: "No", options: ["No", "Yes", "Only for distinct keys", "Only if built with MAX-HEAP-INSERT"], prompt: "Is HEAPSORT stable?", explain: "Moving the root to the end and sifting can reorder equal keys." },
  ],
  "heap-ops": [
    { key: "stack", topic: C, kind: "Stack from a heap", answer: "Give each new element a key one higher than the current maximum", options: ["Give each new element a key one higher than the current maximum", "Give each new element the key 0", "Use the element itself as its key", "It can't be done with a max-heap"], prompt: "How can you get the behaviour of a stack (LIFO) using a max-priority queue?", explain: "The most recently inserted element always has the largest key, so EXTRACT-MAX returns it. (Exam Dec 2024.)" },
    { key: "min-where", topic: C, kind: "Where is the minimum?", answer: "In one of the leaves", options: ["In one of the leaves", "At A[n]", "At A[2]", "Anywhere in the heap"], prompt: "Where can the smallest element of a max-heap (with distinct keys) be?", explain: "A node that has a child is larger than that child, so the minimum has no children." },
  ],
  "bst-ops": [
    { key: "proc", topic: C, kind: "What does it do?", answer: "Returns the node with the minimum key in the subtree rooted at x", options: ["Returns the node with the minimum key in the subtree rooted at x", "Returns the root of the tree", "Returns the successor of x", "Returns the height of the subtree"], prompt: "What does this procedure do?  while x.left ≠ NIL: x = x.left;  return x", explain: "TREE-MINIMUM: smaller keys are always to the left. (Exam Dec 2024.)" },
    { key: "succ", topic: C, kind: "Successor", answer: "The leftmost node in x's right subtree", options: ["The leftmost node in x's right subtree", "x's parent", "The rightmost node in x's left subtree", "x.right"], prompt: "Node x has a right subtree. Where is its successor?", explain: "The successor is the smallest key larger than x.key: the minimum of the right subtree." },
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(h)"], prompt: "How much memory does a binary search tree with n keys use?", explain: "One node per key with key, left, right and parent." },
  ],
  "inorder-tree-walk": [
    { key: "which", topic: C, kind: "Sorted output", answer: "In-order (left, node, right)", options: ["In-order (left, node, right)", "Pre-order (node, left, right)", "Post-order (left, right, node)", "Level order (BFS)"], prompt: "Which traversal of a binary search tree outputs the keys in sorted order?", explain: "By the BST property, everything in the left subtree comes before the node and everything in the right subtree after it." },
  ],
  "bst-height": [
    { key: "sorted", topic: C, kind: "Sorted inserts", answer: "n − 1 (a path)", options: ["n − 1 (a path)", "⌊lg n⌋", "n/2", "√n"], prompt: "What is the height of a BST built by inserting n keys in increasing order?", explain: "Each new key is larger than all previous ones and becomes the right child of the last one." },
  ],
  "cut-rod": [
    { key: "why-exp", topic: C, kind: "Why exponential?", answer: "It solves the same subproblems again and again (overlapping subproblems)", options: ["It solves the same subproblems again and again (overlapping subproblems)", "The problem has no optimal substructure", "It sorts the prices first", "Recursion is always exponential"], prompt: "Why does the naive recursive CUT-ROD take exponential time?", explain: "CUT-ROD(n) calls CUT-ROD(j) for every j < n, and so on: 2ⁿ calls but only n + 1 distinct subproblems." },
  ],
  "dp-cut-rod": [
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(n)", extra: ["Θ(n²)", "Θ(1)"], prompt: "How much memory does BOTTOM-UP-CUT-ROD (with the s array) use?", explain: "The arrays r[0:n] and s[1:n]." },
    { key: "reconstruct", topic: C, kind: "Reconstruct a solution", answer: "2, 3, 3", options: ["2, 3, 3", "8", "1, 1, 3, 3", "2, 6"], prompt: "Rod cutting gave r[0:8] = 0, 3, 7, 12, 15, 19, 24, 27, 31 and s[1:8] = 1, 2, 3, 1, 2, 3, 1, 2 (s[j] = length of the first piece). What are the pieces of an optimal cut of a rod of length 8?", explain: "s[8] = 2 leaves 6; s[6] = 3 leaves 3; s[3] = 3 leaves 0. (Exam Aug 2026.)" },
    { key: "dp-props", topic: C, kind: "When does DP apply?", answer: "Optimal substructure and overlapping subproblems", options: ["Optimal substructure and overlapping subproblems", "The greedy-choice property", "Independent subproblems of half the size", "A sorted input"], prompt: "Which two properties make a problem a good fit for dynamic programming?", explain: "Optimal substructure lets you build solutions from subsolutions; overlap means storing them saves work." },
  ],
  lcs: [
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(mn)", options: ["Θ(m + n)", "Θ(mn)", "Θ(min(m, n))", "Θ(m² n²)"], prompt: "How much memory does LCS-LENGTH use (with the b table for reconstruction)?", explain: "Two (m + 1) × (n + 1) tables. (The length alone can be computed with two rows: Θ(min(m, n)).)" },
    { key: "missing", topic: C, kind: "The recurrence", answer: "c[i − 1, j − 1] + 1", options: ["c[i − 1, j − 1] + 1", "max(c[i − 1, j], c[i, j − 1])", "c[i − 1, j − 1]", "c[i − 1, j] + c[i, j − 1]"], prompt: "In the LCS recurrence, what is c[i, j] when i, j > 0 and x_i = y_j?", explain: "If the last characters match, we never lose by using them: add 1 to the LCS of the shorter prefixes. (Exam Dec 2025.)" },
  ],
  knapsack: [
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(nW)", options: ["Θ(nW)", "Θ(n + W)", "Θ(W)", "Θ(2ⁿ)"], prompt: "How much memory does the bottom-up 0-1 KNAPSACK table use?", explain: "(n + 1) × (W + 1) entries. (The value alone needs only one row: Θ(W).)" },
    { key: "poly", topic: C, kind: "Polynomial?", answer: "No — it is pseudopolynomial: W can be exponential in the number of bits of the input", options: ["No — it is pseudopolynomial: W can be exponential in the number of bits of the input", "Yes — Θ(nW) is a polynomial", "Yes, as long as W ≤ 2ⁿ", "No — it is exponential in n"], prompt: "Is the Θ(nW) dynamic-programming algorithm for 0-1 knapsack a polynomial-time algorithm?", explain: "The input size counts lg W bits for W, and Θ(nW) = Θ(n · 2^lg W). (Learning goal M2.)" },
    { key: "greedy", topic: C, kind: "Why not greedy?", answer: "Taking the best value-per-weight item can waste capacity that another combination would fill better", options: ["Taking the best value-per-weight item can waste capacity that another combination would fill better", "Greedy algorithms can't handle weights", "The items must be sorted by weight instead", "It works for 0-1 knapsack too"], prompt: "Why doesn't the greedy value-per-weight strategy solve 0-1 knapsack?", explain: "Example: W = 50 with items (10, 60), (20, 100), (30, 120). Greedy takes items 1 and 2 (160), but items 2 + 3 give 220." },
  ],
  "activity-selector": [
    { key: "choice", topic: C, kind: "Greedy choice", answer: "The compatible activity that finishes first", options: ["The compatible activity that finishes first", "The activity that starts first", "The shortest activity", "The activity with the fewest overlaps"], prompt: "Which greedy choice is safe for the activity-selection problem?", explain: "Finishing first leaves as much room as possible for the rest. The others have counterexamples." },
  ],
  "fractional-knapsack": [
    { key: "calc", topic: C, kind: "Compute the optimum", answer: "68", options: ["68", "62", "77", "75"], prompt: "Fractional knapsack with values v = ⟨32, 30, 45⟩, weights w = ⟨8, 12, 15⟩ and capacity W = 20. What is the optimal total value?", explain: "Ratios 4, 2.5, 3. Take item 1 fully (8 kg, 32) and 12/15 of item 3 (36): 68. (Exam Aug 2026.)" },
  ],
  huffman: [
    { key: "merge", topic: C, kind: "Which trees are merged?", answer: "The two with the lowest frequencies", options: ["The two with the lowest frequencies", "The two with the highest frequencies", "The lowest and the highest", "The two most recently created"], prompt: "Which two trees does HUFFMAN merge in each iteration?", explain: "Rare characters should end up deepest, with the longest codewords." },
    { key: "len", topic: C, kind: "Codeword length", answer: "1", options: ["1", "2", "3", "4"], prompt: "Frequencies a = 8, b = 4, c = 2, d = 4. How long is a's codeword in a Huffman code?", explain: "Merge c with b or d (6), then the other 4 with 6 (10), then a with 10. a is a child of the root. (Inspired by exam Dec 2024.)" },
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(n²)"], prompt: "How much memory does HUFFMAN use for n characters?", explain: "The tree has 2n − 1 nodes, and the queue holds at most n." },
  ],
  "graph-repr": [
    { key: "choose", topic: C, kind: "Which representation?", answer: "Adjacency matrix", options: ["Adjacency matrix", "Adjacency lists", "Edge list", "They are equally good"], prompt: "Which representation is better for a dense graph where you often ask \"is (u, v) an edge?\"", explain: "Θ(1) lookup, and Θ(V²) memory is no worse than lists when E = Θ(V²)." },
  ],
  bfs: [
    { key: "pi", topic: C, kind: "The shared field", answer: "v.π — the predecessor (parent) in the tree the algorithm builds", options: ["v.π — the predecessor (parent) in the tree the algorithm builds", "v.d — the distance from the source", "v.color — the visit state", "v.key — the priority"], prompt: "BFS, DFS-VISIT, DAG-SHORTEST-PATHS, DIJKSTRA, BELLMAN-FORD and PRIM all set the same field v.x on every vertex. Which one?", explain: "The π pointers form the traversal tree, shortest-path tree or minimum spanning tree. (Exam Dec 2025.)" },
    { key: "measure", topic: C, kind: "Shortest in what sense?", answer: "Fewest edges", options: ["Fewest edges", "Smallest total weight", "Fewest vertices of high degree", "Lexicographically smallest"], prompt: "BFS finds shortest paths in what sense?", explain: "It ignores weights: v.d is the number of edges on a shortest path." },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(V)", options: ["Θ(V)", "Θ(E)", "Θ(V + E)", "Θ(V²)"], prompt: "How much extra memory does BFS use (beyond the graph itself)?", explain: "Colour, d and π for each vertex, and a queue holding at most V vertices." },
  ],
  dfs: [
    { key: "gray", topic: C, kind: "Edge to a GRAY vertex", answer: "A back edge — the graph has a cycle", options: ["A back edge — the graph has a cycle", "A tree edge", "A forward edge", "A cross edge"], prompt: "During DFS of a directed graph, you explore (u, v) and v is GRAY. What kind of edge is it?", explain: "GRAY vertices are exactly those on the current recursion stack, so v is an ancestor of u." },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(V)", options: ["Θ(V)", "Θ(E)", "Θ(V + E)", "Θ(lg V)"], prompt: "How much extra memory does DFS use?", explain: "Colour, d, f and π per vertex, and a recursion stack that can be V deep." },
  ],
  "topological-sort": [
    { key: "order", topic: C, kind: "Order", answer: "Decreasing finishing time", options: ["Decreasing finishing time", "Increasing discovery time", "Increasing finishing time", "Decreasing in-degree"], prompt: "TOPOLOGICAL-SORT outputs the vertices in order of…", explain: "For every edge (u, v) in a DAG, v finishes before u." },
    { key: "ham", topic: C, kind: "Hamiltonian path", answer: "Exactly one", options: ["Exactly one", "At least two", "It depends on the DFS order", "None"], prompt: "A DAG contains a directed Hamiltonian path (visiting every vertex once). How many topological orders does it have?", explain: "The path's edges force a complete order. (Exam Aug 2026.)" },
  ],
  scc: [
    { key: "add-edge", topic: C, kind: "Adding one edge", answer: "It can drop from n to 1", options: ["It can drop from n to 1", "It changes by at most 1", "It changes by at most 2", "It can't change"], prompt: "A directed graph has n vertices. How much can the number of strongly connected components change when you add one edge?", explain: "A directed path has n components; the edge from its end back to its start makes one cycle. (CLRS 20.5-1, exam Dec 2025.)" },
    { key: "second", topic: C, kind: "Second DFS", answer: "Decreasing finishing time from the first DFS", options: ["Decreasing finishing time from the first DFS", "Increasing finishing time from the first DFS", "Alphabetical order", "Increasing discovery time"], prompt: "In which order does STRONGLY-CONNECTED-COMPONENTS take the vertices in the main loop of its second DFS (on Gᵀ)?", explain: "Starting from the component that finished last keeps each DFS tree inside a single SCC." },
  ],
  "disjoint-set": [
    { key: "compression", topic: C, kind: "Path compression", answer: "Every node on the find path is made to point directly at the root", options: ["Every node on the find path is made to point directly at the root", "The shorter tree is linked under the taller one", "The root's rank is increased", "Nothing; only UNION changes pointers"], prompt: "In a disjoint-set forest, what happens to the parent pointers when FIND-SET uses path compression?", explain: "Later finds on these nodes take one step. (Exam Dec 2025.)" },
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(n)", extra: ["Θ(n lg n)", "Θ(m)"], prompt: "How much memory does a disjoint-set forest with n elements use?", explain: "A parent pointer and a rank per element." },
  ],
  kruskal: [
    { key: "safe", topic: C, kind: "Safe edge", answer: "The cut respects A: no edge in A crosses it", options: ["The cut respects A: no edge in A crosses it", "The cut splits V into two equal halves", "The edge is the globally lightest edge", "S contains the root vertex"], prompt: "When is it safe to add the lightest edge crossing a cut (S, V − S) to the edge set A built so far (GENERIC-MST)?", explain: "If the cut respects A, the light edge is safe (Theorem 21.1). (Exam Dec 2024.)" },
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(V + E)", options: ["Θ(V)", "Θ(E)", "Θ(V + E)", "Θ(V²)"], prompt: "How much memory does MST-KRUSKAL use?", explain: "The sorted edge list and a disjoint-set forest over V." },
  ],
  prim: [
    { key: "vs-dijkstra", topic: C, kind: "Prim vs. Dijkstra", answer: "Prim keys a vertex by its lightest edge into the tree; Dijkstra by its total distance from s", options: ["Prim keys a vertex by its lightest edge into the tree; Dijkstra by its total distance from s", "Prim uses a FIFO queue, Dijkstra a priority queue", "Prim only works on directed graphs", "There is no difference"], prompt: "MST-PRIM and DIJKSTRA look almost the same. What is the key difference?", explain: "Same traversal skeleton, different priority (pensumhefte appendix F)." },
  ],
  relax: [
    { key: "what", topic: C, kind: "What RELAX does", answer: "If v.d > u.d + w(u, v), set v.d = u.d + w(u, v) and v.π = u", options: ["If v.d > u.d + w(u, v), set v.d = u.d + w(u, v) and v.π = u", "Sets v.d = u.d + w(u, v) unconditionally", "Removes the edge (u, v) if it is too heavy", "Sets u.d = v.d − w(u, v)"], prompt: "What does RELAX(u, v, w) do?", explain: "It tests whether going through u improves the best known path to v." },
  ],
  "bellman-ford": [
    { key: "false", topic: C, kind: "When FALSE?", answer: "When a negative-weight cycle is reachable from s", options: ["When a negative-weight cycle is reachable from s", "When some vertex is unreachable from s", "When there is any negative edge", "When the graph has a cycle"], prompt: "When does BELLMAN-FORD return FALSE?", explain: "After |V| − 1 passes, an edge that can still be relaxed proves a reachable negative cycle." },
    { key: "passes", topic: C, kind: "Why |V| − 1 passes?", answer: "A shortest path has no cycles, so at most |V| − 1 edges; pass i fixes all paths of i edges", options: ["A shortest path has no cycles, so at most |V| − 1 edges; pass i fixes all paths of i edges", "Each pass fixes one vertex", "It is the depth of a BFS tree", "To detect negative cycles"], prompt: "Why does BELLMAN-FORD make |V| − 1 passes over the edges?", explain: "Path-relaxation property: once the edges of a shortest path have been relaxed in order, its endpoint's d is correct." },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(V)", options: ["Θ(V)", "Θ(E)", "Θ(VE)", "Θ(V²)"], prompt: "How much extra memory does BELLMAN-FORD use?", explain: "Just d and π for each vertex." },
  ],
  "dag-sp": [
    { key: "requires", topic: C, kind: "Requirement", answer: "The graph must be acyclic (negative weights are fine)", options: ["The graph must be acyclic (negative weights are fine)", "All weights must be non-negative", "The graph must be undirected", "There must be a path from s to every vertex"], prompt: "What does DAG-SHORTEST-PATHS require to be correct?", explain: "A topological order exists only without cycles; then every edge into u is relaxed before u's own edges." },
    { key: "dp", topic: C, kind: "Link to DP", answer: "Vertices in topological order are subproblems solved after everything they depend on", options: ["Vertices in topological order are subproblems solved after everything they depend on", "It uses memoization with a hash table", "It is a greedy algorithm", "There is no connection"], prompt: "How is DAG-SHORTEST-PATHS related to dynamic programming?", explain: "The subproblem graph of any DP is a DAG, solved in topological order (learning goal J10)." },
  ],
  dijkstra: [
    { key: "negative", topic: C, kind: "Negative edges", answer: "A vertex with the lowest estimate could still get a lower estimate after it has been extracted", options: ["A vertex with the lowest estimate could still get a lower estimate after it has been extracted", "The priority queue can't hold negative keys", "Negative edges create cycles", "RELAX doesn't work with negative weights"], prompt: "Why might DIJKSTRA give a wrong answer if some edge weights are negative?", explain: "Dijkstra assumes the extracted vertex's d is final; a negative edge found later could lower it. (Exam Dec 2025 — try the \"Negative edge\" preset.)" },
    { key: "trace", topic: C, kind: "Requirement", answer: "All edge weights must be non-negative", options: ["All edge weights must be non-negative", "The graph must be acyclic", "The graph must be connected", "No negative cycles"], prompt: "What does DIJKSTRA require of the graph to be correct?", explain: "No negative edges at all — \"no negative cycles\" is not enough." },
    { key: "mem", topic: M, kind: "Extra memory", answer: "Θ(V)", options: ["Θ(V)", "Θ(E)", "Θ(V + E)", "Θ(V²)"], prompt: "How much extra memory does DIJKSTRA use (binary heap)?", explain: "d, π and a heap position per vertex." },
  ],
  "floyd-warshall": [
    { key: "negative", topic: C, kind: "Negative weights", answer: "No negative-weight cycles", options: ["No negative-weight cycles", "No negative edges", "The graph must be acyclic", "Nothing — it always works"], prompt: "What is required for FLOYD-WARSHALL to give the correct answer if some edge weights are negative?", explain: "With a negative cycle, shortest paths aren't well defined. (Exam Aug 2026.)" },
    { key: "detect", topic: C, kind: "Detecting negative cycles", answer: "Some diagonal entry d_ii is negative", options: ["Some diagonal entry d_ii is negative", "Some entry is ∞", "The matrix is not symmetric", "Two rows are equal"], prompt: "How can you tell from FLOYD-WARSHALL's output that the graph has a negative-weight cycle?", explain: "A cycle through i with negative weight is a path from i to i shorter than 0." },
    { key: "mem", topic: M, kind: "Memory", answer: "Θ(V²)", options: ["Θ(V)", "Θ(V²)", "Θ(V³)", "Θ(V + E)"], prompt: "How much memory does FLOYD-WARSHALL need?", explain: "One n × n matrix is enough: it can be updated in place (CLRS ex. 23.2-4)." },
  ],
  "transitive-closure": [
    { key: "ops", topic: C, kind: "Operations", answer: "∨ (or) and ∧ (and)", options: ["∨ (or) and ∧ (and)", "max and +", "min and ·", "⊕ (xor) and ∧"], prompt: "TRANSITIVE-CLOSURE is FLOYD-WARSHALL with min and + replaced by…", explain: "t_ij ∨ (t_ik ∧ t_kj): there is a path if there already was one, or one through k." },
  ],
  "apsp-repeated": [
    { key: "sparse", topic: C, kind: "Sparse graphs", answer: "Running DIJKSTRA from every vertex", options: ["Running DIJKSTRA from every vertex", "FLOYD-WARSHALL", "Running BELLMAN-FORD from every vertex", "Running BFS from every vertex"], prompt: "For a sparse graph (E = O(V)) with non-negative weights, which all-pairs approach is asymptotically fastest?", explain: "V × O((V + E) lg V) = O(V² lg V), better than Θ(V³)." },
  ],
  "ford-fulkerson": [
    { key: "residual", topic: C, kind: "Residual capacity", answer: "2", options: ["2", "3", "5", "8"], prompt: "Edge u → v carries flow 3 with capacity 5 (written 3/5). What is the residual capacity c_f(u, v)?", explain: "c(u, v) − f(u, v) = 5 − 3 = 2. (Exam Dec 2024.)" },
    { key: "backward", topic: C, kind: "Backward residual edge", answer: "f(v, u): the flow on (v, u) that can be cancelled", options: ["f(v, u): the flow on (v, u) that can be cancelled", "c(v, u) − f(v, u)", "c(v, u)", "0"], prompt: "If (v, u) ∈ E (and (u, v) ∉ E), what is c_f(u, v)?", explain: "Sending flow from u to v here means cancelling flow on (v, u). (Exam Dec 2025.)" },
    { key: "integral", topic: C, kind: "Integrality", answer: "Ford-Fulkerson finds an integral flow, but other maximum flows may have fractional edge flows", options: ["Ford-Fulkerson finds an integral flow, but other maximum flows may have fractional edge flows", "Every maximum flow has integer flow on every edge", "The value is an integer, but Ford-Fulkerson may give fractional edge flows", "Nothing can be said"], prompt: "All capacities are integers. Which statement is true?", explain: "Integrality theorem: there is an integral max flow, and Ford-Fulkerson finds one. Averaging two different integral max flows can give fractions. (Exam Aug 2026.)" },
    { key: "mincut", topic: C, kind: "Min cut", answer: "The vertices reachable from s in the final residual network", options: ["The vertices reachable from s in the final residual network", "The vertices adjacent to s", "The vertices on the last augmenting path", "The vertices with no incoming flow"], prompt: "After FORD-FULKERSON finishes, how do you find a minimum cut (S, T)?", explain: "No augmenting path exists, so t is not reachable; every edge out of S is saturated (max-flow min-cut)." },
  ],
  "edmonds-karp": [
    { key: "which", topic: C, kind: "Which path?", answer: "A shortest augmenting path (fewest edges), found by BFS", options: ["A shortest augmenting path (fewest edges), found by BFS", "The path with the largest bottleneck", "Any path, found by DFS", "The path with the lowest total capacity"], prompt: "Which augmenting path does EDMONDS-KARP choose?", explain: "BFS in the residual network. This bounds the number of augmentations by O(VE), independent of the capacities." },
  ],
  "bipartite-matching": [
    { key: "why", topic: C, kind: "Why it works", answer: "The integrality theorem gives an integral max flow, which uses each vertex at most once", options: ["The integrality theorem gives an integral max flow, which uses each vertex at most once", "Bipartite graphs have no cycles", "BFS always finds the matching directly", "Flows are always unique"], prompt: "Why does a maximum flow in the unit-capacity network give a maximum bipartite matching?", explain: "With integral flow, each left vertex sends 0 or 1 unit to exactly one right vertex: a matching of size |f|." },
  ],
};

export const LEARN: Record<string, LearnEntry> = {
  "asymptotic-notation": {
    why: [
      "O gives an upper bound, Ω a lower bound and Θ both. They describe functions — so they can be applied to the best, average or worst case alike.",
      "Count how many times the innermost statement runs. Nested loops multiply; consecutive loops add, and the largest term wins.",
      "Geometric sums are dominated by their largest term: 1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1 = Θ(2ᵏ). Arithmetic sums are quadratic: 1 + 2 + … + n = n(n+1)/2.",
    ],
    space: "—",
  },
  "insertion-sort": {
    why: [
      "The outer loop runs n − 1 times. The inner while loop shifts one element per inversion (a pair that is out of order).",
      "Sorted input has no inversions: each iteration does one comparison, Θ(n). Reversed input has n(n−1)/2 inversions: Θ(n²). A random permutation has n(n−1)/4 on average: still Θ(n²).",
      "So the running time is Θ(n + I) for I inversions — insertion sort is fast on nearly sorted data.",
    ],
    space: "In place: Θ(1) extra memory.",
    tips: ["Watch the growth chart: sorted input gives a straight line, reversed input a parabola."],
  },
  "hash-chaining": {
    why: [
      "Computing h(k) is O(1). A search then scans a single chain.",
      "Under independent uniform hashing the expected chain length is α = n/m, so a search costs Θ(1 + α). If the table grows with the data (m = Θ(n)), that's O(1).",
      "Worst case, every key hashes to the same slot and a search scans all n keys.",
    ],
    space: "Θ(m + n): the slot array plus one list node per key.",
  },
  "dynamic-array": {
    why: [
      "Most appends cost 1. When the table is full, all items are copied — Θ(n) for that one append.",
      "With doubling, copies happen at sizes 1, 2, 4, …, so n appends copy fewer than 2n items in total: Θ(1) amortized per append.",
      "Growing by a constant c instead triggers a copy every c appends, costing about n²/(2c) in total — Θ(n) amortized.",
    ],
    space: "Θ(n): fewer than 2n slots right after a doubling.",
  },
  "linked-list": {
    why: ["Searching must follow next pointers one at a time: Θ(n) in the worst case.", "Inserting at the head or splicing out a known node only changes a constant number of pointers: Θ(1)."],
    space: "Θ(n): one node per element with two pointers.",
  },
  bisect: {
    why: ["Each call does a constant amount of work and halves the range: T(n) = T(n/2) + Θ(1).", "After k calls, n/2ᵏ elements remain, so at most ⌊lg n⌋ + 1 calls — unless the midpoint hits v early (best case Θ(1))."],
    space: "Θ(lg n) call stack for the recursive version, Θ(1) iteratively.",
  },
  merge: {
    why: ["Every iteration places exactly one element into A[k], so merging n elements takes Θ(n), whatever the input."],
    space: "Θ(n) for the copies L and R.",
  },
  "merge-sort": {
    why: [
      "Recursion tree: the root merges n elements, the two children n/2 each, the four grandchildren n/4 each… every level costs Θ(n) in total.",
      "Halving until size 1 gives lg n + 1 levels: Θ(n lg n). The structure doesn't depend on the input, so best = worst = Θ(n lg n).",
    ],
    space: "Θ(n) auxiliary arrays plus Θ(lg n) stack — not in place.",
  },
  partition: {
    why: ["One pass with j from p to r − 1, doing constant work per element: Θ(n)."],
    space: "In place, Θ(1).",
  },
  quicksort: {
    why: [
      "Each level of recursion does Θ(n) partitioning work in total. The question is how many levels there are.",
      "Balanced splits (or any constant proportion, even 9 : 1) give O(lg n) levels: Θ(n lg n).",
      "Splits of n − 1 : 0 give n levels: Θ(n²). With the last element as pivot this happens on sorted input and when all elements are equal.",
    ],
    space: "In place, but the call stack is Θ(lg n) for balanced splits and Θ(n) in the worst case.",
    tips: ["Try the \"Sorted\" and \"All equal\" buttons and watch the depth reach n."],
  },
  "randomized-quicksort": {
    why: [
      "Elements zᵢ and zⱼ (ith and jth smallest) are compared only if one of them is the first pivot chosen from zᵢ … zⱼ: probability 2/(j − i + 1).",
      "Summing over all pairs gives about 2n ln n ≈ 1.39 n lg n expected comparisons, for every input.",
      "The worst case is still Θ(n²) (very unlikely), and all-equal input is still quadratic because every pivot gives an n − 1 : 0 split.",
    ],
    space: "Expected Θ(lg n) call stack.",
  },
  recurrences: {
    why: [
      "Recursion tree: write the cost f(size) at each node and sum level by level. Three patterns: the level totals shrink (the root dominates), stay equal (multiply by the number of levels), or grow (the leaves dominate).",
      "The master theorem for T(n) = aT(n/b) + f(n) compares f(n) with n^log_b a, the number of leaves.",
      "T(n) = T(n − 1) + f(n) has n levels with one node each: just sum f. T(n) = 2T(n − 1) + Θ(1) doubles the nodes per level: Θ(2ⁿ).",
    ],
    space: "—",
  },
  "comparison-lower-bound": {
    why: [
      "A comparison sort is a binary decision tree: each comparison has two outcomes, and each leaf is one output order.",
      "All n! orders must be possible leaves, and a binary tree of height h has at most 2ʰ leaves. So h ≥ lg(n!) = Θ(n lg n) — a lower bound on the worst case.",
    ],
    space: "—",
  },
  "counting-sort": {
    why: ["Four simple loops: over k + 1 counters, n elements, k counters and n elements again: Θ(n + k).", "No element is ever compared with another — the keys are used as array indices."],
    space: "Θ(n + k) for B and C.",
  },
  "radix-sort": {
    why: ["d passes of a stable Θ(n + k) sort: Θ(d(n + k)). With d constant and k = O(n), that is linear.", "Correctness relies on stability: after pass i, the numbers are sorted by their last i digits."],
    space: "Θ(n + k), reused across passes.",
  },
  "bucket-sort": {
    why: ["Distributing and concatenating are Θ(n). The insertion sorts cost Σ O(nᵢ²) for bucket sizes nᵢ.", "With uniformly distributed input, E[nᵢ²] = 2 − 1/n, so the expected total is Θ(n). If everything lands in one bucket: Θ(n²)."],
    space: "Θ(n) for the buckets.",
  },
  "randomized-select": {
    why: ["After partitioning, recurse into one side only. A random pivot usually removes a constant fraction, so the work is n + cn + c²n + … = O(n) in expectation.", "Unlucky pivots shrink the range by one each time: Θ(n²) worst case."],
    space: "Expected Θ(lg n) stack (Θ(1) if written as a loop).",
  },
  select: {
    why: ["The median of medians is guaranteed to have about 3n/10 elements on each side.", "So T(n) ≤ T(n/5) + T(7n/10) + Θ(n). Since 1/5 + 7/10 = 9/10 < 1, level totals shrink geometrically: Θ(n) worst case."],
    space: "Θ(n) for the medians and partitions in this version (Θ(lg n) stack in the in-place version).",
  },
  "max-heapify": {
    why: ["The key moves down one level per step, along a single root-to-leaf path: O(h) = O(lg n).", "If A[i] is already at least as large as its children: Θ(1)."],
    space: "Θ(1) (tail recursion).",
  },
  "build-max-heap": {
    why: [
      "There are about n/2^(h+1) nodes of height h, and MAX-HEAPIFY on them costs O(h).",
      "Σ (n/2^(h+1)) · h = O(n · Σ h/2ʰ) = O(n), since Σ h/2ʰ = 2. Most nodes are near the bottom, where sifting down is cheap.",
    ],
    space: "In place, Θ(1).",
    tips: ["This is the week's snubletråd: BUILD-MAX-HEAP is not the same as n × MAX-HEAP-INSERT."],
  },
  "heap-by-inserts": {
    why: ["Each insert can bubble from a leaf up to the root: up to ⌊lg i⌋ swaps for the ith insert.", "Σ lg i = lg(n!) = Θ(n lg n). Increasing input hits this every time."],
    space: "In place, Θ(1).",
  },
  heapsort: {
    why: ["BUILD-MAX-HEAP: Θ(n). Then n − 1 rounds of swap-root-to-end + MAX-HEAPIFY: O(lg n) each.", "Total O(n lg n), and Θ(n lg n) in the worst case."],
    space: "In place, Θ(1). Not stable.",
  },
  "heap-ops": {
    why: ["MAXIMUM just reads A[1]: Θ(1).", "INSERT and INCREASE-KEY move a key up one path, and EXTRACT-MAX moves one down: O(lg n) each, since the heap is a complete binary tree."],
    space: "Θ(n).",
  },
  "bst-ops": {
    why: ["SEARCH, MINIMUM, MAXIMUM, SUCCESSOR, PREDECESSOR, INSERT and DELETE all follow one path down (or up) the tree: O(h).", "h ranges from ⌊lg n⌋ (balanced) to n − 1 (a path). Random insertion order gives expected height Θ(lg n); balanced trees (red-black, AVL) guarantee it."],
    space: "Θ(n).",
  },
  "inorder-tree-walk": {
    why: ["Each node is printed once with constant work, and there are n + 1 NIL calls: Θ(n)."],
    space: "Θ(h) call stack.",
  },
  "bst-height": {
    why: ["Inserting into a tree of height h costs O(h). Sorted input builds a path: Σ i = Θ(n²) to build.", "A random order gives expected height Θ(lg n), so building takes Θ(n lg n) on average — the same comparisons as quicksort."],
    space: "Θ(n).",
  },
  "cut-rod": {
    why: ["T(n) = 1 + Σ_{j=0}^{n−1} T(j) gives T(n) = 2ⁿ: the recursion tree has a node for every way to cut the rod.", "Only n + 1 distinct subproblems exist — the red nodes are repeats."],
    space: "Θ(n) call stack.",
  },
  "dp-cut-rod": {
    why: ["n subproblems; subproblem j tries j first cuts: Σ j = n(n+1)/2 = Θ(n²).", "Memoized (top-down) and bottom-up solve exactly the same subproblems with the same asymptotic cost."],
    space: "Θ(n) for r and s.",
  },
  lcs: {
    why: ["The table has (m + 1)(n + 1) entries, each computed in Θ(1) from three neighbours: Θ(mn).", "PRINT-LCS follows arrows from (m, n), and each step decreases i or j: O(m + n)."],
    space: "Θ(mn) for c and b (Θ(min(m, n)) if only the length is needed).",
  },
  knapsack: {
    why: ["One table entry per (item i, capacity w): (n + 1)(W + 1) entries, Θ(1) each → Θ(nW).", "But W is a number in the input, written with only lg W bits. Doubling the bit length squares W, so the algorithm is pseudopolynomial, not polynomial (pensumhefte appendix E)."],
    space: "Θ(nW) for the full table, Θ(W) for the value only.",
  },
  "activity-selector": {
    why: ["After sorting by finish time, each activity is checked once against the last chosen one: Θ(n).", "Sorting first costs Θ(n lg n) and dominates."],
    space: "Θ(n) for the output.",
  },
  "fractional-knapsack": {
    why: ["Sort by value per weight: Θ(n lg n). Then one pass taking items greedily: Θ(n)."],
    space: "Θ(n).",
  },
  huffman: {
    why: ["n − 1 merges, each with two EXTRACT-MINs and one INSERT on a binary heap: O(lg n) each.", "Plus O(n) to build the initial heap: O(n lg n) in total."],
    space: "Θ(n): 2n − 1 tree nodes.",
  },
  "graph-repr": {
    why: ["Lists store each edge once (twice if undirected): Θ(V + E). Scanning all neighbours of u costs Θ(deg u), and so does checking for a single edge.", "A matrix always has V² entries. An edge lookup is Θ(1), but listing u's neighbours means scanning a whole row: Θ(V)."],
    space: "Lists Θ(V + E), matrix Θ(V²).",
  },
  bfs: {
    why: ["Each vertex is enqueued and dequeued at most once: O(V).", "Each adjacency list is scanned once, when its vertex is dequeued: O(E) in total.", "So O(V + E). With an adjacency matrix, finding the neighbours costs Θ(V) per vertex: Θ(V²)."],
    space: "Θ(V) for colours, d, π and the queue.",
  },
  "print-path": {
    why: ["PRINT-PATH follows π pointers from v back to s, one call per vertex on the path: O(V)."],
    space: "O(V) call stack.",
  },
  dfs: {
    why: ["DFS-VISIT is called exactly once per vertex (only on WHITE vertices), and scans that vertex's adjacency list once.", "Σ |Adj[u]| = E, plus the main loop over V: Θ(V + E)."],
    space: "Θ(V): colours, times, π, and a recursion stack up to V deep.",
  },
  "topological-sort": {
    why: ["One DFS, Θ(V + E), plus O(1) per vertex to put it at the front of the list."],
    space: "Θ(V).",
  },
  scc: {
    why: ["Two DFS passes (Θ(V + E) each) plus building Gᵀ (Θ(V + E))."],
    space: "Θ(V + E) for Gᵀ.",
  },
  "disjoint-set": {
    why: [
      "Without heuristics, trees can become paths: a FIND-SET costs Θ(n).",
      "Union by rank alone keeps heights at O(lg n). Path compression flattens the paths it walks.",
      "Together, m operations cost O(m α(n)), where α(n) ≤ 4 for any realistic n — the growth chart shows the difference.",
    ],
    space: "Θ(n): parent and rank per element.",
  },
  kruskal: {
    why: ["Sorting the edges takes O(E lg E) = O(E lg V), since E < V².", "Then 2E FIND-SETs and V − 1 UNIONs: O(E α(V)). Sorting dominates."],
    space: "Θ(V + E).",
  },
  prim: {
    why: ["V EXTRACT-MINs and up to E DECREASE-KEYs.", "Binary heap: O(lg V) each → O((V + E) lg V) = O(E lg V) for a connected graph.", "Fibonacci heap: DECREASE-KEY is O(1) amortized → O(E + V lg V)."],
    space: "Θ(V) for keys, π and the queue.",
  },
  relax: {
    why: ["One comparison and at most two assignments: Θ(1). (With a priority queue, the DECREASE-KEY it triggers costs extra.)"],
    space: "Θ(1).",
  },
  "bellman-ford": {
    why: ["|V| − 1 passes, each relaxing all |E| edges, plus a final checking pass: O(VE).", "Why |V| − 1 passes: a shortest path has at most |V| − 1 edges, and pass i makes every shortest path of ≤ i edges correct."],
    space: "Θ(V).",
  },
  "dag-sp": {
    why: ["Topological sort Θ(V + E), then every edge is relaxed exactly once: Θ(V + E).", "This is dynamic programming: in topological order, each vertex is handled after all its predecessors."],
    space: "Θ(V).",
  },
  dijkstra: {
    why: ["V EXTRACT-MINs + at most E DECREASE-KEYs (one per edge relaxation).", "Binary heap: O((V + E) lg V). Fibonacci heap: O(V lg V + E). A plain array: O(V) per EXTRACT-MIN → O(V² + E) = O(V²), best for dense graphs."],
    space: "Θ(V).",
  },
  "floyd-warshall": {
    why: ["Three nested loops over k, i, j with constant work: exactly n³ steps — Θ(V³), independent of E.", "Round k allows k as an intermediate vertex. Since row k and column k don't change in round k, one matrix can be updated in place."],
    space: "Θ(V²).",
  },
  "transitive-closure": {
    why: ["Same triple loop as FLOYD-WARSHALL, with boolean operations: Θ(V³)."],
    space: "Θ(V²).",
  },
  "apsp-repeated": {
    why: ["Running a single-source algorithm V times multiplies its cost by V.", "V × DIJKSTRA: O(V(V + E) lg V) with a binary heap, O(V² lg V + VE) with a Fibonacci heap — better than V³ for sparse graphs.", "V × BELLMAN-FORD: O(V²E), which is O(V⁴) for dense graphs."],
    space: "Θ(V²) for the output.",
  },
  "ford-fulkerson": {
    why: ["Each iteration finds a path in the residual network in O(E) and increases the flow by at least 1 (integer capacities).", "So at most |f*| iterations: O(E |f*|). That can be huge when the capacities are large — the running time depends on the numbers, not just the graph."],
    space: "Θ(V + E) for flows and the residual network.",
  },
  "edmonds-karp": {
    why: ["BFS finds shortest augmenting paths. The shortest-path distance to each vertex never decreases, and each edge can be critical (saturated) only O(V) times.", "So there are O(VE) augmentations, each costing O(E): O(VE²), no matter how large the capacities are."],
    space: "Θ(V + E).",
  },
  "bipartite-matching": {
    why: ["The max flow is at most min(|L|, |R|) = O(V), so FORD-FULKERSON does O(V) augmentations of O(E) each: O(VE)."],
    space: "Θ(V + E).",
  },
};
