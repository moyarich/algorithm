# Algorithm

An interactive course in data structures and algorithms, with Python examples and native MDX lessons rendered by a React documentation application.

## Getting started

Use Node.js 22.20 or newer and pnpm (see `packageManager` in `package.json`).

```sh
corepack enable
pnpm install
pnpm dev
```

## Development

```sh
pnpm run typecheck
pnpm test
pnpm run build
pnpm run test:watch
```

The production site is generated in `apps/playground/dist`. GitHub Pages builds with pnpm.

## Repository structure

- `docs/`: course pages in MDX, grouped into foundations, core data structures, searching and sorting, trees and graphs, and algorithm design.
- `apps/playground/src/components/`: reusable React simulators, standalone TypeScript algorithm engines, exercises, and shared visualization primitives.
- `apps/playground/src/course-examples/`: Python examples and generated execution traces.
- `apps/playground/tests/`: Vitest suites grouped by topic, with one test file per tested module and shared category fixtures.
- `apps/playground/scripts/`: Python trace generation.

## Adding a lesson or simulator

Write chapter overviews as `page.mdx` and individual lessons as numbered MDX files in the chapter directory under `docs/`. Numeric prefixes determine navigation order. Register reusable lesson components in `apps/playground/src/mdx-provider.tsx`. Keep algorithm evaluation and trace generation separate from React presentation; use the shared playback controller and diagram primitives where applicable. Add regression tests beside the relevant category fixtures.

To regenerate Python execution traces after changing the source examples, run:

```sh
pnpm --filter algorithm-moyaforge run trace:generate
```

The Python trace player displays recorded execution states generated from the example sources; it does not execute arbitrary Python in the browser.

## License

See [LICENSE](LICENSE).

## Runnable examples

Use MoyaForge’s `:::preview-code-editor` directive for complete runnable programs. Set `showOutput=true` on examples that write to the console (including Python `print`). Keep explanatory fragments, pseudocode and unsupported languages in ordinary code fences.

## Diagrams

Use fenced `mermaid` blocks in MDX for diagrams. Ordinary code fences retain syntax highlighting.
