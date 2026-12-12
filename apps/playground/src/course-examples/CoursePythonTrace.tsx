import {
  PythonTrace,
  type TraceCase,
} from "@/components/PythonTrace/PythonTrace.js";
import traces from "./traces.json";

const sources = import.meta.glob<string>("./*.py", {
  eager: true,
  query: "?raw",
  import: "default",
});

const examples: Readonly<Partial<Record<string, readonly TraceCase[]>>> =
  traces;

export function CoursePythonTrace({ example }: { example: string }) {
  const source = sources[`./${example}.py`];
  const [first, ...remaining] = examples[example] ?? [];
  if (!source || !first) {
    throw new Error(
      `Missing source or execution cases for Python example "${example}".`,
    );
  }

  return (
    <PythonTrace key={example} source={source} cases={[first, ...remaining]} />
  );
}
