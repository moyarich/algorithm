import { useEffect, useId, useRef, useState, useMemo, type CSSProperties } from "react";
import { useGraphSidebarResize } from "./useGraphSidebarResize.js";
import { FunctionGraphDivider } from "./FunctionGraphDivider.js";
import { compileGraphValue } from "./compileGraphValue.js";
import { defaultBounds, zoomBounds, clampSidebar } from "./graphViewport.js";
import type { GraphValue, GraphBounds, CurveTooltipRenderer, GraphResetOptions, GraphActionContext } from "./graphTypes.js";
export { compileGraphValue } from "./compileGraphValue.js";
export type { GraphValue, CompiledGraphValue, CurveTooltipContext, CurveTooltipRenderer, SidebarTooltipContext, SidebarTooltipRenderer, GraphResetOptions, GraphActionContext } from "./graphTypes.js";
import { FunctionGraphCanvas } from "./FunctionGraphCanvas.js";
import { FunctionGraphSidebar, type GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphSidebarAction, GraphSidebarActionEntry, GraphSidebarActionContext } from "./GraphSidebarActions.js";
export type { GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphTextField } from "./GraphValueText.js";
import { FunctionGraphControls } from "./FunctionGraphControls.js";
import "./FunctionGraph.css";

export function FunctionGraph({ values: inputValues, initialValues, onValuesChange, resetOptions, bounds = defaultBounds, sidebar, showCoordinates = true, showEndpoints = true, curveTooltipFields, renderCurveTooltip, debugKeepTooltips = false }: {
  values: readonly GraphValue[];
  /** Accepts expression-list changes requested by custom sidebar actions. */
  onValuesChange?: (values: GraphValue[]) => void;
  /** Explicit baseline for restoring controlled expressions; defaults to the first supplied list. */
  initialValues?: readonly GraphValue[];
  /** Categories reset by the toolbar reset button; defaults to view only. */
  resetOptions?: GraphResetOptions;
  bounds?: [number, number, number, number];
  sidebar?: GraphSidebarConfig | false;
  showCoordinates?: boolean;
  showEndpoints?: boolean;
  /** Optional rich fields in the plot tooltip; defaults to the function label alongside coordinates. */
  curveTooltipFields?: readonly import("./GraphValueText.js").GraphTextField[] | false;
  /** Replaces the default plot tooltip content with a React node. */
  renderCurveTooltip?: CurveTooltipRenderer;
  /** Retain the last hovered tooltip for browser developer tools; Escape clears it. */
  debugKeepTooltips?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const container = useRef<HTMLDivElement>(null);
  const originalValues = useRef(inputValues.slice());
  const values = useMemo(() => inputValues.map(compileGraphValue), [inputValues]);
  const [view, setView] = useState<GraphBounds>(() => [...bounds]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const focused = [hovered, selected].find(id => id !== null && !hidden.includes(id) && values.some(value => value.id === id)) ?? null;
  // Prune interaction state only after the controlled list actually changes.
  useEffect(() => {
    const ids = new Set(inputValues.map(value => value.id));
    setHidden(previous => previous.every(id => ids.has(id)) ? previous : previous.filter(id => ids.has(id)));
    setSelected(previous => previous !== null && !ids.has(previous) ? null : previous);
    setHovered(previous => previous !== null && !ids.has(previous) ? null : previous);
  }, [inputValues]);
  const removeValue = (id: string) => {
    if (!onValuesChange || !inputValues.some(value => value.id === id)) return false;
    onValuesChange(inputValues.filter(value => value.id !== id));
    return true;
  };
  const [expanded, setExpanded] = useState(false);
  const { sidebarSize, setSidebarSize, stacked, resizeDrag } = useGraphSidebarResize(container, sidebar ? sidebar.initialWidth : undefined);
  const [axis, setAxis] = useState<"both" | "x" | "y">("both");
  const zoom = (factor: number) => setView(v => zoomBounds(v, factor, axis));
  const [inspectionReset, setInspectionReset] = useState(0);
  const reset = (options: GraphResetOptions = {}) => {
    const all = Object.keys(options).length === 0;
    const enabled = (key: keyof GraphResetOptions) => all || options[key] === true;
    if (enabled("view")) setView([...bounds]);
    if (enabled("values") && onValuesChange) onValuesChange([...(initialValues ?? originalValues.current)]);
    if (enabled("visibility")) setHidden([]);
    if (enabled("selection")) { setSelected(null); setHovered(null); setInspectionReset(previous => previous + 1); }
    if (enabled("sidebar")) { resizeDrag.current = null; setSidebarSize(clampSidebar(sidebar ? sidebar.initialWidth ?? 30 : 30)); }
    if (enabled("axis")) setAxis("both");
    if (enabled("fullscreen")) setExpanded(false);
  };
  const graphActions: GraphActionContext = { reset, canResetValues: !!onValuesChange };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setExpanded(false); setSelected(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sidebarConfig = sidebar === false ? {} : sidebar ?? {};
  const sidebarValues = values.filter(value => !sidebarConfig.ids || sidebarConfig.ids.includes(value.id));
  const hasSidebar = sidebar !== false && sidebarValues.length > 0;
  const resizable = hasSidebar && sidebarConfig.resizable !== false;

  return <div ref={container} style={{ "--_fg-sidebar-size": `${sidebarSize}%` } as CSSProperties} className={`function-graph${expanded ? " function-graph-expanded" : ""}${hasSidebar ? "" : " function-graph-no-sidebar"}${stacked ? " function-graph-stacked" : ""}${resizable ? " function-graph-resizable" : ""}`}>
    {hasSidebar && <FunctionGraphSidebar id={`function-graph-sidebar-${id}`} values={sidebarValues} config={sidebarConfig} debugKeepTooltips={debugKeepTooltips} hidden={hidden} selected={selected} graphActions={graphActions} inspectionReset={inspectionReset} canRemove={!!onValuesChange} onRemove={removeValue} onHoverCurve={setHovered} onSetVisible={(id, visible) => { setHidden(previous => visible ? previous.filter(value => value !== id) : previous.includes(id) ? previous : [...previous, id]); if (!visible) setSelected(previous => previous === id ? null : previous); }} onSetSelected={(id, active) => setSelected(previous => active && !hidden.includes(id) ? id : previous === id ? null : previous)} onSelectCurve={id => { if (!hidden.includes(id)) setSelected(previous => previous === id ? null : id); }} onToggle={id => { setHidden(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]); setSelected(previous => previous === id ? null : previous); }} />}
    {resizable && <FunctionGraphDivider id={id} container={container} sidebarSize={sidebarSize} setSidebarSize={setSidebarSize} stacked={stacked} resizeDrag={resizeDrag} initialWidth={sidebarConfig.initialWidth ?? 30} />}
    <div className="function-graph-main">
      <div role="img" aria-label="Interactive Cartesian graph" className="function-graph-viewport"><FunctionGraphCanvas key={inspectionReset} values={values} hidden={hidden} focused={focused} view={view} setView={setView} axis={axis} showCoordinates={showCoordinates} showEndpoints={showEndpoints} tooltipFields={curveTooltipFields} renderTooltip={renderCurveTooltip} debugKeepTooltips={debugKeepTooltips} /></div>
      <FunctionGraphControls expanded={expanded} axis={axis} onToggleFullscreen={() => setExpanded(v => !v)} onToggleAxis={axis => setAxis(v => v === axis ? "both" : axis)} onZoom={zoom} onReset={() => reset(resetOptions ?? { view: true })} resetLabel={resetOptions === undefined ? "Reset view" : "Reset graph"} />
    </div>
  </div>;
}
