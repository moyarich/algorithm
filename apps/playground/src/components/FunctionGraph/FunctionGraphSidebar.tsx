import katex from "katex";
import "katex/dist/katex.min.css";
import { Eye, EyeOff } from "lucide-react";
import type { GraphValue } from "./FunctionGraph.js";

export type GraphSidebarConfig = {
  /** Fields to display, in order. Defaults to the equation only. */
  fields?: readonly ("label" | "equation" | "description" | "domain")[];
  /** Restrict sidebar rows without removing plotted functions. */
  ids?: readonly string[];
  showColor?: boolean;
  showVisibility?: boolean;
  /** Initial sidebar size as a percentage of the available space (15–60). */
  initialWidth?: number;
  resizable?: boolean;
};

const defaultSidebarFields = ["equation"] as const;

export function FunctionGraphSidebar({ id, values, config, hidden, onToggle }: {
  id: string;
  values: readonly GraphValue[];
  config: GraphSidebarConfig;
  hidden: readonly string[];
  onToggle: (id: string) => void;
}) {
  const sidebarFields = config.fields ?? defaultSidebarFields;
  return <aside id={id} className="function-graph-sidebar" aria-label="Graph expressions">
      {values.map(value => {
        const visible = !hidden.includes(value.id);
        const Icon = visible ? Eye : EyeOff;
        return <div className="function-graph-expression" key={value.id}>
          {config.showColor !== false && <span className="function-graph-dot" style={{ background: value.color, opacity: visible ? 1 : 0.25 }} />}
          <div className="function-graph-fields">
            {sidebarFields.map(field => {
              if (field === "equation") return <span key={field} className="function-graph-equation" title={value.label} dangerouslySetInnerHTML={{ __html: katex.renderToString(value.equation, { throwOnError: false, trust: false, output: "htmlAndMathml" }) }} />;
              if (field === "label") return <span key={field} className="function-graph-label">{value.label}</span>;
              if (field === "description") return value.description ? <span key={field} className="function-graph-detail">{value.description}</span> : null;
              if (!value.domain) return null;
              const [min, max] = value.domain;
              const latex = max === undefined ? String.raw`x \ge ${min}` : String.raw`${min} \le x \le ${max}`;
              return <span key={field} className="function-graph-detail" dangerouslySetInnerHTML={{ __html: katex.renderToString(latex, { throwOnError: false, trust: false }) }} />;
            })}
          </div>
          {sidebarConfig.showVisibility !== false && <button type="button" aria-label={value.label} aria-pressed={visible} title={visible ? "Hide curve" : "Show curve"}
            onClick={() => onToggle(value.id)}><Icon size={19} /></button>}
        </div>;
      })}
    </aside>;
}
