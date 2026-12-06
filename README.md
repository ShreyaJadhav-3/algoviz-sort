# AlgoViz Sort: Sorting Algorithm Visualizer

**See how six sorting algorithms work, step by step, on a real-world hotel catalogue, then measure how they scale.**

[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-60_passing-10b981)
[![Live demo](https://img.shields.io/badge/demo-algoviz--sort.vercel.app-000000?logo=vercel&logoColor=white)](https://algoviz-sort.vercel.app/)

**🔗 Live demo:** [algoviz-sort.vercel.app](https://algoviz-sort.vercel.app/)

![Quick Sort mid-run: bars, live pseudocode and counters](docs/screenshots/visualizer.png)

---

## Why this project

Most sorting visualizers animate random bars. This one sorts something a user would actually sort: **hotels by price, rating or name**, the way a travel or e-commerce product does. That framing makes two things visible that random bars hide:

1. **The algorithm you choose depends on your data.** Real catalogues are often *nearly sorted* (yesterday's sorted list plus a few price changes). On that input Insertion Sort runs in almost linear time, while a naive Quick Sort collapses to O(n²).
2. **Big-O is something you can measure.** The Benchmark Lab runs every algorithm on the same inputs up to n = 8,000 and plots the curves against the theoretical n²/2 and n log₂ n lines.

## Features

### Sort Explorer
- **6 algorithms:** Bubble (with early exit), Selection, Insertion, Merge, Quick (Lomuto) and Heap Sort.
- **Full playback control:** play/pause, step forward *and backward*, a draggable timeline, jump to end, and a speed control from 2 to 4,000 steps per second.
- **Live pseudocode:** the line being executed is highlighted on every step.
- **Narrated steps:** a console line explains each operation, e.g. `Compare A[27] (₹2,494) with A[39] (₹22,331)`.
- **Live counters:** comparisons, swaps and array writes, shown next to n²/2 and n log₂ n for the current n.
- **Two views:** classic bars, or the actual hotel cards moving into place.
- **Colour-coded states:** comparing, swapping, writing, pivot/key, final position, and dimming outside the active sub-array (Merge and Quick Sort).
- **Realistic inputs:** search, price, rating and availability filters; 10 to 200 hotels; starting order *random, nearly sorted, reversed* or *already sorted*.

### Performance analysis (after each run)
- Compute time of the algorithm itself (measured separately from the animation), comparisons, swaps, writes and steps.
- An auto-generated explanation of what the run shows, for example the Quick Sort worst case on sorted input or the Insertion Sort best case on nearly sorted input.
- A **head-to-head table** that runs all six algorithms on the exact same hotels and ranks them by total work.
- The sorted hotel list itself, with rank badges.

![Performance analysis and head-to-head ranking](docs/screenshots/performance.png)

### Benchmark Lab
- Runs every algorithm on n = 250 … 8,000 in a **Web Worker**, so the UI never freezes.
- Five input patterns: random, nearly sorted, reversed, already sorted, few unique values.
- Switch the metric between comparisons, array writes and time; linear or log scale.
- Theoretical **n²/2** and **n log₂ n** reference curves, plus the browser's native `Array.prototype.sort` as a timing baseline.
- Hover crosshair with exact values, a full results table, and a complexity cheat sheet (best/average/worst/space, stability, in-place, when to use each).

![Benchmark Lab: comparisons as n grows](docs/screenshots/benchmark-lab.png)

### Product polish
- **Shareable links:** the URL stores algorithm, field, direction, starting order, size, dataset seed and view, so a link reopens the exact same run.
- **Reproducible data:** hotels are generated from a seeded PRNG (mulberry32); "New data" picks a new seed.
- **Dark mode**, saved per browser and defaulting to the OS setting.
- **Keyboard shortcuts:** `Space` play/pause · `←` `→` step · `Shift` + arrow for ×10 · `Home` / `End`.

![Dark mode, Heap Sort](docs/screenshots/dark-mode.png)

## What the numbers show

Measured in the Benchmark Lab on random input, n = 4,000:

| Algorithm | Comparisons |
|---|---:|
| Merge Sort | 42,826 |
| Quick Sort | ~55,000 |
| Heap Sort | ~83,400 |
| Insertion Sort | 4,049,809 |
| Bubble Sort | 7,997,790 |
| Selection Sort | 7,998,000 |

Selection Sort does **187× more comparisons** than Merge Sort at n = 4,000, and the gap doubles every time n doubles. Switch the input to *already sorted* and the ranking flips: Bubble and Insertion Sort finish in one O(n) pass, while Quick Sort with a last-element pivot does the full n(n−1)/2 comparisons. A unit test asserts that worst case exactly.

## Architecture

```
src/
├── algorithms/          One file per algorithm + a registry
│   ├── types.ts         SortEvent, AlgorithmMeta, CompareFn
│   ├── bubbleSort.ts …  Generator that sorts in place and yields events
│   └── index.ts         ALGORITHMS registry (add an algorithm = 1 file + 1 line)
├── engine/
│   ├── runner.ts        Runs an algorithm, counts or records its events
│   ├── timeline.ts      Seekable recording with keyframes (step back / scrub)
│   ├── patterns.ts      Input distributions (random, nearly sorted, …)
│   └── random.ts        Seeded PRNG + shuffle
├── workers/             Benchmark Web Worker + typed message protocol
├── hooks/usePlayer.ts   requestAnimationFrame playback at N steps/second
├── context/             App state, URL sync, theme
├── components/          Sidebar, VisualizationEngine, PerformanceDashboard,
│                        BenchmarkLab, LineChart (dependency-free SVG), HotelGrid
├── data/mockHotels.ts   Seeded hotel catalogue
├── utils/compare.ts     Comparators for price / rating / name
└── __tests__/           Vitest suite (60 tests)
```

### Key design decisions

**1. One algorithm, three consumers (event-sourced algorithms).**
Each algorithm is a TypeScript generator that sorts an array in place and `yield`s a small event for every primitive operation: `compare`, `swap`, `overwrite`, `pivot`, `sorted` or `note`. The *same* generator is:
- **replayed** by the visualizer to draw frames,
- **counted** (never stored) by the Benchmark Lab, keeping memory flat at n = 8,000,
- **verified** by the unit tests.

What you watch is exactly the code that is measured and tested. There is no separate "animation version" that could drift.

**2. A seekable timeline with keyframes.**
Stepping backwards needs past states, but storing a full array copy for each of ~30,000 Bubble Sort steps wastes memory. The timeline works like a video codec: it keeps the event log plus a full snapshot every 256 events. Any frame is rebuilt by restoring the nearest keyframe and replaying at most 255 events, which makes seeking O(n + 256) with about 1/256 of the memory.

**3. Benchmarks off the main thread.**
A 4,000-item Bubble Sort on reversed input is about 16 million operations. Running it in a Web Worker keeps the page responsive and streams results to the chart cell by cell.

**4. Iterative Quick Sort.**
In JavaScript, nested `yield*` delegation costs O(depth) on every resumed event. On sorted input Quick Sort's recursion depth reaches n, so a recursive generator becomes O(n³) in practice. The partition loop uses an explicit stack instead.

**5. Correctness is tested, not assumed.**
The Vitest suite checks every algorithm against `Array.prototype.sort` on all five input patterns and sizes 0 to 257, on every hotel field and direction. It also checks:
- stability is declared correctly (unstable sorts must actually reorder ties),
- seeking the timeline to any frame equals sequential replay,
- the input array is never mutated,
- known complexity bounds hold: Bubble and Insertion Sort make exactly n − 1 comparisons on sorted input, Selection Sort makes at most n − 1 swaps, Merge Sort stays within n log₂ n, and Quick Sort's sorted-input worst case is exactly n(n−1)/2.

## Algorithms at a glance

| Algorithm | Best | Average | Worst | Space | Stable | Good for |
|---|---|---|---|---|---|---|
| Bubble | O(n) | O(n²) | O(n²) | O(1) | Yes | Teaching; checking if data is already sorted |
| Selection | O(n²) | O(n²) | O(n²) | O(1) | No | Few writes (≤ n − 1 swaps) |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | Yes | Small or nearly sorted data; used inside TimSort |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes | Stable multi-key sorts, linked lists, external sorting |
| Quick | O(n log n) | O(n log n) | O(n²) | O(log n) | No | General in-memory sorting (with a good pivot) |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | No | Guaranteed worst case, O(1) memory, top-k queries |

## Tech stack

| Layer | Technology |
|---|---|
| UI | React 19 (function components, hooks, Context) |
| Language | TypeScript 5.9 (strict mode) |
| Build / dev server | Vite 8 |
| Styling | CSS Modules + CSS custom properties (light and dark themes) |
| Charts | Hand-written SVG (no chart library) |
| Concurrency | Web Worker (ES module worker via Vite) |
| Testing | Vitest |
| Linting | ESLint 9 + typescript-eslint + React Hooks rules |
| CI | GitHub Actions: type-check, lint, test, build |
| Hosting | Vercel ([algoviz-sort.vercel.app](https://algoviz-sort.vercel.app/)) |

See **[docs/Tech_Stack.docx](docs/Tech_Stack.docx)** for the full breakdown and the reasoning behind each choice.

## Run locally

Requires Node.js 20.19+ (or 22.12+).

```bash
git clone https://github.com/ShreyaJadhav-3/algoviz-sort.git
cd algoviz-sort
npm install
npm run dev          # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm test` | Run the unit tests once (`npm run test:watch` to watch) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript project build, no emit |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run check` | Everything CI runs, in one command |

## 2-minute demo script

1. **Sort Explorer → Quick Sort, 40 hotels, by price.** Press `Space`. Point at the highlighted pseudocode line and the narrated console as the pivot partitions the list.
2. **Pause and press `←` a few times.** Stepping backwards is possible because of the keyframed timeline.
3. **Press `End`.** Walk through the performance panel and the head-to-head table: same hotels, all six algorithms.
4. **Set Starting order to "Already sorted" and run Quick Sort again.** The insight panel explains the O(n²) worst case.
5. **Switch to Insertion Sort on "Nearly sorted".** About n comparisons: why TimSort uses it.
6. **Benchmark Lab.** Show the quadratic curves pulling away from n log₂ n, then switch the input to *already sorted* and watch the ranking flip.
7. **Click the link icon.** The copied URL reopens this exact configuration.

## Roadmap

- Randomised and median-of-three pivots, and 3-way partitioning for many duplicate keys.
- Counting, radix and TimSort, so non-comparison sorts can be compared too.
- Side-by-side "race" mode: two algorithms animating on the same data.
- Multi-key stable sorting (price, then rating) to demonstrate stability visually.
- Sound feedback and an accessibility audit for screen readers.

