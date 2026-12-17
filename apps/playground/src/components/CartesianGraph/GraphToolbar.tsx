import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Scan, Focus, Eraser, Camera, Grip, ChevronsDown, Ellipsis } from "lucide-react";
import { useRef, useState, type ComponentType, type MouseEvent, type ReactNode, type CSSProperties } from "react";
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

export type GraphToolbarBuiltin = "fullscreen" | "zoom-x" | "zoom-y" | "zoom-in" | "zoom-out" | "reset" | "pan-left" | "pan-right" | "pan-up" | "pan-down" | "zoom-100" | "fit-points" | "clear-traces" | "screenshot";
export type GraphToolbarActionEntry = "default" | "separator" | GraphToolbarBuiltin | GraphToolbarAction;

/** Anchor within the available graph area, with normalized coordinates for custom positions. */
export type GraphToolbarPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right" | { x: number; y: number };

export type GraphToolbarConfig = {
  /** Initial pill position. Custom coordinates are normalized from 0 to 1. @default "bottom-right" */
  position?: GraphToolbarPosition;
  /** Allow pointer and keyboard movement. @default true */
  movable?: boolean;
  /** Allow collapsing to a single restore button. @default true */
  collapsible?: boolean;
  /** Start with the action pill collapsed. @default false */
  defaultCollapsed?: boolean;
  /** Ordered built-in and custom buttons. "default" expands the standard navigation controls. */
  actions?: readonly GraphToolbarActionEntry[];
  /** Accessible name for the navigation group. */
  label?: string;
  /** Additional class on the navigation group. */
  className?: string;
};

const defaultActions: readonly GraphToolbarActionEntry[] = ["fullscreen", "pan-left", "pan-right", "pan-up", "pan-down", "separator", "zoom-x", "zoom-y", "zoom-in", "zoom-out", "zoom-100", "fit-points", "separator", "clear-traces", "screenshot", "reset"];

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
    case "pan-left": return { id, label: "Pan left", icon: ArrowLeft, disabled: graph => !graph.board, onClick: ({board}) => { board?.clickLeftArrow(); } };
    case "pan-right": return { id, label: "Pan right", icon: ArrowRight, disabled: graph => !graph.board, onClick: ({board}) => { board?.clickRightArrow(); } };
    case "pan-up": return { id, label: "Pan up", icon: ArrowUp, disabled: graph => !graph.board, onClick: ({board}) => { board?.clickDownArrow(); } };
    case "pan-down": return { id, label: "Pan down", icon: ArrowDown, disabled: graph => !graph.board, onClick: ({board}) => { board?.clickUpArrow(); } };
    case "zoom-100": return { id, label: "Zoom to 100%", icon: Scan, disabled: graph => !graph.board, onClick: ({board}) => { board?.zoom100(); } };
    case "fit-points": return { id, label: "Fit visible points", icon: Focus, disabled: graph => !graph.board, onClick: ({board}) => { board?.zoomAllPoints(); } };
    case "clear-traces": return { id, label: "Clear traces", icon: Eraser, disabled: graph => !graph.board, onClick: ({board}) => { board?.clearTraces(); } };
    case "screenshot": return { id, label: "Screenshot", icon: Camera, disabled: ({board}) => !board || typeof (board.renderer as {screenshot?:unknown}).screenshot !== "function", onClick: ({board}) => {
      // Native renderer screenshot is missing from the upstream TypeScript declaration.
      if (board) (board.renderer as unknown as {screenshot?: (board:NonNullable<CartesianGraphContextValue["board"]>, imageId:string, ignoreTexts:boolean) => void}).screenshot?.(board,"",false);
    } };
    case "reset": return { id, label: resetOptions === undefined ? "Reset view" : "Reset graph", icon: RotateCcw, onClick: graph => graph.reset(resetOptions ?? { view: true }) };
  }
}

/** Reusable navigation toolbar. Render as a child of CartesianGraph with toolbar={false} for custom placement. */
export function GraphToolbar({ actions = defaultActions, label = "Graph navigation", className, resetOptions, position = "bottom-right", movable = true, collapsible = true, defaultCollapsed = false }: GraphToolbarConfig & { resetOptions?: GraphResetOptions }) {
  const graph = useCartesianGraph();
  const clamp = (n:number) => Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : 0;
  const anchor = typeof position === "string"
    ? {x:position.endsWith("right") ? 1 : 0,y:position.startsWith("bottom") ? 1 : 0}
    : {x:clamp(position.x),y:clamp(position.y)};
  const [moved,setMoved] = useState<{x:number;y:number} | null>(null);
  const [collapsed,setCollapsed] = useState(defaultCollapsed);
  const pill = useRef<HTMLDivElement>(null);
  const drag = useRef<{x:number;y:number;left:number;top:number;travelX:number;travelY:number} | null>(null);
  const at = moved ?? anchor;
  const minimized = collapsible && collapsed;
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
  return <>{fullscreen}{buttons.length > 0 && <div ref={pill}
    className={["cartesian-graph-controls", className].filter(Boolean).join(" ")}
    style={{"--_cg-controls-x":at.x,"--_cg-controls-y":at.y} as CSSProperties}
    data-collapsed={minimized}
    role="group" aria-label={label}>
    {movable && <button type="button" className="cartesian-graph-button cartesian-graph-controls-grip"
      aria-label="Move toolbar" title="Drag or use arrow keys to move toolbar"
      onPointerDown={event => {
        if (event.button !== 0) return;
        const node = pill.current, parent = node?.offsetParent;
        if (!node || !(parent instanceof HTMLElement)) return;
        const travelX = Math.max(0,parent.clientWidth-node.offsetWidth-20);
        const travelY = Math.max(0,parent.clientHeight-node.offsetHeight-20);
        drag.current = {x:event.clientX,y:event.clientY,left:at.x*travelX,top:at.y*travelY,travelX,travelY};
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start) return;
        setMoved({
          x:start.travelX ? clamp((start.left+event.clientX-start.x)/start.travelX) : at.x,
          y:start.travelY ? clamp((start.top+event.clientY-start.y)/start.travelY) : at.y,
        });
      }}
      onPointerUp={() => {drag.current=null;}}
      onPointerCancel={() => {drag.current=null;}}
      onLostPointerCapture={() => {drag.current=null;}}
      onKeyDown={event => {
        const dx = event.key === "ArrowLeft" ? -.1 : event.key === "ArrowRight" ? .1 : 0;
        const dy = event.key === "ArrowUp" ? -.1 : event.key === "ArrowDown" ? .1 : 0;
        if (dx || dy) { event.preventDefault(); setMoved({x:clamp(at.x+dx),y:clamp(at.y+dy)}); }
        else if (event.key === "Home") {event.preventDefault();setMoved(null);}
      }}><Grip size={16} aria-hidden /></button>}
    {!minimized && <div className="cartesian-graph-controls-actions">{buttons.map(item => item.button)}</div>}
    {collapsible && <button type="button" className="cartesian-graph-button"
      aria-label={minimized ? "Show toolbar" : "Minimize toolbar"} title={minimized ? "Show toolbar" : "Minimize toolbar"}
      aria-expanded={!minimized} onClick={() => setCollapsed(!collapsed)}>
      {minimized ? <Ellipsis size={16} aria-hidden /> : <ChevronsDown size={16} aria-hidden />}
    </button>}
  </div>}</>;
}
