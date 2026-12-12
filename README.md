# Algorithm

An interactive course in data structures and algorithms, with Python examples and native MDX lessons rendered by a React documentation application.

## Getting started

Use Node.js 22.20 or newer and npm.

```sh
npm ci
npm run dev
```

## Development

```sh
npm run typecheck
npm test --workspaces --if-present
npm run build
npm run test:watch
```

The production site is generated in `apps/playground/dist`. GitHub Pages uses the shared Pages workflow.

## Repository structure

- `docs/`: course pages in MDX, grouped into foundations, core data structures, searching and sorting, trees and graphs, and algorithm design.
- `apps/playground/src/components/`: reusable React simulators, standalone TypeScript algorithm engines, exercises, and shared visualization primitives.
- `apps/playground/src/course-examples/`: Python examples and generated execution traces.
- `apps/playground/tests/`: Vitest suites grouped by topic, with one test file per tested module and shared category fixtures.
- `apps/playground/scripts/`: Python trace generation.

## Adding a lesson or simulator

Write lessons as `page.mdx` inside numbered directories under the appropriate course category (for example, `docs/01-foundations/04-recursion/page.mdx`). Numeric directory prefixes determine navigation order; frontmatter titles determine route segments. Register reusable lesson components in `apps/playground/src/mdx-provider.tsx`. Keep algorithm evaluation and trace generation separate from React presentation; use the shared playback controller and diagram primitives where applicable. Add regression tests beside the relevant category fixtures.

To regenerate Python execution traces after changing the source examples, run:

```sh
npm run trace:generate --workspace apps/playground
```

The Python trace player displays recorded execution states generated from the example sources; it does not execute arbitrary Python in the browser.

## License

See [LICENSE](LICENSE).

## Diagrams

Use fenced `mermaid` blocks in MDX to render diagrams. The renderer is loaded only when a diagram is present. Ordinary code fences retain syntax highlighting.

````mdx
```mermaid
flowchart LR
    A --> B
```
````
