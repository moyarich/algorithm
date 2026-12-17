import { useEffect, useId, useRef, useState, useMemo, useCallback, type ReactNode, type CSSProperties } from "react";
import { useGraphSidebarResize } from "./useGraphSidebarResize.js";
import { CartesianGraphDivider } from "./CartesianGraphDivider.js";
import { compileGraphValue } from "./compileGraphValue.js";
import { defaultBounds, zoomBounds, clampSidebar, isGraphBounds } from "./graphViewport.js";
import type { GraphValue, GraphBounds, CurveTooltipRenderer, GraphResetOptions, GraphActionContext, GraphInteractionConfig, GraphAxesConfig, GraphGridConfig, GraphCompiler, GraphBoardOptions } from "./graphTypes.js";
export { compileGraphValue } from "./compileGraphValue.js";
export type { GraphValue, CompiledGraphValue, CurveTooltipContext, CurveTooltipRenderer, SidebarTooltipContext, SidebarTooltipRenderer, GraphResetOptions, GraphActionContext, GraphInteractionConfig, GraphAxesConfig, GraphGridConfig, GraphCompiler, GraphBounds, GraphAxis, GraphAxisConfig, GraphBoardOptions, GraphNativeAttributes, GraphAxisAttributes, GraphGridAttributes, GraphFunctionAttributes } from "./graphTypes.js";
import { CartesianGraphBoard } from "./CartesianGraphBoard.js";
import { sameGraphBounds } from "./jsxGraphEngine.js";
import { useControllableGraphState } from "./useControllableGraphState.js";
import type { GraphBoard, GraphBoardReadyHandler } from "./jsxGraphEngine.js";
export type { GraphBoard, GraphBoardReadyHandler } from "./jsxGraphEngine.js";
import { CartesianGraphSidebar, type GraphSidebarConfig } from "./CartesianGraphSidebar.js";
export type { GraphSidebarAction, GraphSidebarActionEntry, GraphSidebarActionContext } from "./GraphSidebarActions.js";
export type { GraphSidebarConfig } from "./CartesianGraphSidebar.js";
export type { GraphTextField } from "./GraphValueText.js";
import { GraphToolbar, type GraphToolbarConfig } from "./CartesianGraphControls.js";
export { GraphToolbar } from "./CartesianGraphControls.js";
export type { GraphToolbarConfig, GraphToolbarAction, GraphToolbarActionEntry, GraphToolbarBuiltin } from "./CartesianGraphControls.js";
import { CartesianGraphContext, type CartesianGraphContextValue } from "./CartesianGraphContext.js";
export { useCartesianGraph, useJSXGraphBoard } from "./CartesianGraphContext.js";
export type { CartesianGraphContextValue } from "./CartesianGraphContext.js";
export { GraphElement } from "./GraphElement.js";
export type { GraphElementProps } from "./GraphElement.js";
import "./CartesianGraph.css";

/** Configuration for the interactive Cartesian graph. */
export type CartesianGraphProps = {
  /** Custom native elements and React controls rendered inside the graph context. */
  children?: ReactNode;
  /** Configure toolbar actions or disable the toolbar with false. @default true */
  toolbar?: boolean | GraphToolbarConfig;
  /** Root DOM identifier. */
  id?: string;
  /** Additional root classes. */
  className?: string;
  /** Root inline styles and public theme variables. */
  style?: CSSProperties & Record<`--${string}`, string | number>;
  /** Pointer and selection policies. */
  interaction?: GraphInteractionConfig;
  /** Independent axis presentation. */
  axes?: GraphAxesConfig;
  /** Grid presentation. */
  grid?: GraphGridConfig;
  /** Override the default Math.js compiler. */
  compileValue?: GraphCompiler;
  /** Expressions to plot, in sidebar order. IDs must be unique and stable. @default [] */
  values?: readonly GraphValue[];
  /**
   * Access the native JSXGraph board for additional geometry. Return a cleanup function
   * to remove owned objects and listeners. Memoize the callback to avoid recreating them.
   * The component owns the board lifetime, viewport, axes and managed expression curves.
   */
  onBoardReady?: GraphBoardReadyHandler;
  /** Native JSXGraph board initialization options; navigation options also update live. Managed viewport, renderer, axes, grid and resize settings are reserved. */
  boardOptions?: GraphBoardOptions;
  /**
   * Receives a new expression array when a custom action removes or restores values.
   * Update `values` to accept the change. Omit for a read-only expression list.
   * @example
   * onValuesChange={setValues}
   */
  onValuesChange?: (values: GraphValue[]) => void;
  /**
   * Baseline for expression resets. When omitted, the list from the first mount is used.
   * Restoring values requires `onValuesChange`.
   */
  initialValues?: readonly GraphValue[];
  /**
   * Categories reset by the toolbar button. An empty object resets everything;
   * a nonempty object resets only flags explicitly set to true.
   * @default { view: true }
   * @example
   * resetOptions={{ values: true, visibility: true }}
   */
  resetOptions?: GraphResetOptions;
  /** Initial and reset viewport in [left, top, right, bottom] order. */
  bounds?: GraphBounds;
  /** Controlled viewport. Omit to let the graph manage navigation. */
  viewport?: GraphBounds;
  /** Requested viewport changes from native navigation, toolbar, context and reset. */
  onViewportChange?: (viewport: GraphBounds) => void;
  /** Controlled hidden expression IDs. */
  hiddenIds?: string[];
  onHiddenIdsChange?: (ids: string[]) => void;
  /** Controlled selected expression ID; null clears selection. */
  selectedId?: string | null;
  onSelectedIdChange?: (id: string | null) => void;
  /** Sidebar configuration. Pass false to hide the entire sidebar. */
  sidebar?: GraphSidebarConfig | false;
  /** Display numerical coordinates in the default curve tooltip. @default true */
  showCoordinates?: boolean;
  /** Display open and closed endpoints of continuous curves. Discrete points are unaffected. @default true */
  showEndpoints?: boolean;
  /**
   * Fields displayed in the default curve tooltip, in order.
   * Use [] for coordinates only, or false to disable the tooltip entirely.
   * @default ["label"]
   * @example
   * curveTooltipFields={["label", "equation"]}
   */
  curveTooltipFields?: readonly import("./GraphValueText.js").GraphTextField[] | false;
  /** Replace the default curve tooltip with custom React content. Return null to hide it. */
  renderCurveTooltip?: CurveTooltipRenderer;
  /** Retain the last hovered tooltip for browser developer tools; Escape clears it. @default false */
  debugKeepTooltips?: boolean;
};

