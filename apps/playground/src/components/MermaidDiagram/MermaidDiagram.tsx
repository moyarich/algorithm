import { useEffect, useState } from "react";
import "./MermaidDiagram.css";

let nextId = 0;
let runtime: Promise<typeof import("mermaid").default> | undefined;
function loadMermaid() {
  return runtime ??= import("mermaid").then(({ default: mermaid }) => {
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "neutral" });
    return mermaid;
  }).catch(error => {
    runtime = undefined;
    throw error;
  });
}

type RenderState = { source: string; svg?: string; failed?: boolean };

export function MermaidDiagram({ source }: { source: string }) {
  const [state, setState] = useState<RenderState>();
  useEffect(() => {
    let cancelled = false;
    const id = "course-mermaid-" + ++nextId;
    void loadMermaid().then(async mermaid => {
      if (cancelled) return;
      const { svg } = await mermaid.render(id, source);
      if (!cancelled) setState({ source, svg });
    }).catch(() => {
      if (!cancelled) setState({ source, failed: true });
      document.getElementById("d" + id)?.remove();
    });
    return () => { cancelled = true; };
  }, [source]);
  const current = state?.source === source ? state : undefined;
  return <figure className="course-mermaid">
    {current?.svg ? <div className="course-mermaid-image" role="region" aria-label="Mermaid diagram" tabIndex={0} dangerouslySetInnerHTML={{ __html: current.svg }}/>
      : <p role="status">{current?.failed ? "Unable to render this diagram. The source is available below." : "Rendering diagram…"}</p>}
    <details open={current?.failed || undefined}>
      <summary>Diagram source</summary>
      <pre><code>{source}</code></pre>
    </details>
  </figure>;
}
