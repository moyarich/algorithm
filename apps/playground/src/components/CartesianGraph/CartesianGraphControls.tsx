import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
import type { ComponentType, MouseEvent, ReactNode } from "react";
import { useCartesianGraph, type CartesianGraphContextValue } from "./CartesianGraphContext.js";
import type { GraphResetOptions } from "./graphTypes.js";

type ActionOption<T> = T | ((graph: CartesianGraphContextValue) => T);

/** Custom toolbar button. All callbacks receive the nearest graph controller. */
export type GraphToolbarAction = {
  id: string;
  label: ActionOption<string>;
  icon?: ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;
  render?: (graph: CartesianGraphContextValue) => ReactNode;
  onClick: (graph: CartesianGraphContextValue, event: MouseEvent<HTMLButtonElement>) => void;
  visible?: ActionOption<boolean>;
  disabled?: ActionOption<boolean>;
  active?: ActionOption<boolean>;
  className?: ActionOption<string>;
};

export type GraphToolbarBuiltin = "fullscreen" | "zoom-x" | "zoom-y" | "zoom-in" | "zoom-out" | "reset";
export type GraphToolbarActionEntry = "default" | "separator" | GraphToolbarBuiltin | GraphToolbarAction;

export type GraphToolbarConfig = {
  /** Ordered built-in and custom buttons. "default" expands the standard navigation controls. */
  actions?: readonly GraphToolbarActionEntry[];
  /** Accessible name for the navigation group. */
  label?: string;
  /** Additional class on the navigation group. */
  className?: string;
};

const defaultActions: readonly GraphToolbarActionEntry[] = ["fullscreen", "zoom-x", "zoom-y", "separator", "zoom-in", "zoom-out", "separator", "reset"];

function resolve<T>(option: ActionOption<T> | undefined, graph: CartesianGraphContextValue, fallback: T): T {
  return option === undefined ? fallback : typeof option === "function" ? (option as (graph: CartesianGraphContextValue) => T)(graph) : option;
}

function builtin(id: GraphToolbarBuiltin, resetOptions?: GraphResetOptions): GraphToolbarAction {
  switch (id) {
    case "fullscreen": return { id, label: graph => graph.expanded ? "Exit fullscreen" : "Fullscreen", render: graph => graph.expanded ? <Minimize size={16} strokeWidth={1.75} aria-hidden /> : <Maximize size={16} strokeWidth={1.75} aria-hidden />, onClick: graph => graph.setExpanded(!graph.expanded) };
    case "zoom-x": return { id, label: "Horizontal zoom", icon: MoveHorizontal, active: graph => graph.axis === "x", onClick: graph => graph.setAxis(graph.axis === "x" ? "both" : "x") };
    case "zoom-y": return { id, label: "Vertical zoom", icon: MoveVertical, active: graph => graph.axis === "y", onClick: graph => graph.setAxis(graph.axis === "y" ? "both" : "y") };
    case "zoom-in": return { id, label: "Zoom in", icon: Plus, disabled: graph => !graph.board, onClick: ({board}) => { board?.zoomIn(); } };
    case "zoom-out": return { id, label: "Zoom out", icon: Minus, disabled: graph => !graph.board, onClick: ({board}) => { board?.zoomOut(); } };
    case "reset": return { id, label: resetOptions === undefined ? "Reset view" : "Reset graph", icon: RotateCcw, onClick: graph => graph.reset(resetOptions ?? { view: true }) };
  }
}

/** Reusable navigation toolbar. Render as a child of CartesianGraph with toolbar={false} for custom placement. */
export function GraphToolbar({ actions = defaultActions, label = "Graph navigation", className, resetOptions }: GraphToolbarConfig & { resetOptions?: GraphResetOptions }) {
  const graph = useCartesianGraph();
  const seen = new Set<string>();
  const entries = actions.flatMap(action => action === "default" ? defaultActions : [action]);
  const buttons: { id: string; button: ReactNode }[] = [];
  let fullscreen: ReactNode;
  for (const [index, entry] of entries.entries()) {
    if (entry === "separator") {
      if (buttons.length && buttons.at(-1)?.id !== "separator") buttons.push({ id: "separator", button: <span key={`separator-${index}`} className="cartesian-graph-control-separator" aria-hidden /> });
      continue;
    }
    if (entry === "default") continue;
    const action = typeof entry === "string" ? builtin(entry, resetOptions) : entry;
    if (seen.has(action.id) || !resolve(action.visible, graph, true)) continue;
    seen.add(action.id);
    const separate = entry === "fullscreen";
    const Icon = action.icon;
    const name = resolve(action.label, graph, "");
    const button = <button key={action.id} type="button"
      className={["cartesian-graph-button", separate ? "cartesian-graph-expand" : "", resolve(action.className, graph, "")].filter(Boolean).join(" ")}
      data-action-id={action.id} aria-label={name} title={name}
      aria-pressed={action.active === undefined ? undefined : resolve(action.active, graph, false)}
      disabled={resolve(action.disabled, graph, false)} onClick={event => action.onClick(graph, event)}>
      {action.render ? action.render(graph) : Icon ? <Icon size={16} strokeWidth={1.75} aria-hidden /> : name}
    </button>;
    if (separate) fullscreen = button;
    else buttons.push({ id: action.id, button });
  }
  if (buttons.at(-1)?.id === "separator") buttons.pop();
  return <>{fullscreen}{buttons.length > 0 && <div className={["cartesian-graph-controls", className].filter(Boolean).join(" ")} role="group" aria-label={label}>{buttons.map(item => item.button)}</div>}</>;
}
