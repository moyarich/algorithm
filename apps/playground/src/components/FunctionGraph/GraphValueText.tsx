import katex from "katex";
import "katex/dist/katex.min.css";
import type { GraphValue } from "./FunctionGraph.js";

export type GraphTextField = "label" | "equation" | "description" | "domain";

export function GraphValueText({ value, fields }: {
  value: GraphValue;
  fields: readonly GraphTextField[];
}) {
  return <>{fields.map(field => {
    if (field === "label") return <span key={field} className="function-graph-label">{value.label}</span>;
    if (field === "description") return value.description ? <span key={field} className="function-graph-detail">{value.description}</span> : null;
    let latex = value.equation ?? value.expression ?? "";
    if (field === "domain") {
      if (!value.domain) return null;
      const [min, max] = value.domain;
      latex = max === undefined ? String.raw`x \ge ${min}` : String.raw`${min} \le x \le ${max}`;
    }
    return <span key={field} className={field === "equation" ? "function-graph-equation" : "function-graph-detail"} dangerouslySetInnerHTML={{ __html: katex.renderToString(latex, { throwOnError: false, trust: false, output: "htmlAndMathml" }) }} />;
  })}</>;
}
