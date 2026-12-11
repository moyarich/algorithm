import { useEffect, useId, useRef, useState } from "react";
import "./python-trace.css";
import { useTracePlayback } from "../TracePlayer/useTracePlayback.js";

export type TraceCase = {
  label: string;
  result: string;
  steps: { line: number; variables: Partial<Record<string, string>> }[];
};

type PythonTraceProps = {
  source: string;
  cases: readonly [TraceCase, ...TraceCase[]];
};


export function PythonTrace({ source, cases }: PythonTraceProps) {
  const inputId = useId();
  const code = useRef<HTMLPreElement>(null);
  const [caseIndex, setCaseIndex] = useState(0);
  const current = cases[caseIndex];
  const last = current.steps.length - 1;
  const playback = useTracePlayback(last, -1, 480);
  const { index: step, playing, finished } = playback;
  const snapshot = current.steps[step];
  const line = snapshot?.line;


  useEffect(() => {
    const panel = code.current;
    const active = line ? panel?.children.item(line - 1) : null;
    if (!panel || !active) return;

    const panelBounds = panel.getBoundingClientRect();
    const lineBounds = active.getBoundingClientRect();
    if (
      lineBounds.bottom > panelBounds.bottom ||
      lineBounds.top < panelBounds.top
    ) {
      panel.scrollTop +=
        lineBounds.top - panelBounds.top - panel.clientHeight / 3;
    }
  }, [line]);

  function reset() {
    playback.reset();
    if (code.current) code.current.scrollTop = 0;
  }

  return (
    <section className="python-trace" role="region" aria-label="Interactive Python example">
      <div className="python-trace-controls">
        <label htmlFor={inputId}>Example input</label>
        <select
          id={inputId}
          value={caseIndex}
          onChange={(event) => {
            setCaseIndex(Number(event.target.value));
            reset();
          }}
        >
          {cases.map(({ label }, index) => (
            <option key={label} value={index}>
              {label}
            </option>
          ))}
        </select>
        <div className="python-trace-actions">
          <button type="button" aria-pressed={playing} disabled={last < 0} onClick={playback.toggle}>
            {playing ? "Pause" : "Run"}
          </button>
          <button type="button" disabled={finished} onClick={playback.step}>
            Step
          </button>
          <button type="button" disabled={step < 0} onClick={playback.back}>
            Back
          </button>
          <button type="button" disabled={step < 0 && !playing} onClick={reset}>
            Reset
          </button>
        </div>
      </div>
      <div className="python-trace-grid">
        <pre ref={code} aria-label="Python source">
          {source
            .trimEnd()
            .split("\n")
            .map((text, index) => (
              <span
                className="python-trace-line"
                key={index}
                aria-current={index + 1 === line ? "step" : undefined}
              >
                <span className="python-trace-number" aria-hidden="true">
                  {index + 1}
                </span>
                <code>{text || " "}</code>
              </span>
            ))}
        </pre>
        <div className="python-trace-state">
          <p role="status">
            {finished
              ? `Result: ${current.result}`
              : snapshot
                ? `Step ${step + 1} of ${current.steps.length} · Line ${line}`
                : "Press Run or Step to follow the code."}
          </p>
          {snapshot && (
            <dl aria-label="Variables at this step">
              {Object.entries(snapshot.variables).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
