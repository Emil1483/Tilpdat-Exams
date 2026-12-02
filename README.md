# Algdat Trainer

Practice app for TDT4120 Algoritmer og datastrukturer, based on the 2026 pensumhefte, CLRS 4th ed. and past exams.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Pages

- **/algorithms**: every algorithm in the course, grouped by lecture.
- **/algorithms/[id]**: one page per algorithm, with:
  - a step-through animation with editable input,
  - pseudocode with the current line highlighted,
  - explanations of running time and memory use,
  - a growth experiment that measures operation counts against reference curves,
  - exam-style questions and links.
- **/practice**: you choose the lectures, algorithms, topics (running time, memory, concepts), which questions and how many. Every question shows the algorithm's animation underneath.
- **/**: dashboard with your mastery score over time, broken down by lecture and topic.

## Mastery

A question is mastered when your last 3 answers to it were correct, and a miss resets it. There is no schedule; you decide what to practise. Progress is stored in `localStorage`; use Export/Import on the dashboard to back it up.

## Structure

- `src/lib/data.ts`: lectures, algorithms and running-time questions.
- `src/lib/learn.ts`: explanations, memory and concept questions, links.
- `src/lib/srs.ts`: mastery tracking and session building.
- `src/viz/core.ts`: scene types, the frame recorder and graph helpers.
- `src/viz/algos/*.ts`: one tracer per algorithm. It runs the real algorithm and records frames and counters.
- `src/viz/Player.tsx`, `SceneView.tsx`, `GrowthChart.tsx`: the player, the scene renderers and the growth chart.
- `src/viz/registry.ts`: maps algorithms to visualizers and sets a starting input for specific questions.