/**
 * Interactive Cartesian graph with mathematical expressions, domain restrictions,
 * pan/zoom, optional sidebar, and customizable actions and tooltips.
 *
 * @example
 * <CartesianGraph values={[
 *   { id: "linear", label: "Linear", expression: "x", color: "#2563eb", domain: [1] },
 * ]} />
 *
 * @example
 * <CartesianGraph
 *   values={values}
 *   onValuesChange={setValues}
 *   resetOptions={{}}
 *   sidebar={{
 *     actions: ["visibility", {
 *       id: "delete",
 *       label: "Delete expression",
 *       disabled: ({ canRemove }) => !canRemove,
 *       onClick: ({ remove }) => { remove(); },
 *     }],
 *   }}
 * />
 */
const emptyValues: readonly GraphValue[] = [];

export function CartesianGraph({ children, toolbar = true, id: rootId, className, style, interaction, axes, grid, compileValue = compileGraphValue, values: inputValues = emptyValues, onBoardReady, boardOptions, initialValues, onValuesChange, resetOptions, bounds = defaultBounds, viewport, onViewportChange, hiddenIds, onHiddenIdsChange, selectedId, onSelectedIdChange, sidebar, showCoordinates = true, showEndpoints = true, curveTooltipFields, renderCurveTooltip, debugKeepTooltips = false }: CartesianGraphProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const container = useRef<HTMLDivElement>(null);
  const [board, setBoard] = useState<GraphBoard | null>(null);
  const boardCallback = useRef(onBoardReady);
  boardCallback.current = onBoardReady;
  const handleBoardReady = useCallback<GraphBoardReadyHandler>(native => {
    setBoard(native);
    const cleanup = boardCallback.current?.(native);
    return () => { try { if (typeof cleanup === "function") cleanup(); } finally { setBoard(null); } };
  }, []);
  const originalValues = useRef(inputValues.slice());
  const values = useMemo(() => inputValues.map(compileValue), [inputValues, compileValue]);
  const [view, setView] = useControllableGraphState<GraphBounds>(viewport === undefined ? undefined : isGraphBounds(viewport) ? viewport : defaultBounds, () => [...(isGraphBounds(bounds) ? bounds : defaultBounds)], onViewportChange, sameGraphBounds);
  const [hidden, setHidden] = useControllableGraphState<string[]>(hiddenIds, () => [], onHiddenIdsChange, (a,b) => a.length === b.length && a.every(id => b.includes(id)));
  const [selected, setSelected] = useControllableGraphState<string | null>(selectedId, () => null, onSelectedIdChange);
  const [hovered, setHovered] = useState<string | null>(null);
  const focused = [hovered, selected].find(id => id !== null && !hidden.includes(id) && values.some(value => value.id === id)) ?? null;
  // Prune interaction state only after the controlled list actually changes.
  useEffect(() => {
    const ids = new Set(inputValues.map(value => value.id));
    setHidden(previous => previous.every(id => ids.has(id)) ? previous : previous.filter(id => ids.has(id)));
    setSelected(previous => previous !== null && !ids.has(previous) ? null : previous);
    setHovered(previous => previous !== null && !ids.has(previous) ? null : previous);
  }, [inputValues, setHidden, setSelected]);
  const removeValue = (id: string) => {
    if (!onValuesChange || !inputValues.some(value => value.id === id)) return false;
    onValuesChange(inputValues.filter(value => value.id !== id));
    return true;
  };
  const [expanded, setExpanded] = useState(false);
  const { sidebarSize, setSidebarSize, stacked, resizeDrag } = useGraphSidebarResize(container, sidebar ? sidebar.initialWidth : undefined);
  const [axis, setAxis] = useState<"both" | "x" | "y">("both");
  const zoom = (factor: number, restriction = axis) => { if (Number.isFinite(factor) && factor > 0) setView(v => zoomBounds(v, factor, restriction)); };
  const [inspectionReset, setInspectionReset] = useState(0);
  const reset = (options: GraphResetOptions = {}) => {
    const all = Object.keys(options).length === 0;
    const enabled = (key: keyof GraphResetOptions) => all || options[key] === true;
    if (enabled("view")) setView([...(isGraphBounds(bounds) ? bounds : defaultBounds)]);
    if (enabled("values") && onValuesChange) onValuesChange([...(initialValues ?? originalValues.current)]);
    if (enabled("visibility")) setHidden([]);
    if (enabled("selection")) { setSelected(null); setHovered(null); setInspectionReset(previous => previous + 1); }
    if (enabled("sidebar")) { resizeDrag.current = null; setSidebarSize(clampSidebar(sidebar ? sidebar.initialWidth ?? 30 : 30)); }
    if (enabled("axis")) setAxis("both");
    if (enabled("fullscreen")) setExpanded(false);
  };
  const graphActions: GraphActionContext = { reset, canResetValues: !!onValuesChange };
  const setVisible = (id: string, visible: boolean) => {
    if (!values.some(value => value.id === id)) return;
    setHidden(previous => visible ? previous.filter(value => value !== id) : previous.includes(id) ? previous : [...previous, id]);
    if (!visible) setSelected(previous => previous === id ? null : previous);
  };
  const selectValue = (id: string, active: boolean) => {
    if (interaction?.selection === false || !values.some(value => value.id === id)) return;
    setSelected(previous => active && !hidden.includes(id) ? id : previous === id ? null : previous);
  };
  const context: CartesianGraphContextValue = { ...graphActions, board, viewport: view, values: inputValues, hiddenIds: hidden, selectedId: selected, axis, expanded, setViewport: next => { if (isGraphBounds(next)) setView([...next]); }, zoom, setAxis, setExpanded, setVisible, setSelected: selectValue, remove: removeValue };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && container.current?.contains(document.activeElement)) { setExpanded(false); setSelected(null); setHovered(null); setInspectionReset(previous => previous + 1); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sidebarConfig = sidebar === false ? {} : sidebar ?? {};
  const sidebarValues = values.filter(value => !sidebarConfig.ids || sidebarConfig.ids.includes(value.id));
  const hasSidebar = sidebar !== false && sidebarValues.length > 0;
  const resizable = hasSidebar && sidebarConfig.resizable !== false;

  return <CartesianGraphContext.Provider value={context}><div id={rootId} ref={container} tabIndex={-1} onPointerDownCapture={event => { if (event.target instanceof Element && event.target.closest(".cartesian-graph-board")) container.current?.focus({preventScroll:true}); }} style={{ ...style, "--_cg-sidebar-size": `${sidebarSize}%` } as CSSProperties} className={`cartesian-graph${className ? ` ${className}` : ""}${expanded ? " cartesian-graph-expanded" : ""}${hasSidebar ? "" : " cartesian-graph-no-sidebar"}${stacked ? " cartesian-graph-stacked" : ""}${resizable ? " cartesian-graph-resizable" : ""}`}>
    {hasSidebar && <CartesianGraphSidebar id={`cartesian-graph-sidebar-${id}`} values={sidebarValues} config={sidebarConfig} debugKeepTooltips={debugKeepTooltips} hidden={hidden} selected={selected} graphActions={graphActions} inspectionReset={inspectionReset} canRemove={!!onValuesChange} onRemove={removeValue} onHoverCurve={setHovered} onSetVisible={setVisible} onSetSelected={selectValue} onSelectCurve={id => { if (interaction?.selection !== false && !hidden.includes(id)) setSelected(previous => previous === id ? null : id); }} onToggle={id => { setHidden(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]); setSelected(previous => previous === id ? null : previous); }} />}
    {resizable && <CartesianGraphDivider id={id} container={container} sidebarSize={sidebarSize} setSidebarSize={setSidebarSize} stacked={stacked} resizeDrag={resizeDrag} initialWidth={sidebarConfig.initialWidth ?? 30} />}
    <div className="cartesian-graph-main">
      <div role="img" aria-label="Interactive Cartesian graph" className="cartesian-graph-viewport"><CartesianGraphBoard inspectionReset={inspectionReset} controlledViewport={viewport !== undefined} onBoardReady={handleBoardReady} boardOptions={boardOptions} interaction={interaction} axes={axes} grid={grid} values={values} hidden={hidden} focused={focused} view={view} setView={setView} axis={axis} showCoordinates={showCoordinates} showEndpoints={showEndpoints} tooltipFields={curveTooltipFields} renderTooltip={renderCurveTooltip} debugKeepTooltips={debugKeepTooltips} /></div>
      {toolbar !== false && <GraphToolbar {...(typeof toolbar === "object" ? toolbar : {})} resetOptions={resetOptions} />}
      {children}
    </div>
  </div></CartesianGraphContext.Provider>;
}
