import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { drawFunctionGraph } from "./drawFunctionGraph.js";
import { inspectGraph, nearestGraphHit } from "./inspectGraph.js";
import { type GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue, GraphBounds, CurveTooltipRenderer, GraphInteractionConfig, GraphAxesConfig, GraphGridConfig } from "./graphTypes.js";
import { collectGraphMarkers } from "./graphMarkers.js";
import { graphTransform } from "./graphViewport.js";
import { GraphMarkerLayer } from "./GraphMarkerLayer.js";
import { GraphCurveTooltip } from "./GraphCurveTooltip.js";
import { useGraphPointerNavigation } from "./useGraphPointerNavigation.js";

export function FunctionGraphCanvas({ values, hidden, focused, view, setView, axis, showCoordinates, showEndpoints, tooltipFields, renderTooltip, debugKeepTooltips, interaction, axes, grid }: {
  values: readonly CompiledGraphValue[];
  hidden: readonly string[];
  focused: string | null;
  view: GraphBounds;
  setView: React.Dispatch<React.SetStateAction<GraphBounds>>;
  axis: "both" | "x" | "y";
  showCoordinates: boolean;
  showEndpoints: boolean;
  tooltipFields?: readonly GraphTextField[] | false;
  renderTooltip?: CurveTooltipRenderer;
  debugKeepTooltips?: boolean;
  interaction?: GraphInteractionConfig;
  axes?: GraphAxesConfig;
  grid?: GraphGridConfig;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size,setSize] = useState({w:0,h:0});
  const { hover, dragging, pointerHandlers } = useGraphPointerNavigation(canvas, size, axis, setView, interaction);
  const {w,h} = size;
  const inspected = inspectGraph(values, hidden, view, size, interaction?.hover === false ? null : hover, interaction?.hitTolerance);
  const nearest = dragging ? undefined : nearestGraphHit(inspected, focused);
  const [retained, setRetained] = useState<typeof nearest>();
  useEffect(() => {
    if (debugKeepTooltips && nearest) setRetained(previous => previous?.value === nearest.value && previous.x === nearest.x && previous.y === nearest.y ? previous : nearest);
  }, [debugKeepTooltips, nearest]);
  useEffect(() => {
    if (!debugKeepTooltips) { setRetained(undefined); return; }
    const clear = (event: KeyboardEvent) => { if (event.key === "Escape") setRetained(undefined); };
    window.addEventListener("keydown", clear);
    return () => window.removeEventListener("keydown", clear);
  }, [debugKeepTooltips]);
  const transform = graphTransform(view,size);
  const saved = debugKeepTooltips && retained && !hidden.includes(retained.value.id) && values.includes(retained.value)
    ? {...retained,sx:transform.px(retained.x),sy:transform.py(retained.y)} : undefined;
  const hit = dragging || interaction?.hover === false ? undefined : nearest ?? (saved && saved.sx>=0 && saved.sx<=w && saved.sy>=0 && saved.sy<=h ? saved : undefined);
  const markerGroups = useMemo(() => collectGraphMarkers(values.filter(value=>!hidden.includes(value.id)),view,showEndpoints),[values,hidden,view,showEndpoints]);
  const hasMarker = !!hit && markerGroups.some(group => group.some(marker => marker.value.id === hit.value.id && marker.x === hit.x && marker.y === hit.y));
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      const {width:w,height:h} = el.getBoundingClientRect();
      setSize(previous => previous.w === w && previous.h === h ? previous : {w,h});
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  },[]);
  useLayoutEffect(() => {
    const el = canvas.current;
    const {w,h} = size;
    if (!el || !w || !h) return;
    drawFunctionGraph(el, size, view, values, hidden, focused, axes, grid);
  },[size,view,values,hidden,focused,axes,grid]);
  return <div className="function-graph-canvas-wrap">
    <canvas ref={canvas} className="function-graph-canvas"
      style={{touchAction: interaction?.pan === false && interaction?.pinchZoom === false ? "auto" : undefined}}
      data-cursor={dragging ? "grabbing" : nearest && tooltipFields !== false && (showCoordinates || renderTooltip || tooltipFields === undefined || tooltipFields?.length) ? "none" : "grab"}
      {...pointerHandlers} />
    <GraphMarkerLayer values={values} hidden={hidden} focused={focused} view={view} size={size} showEndpoints={showEndpoints} />
    {hit && <GraphCurveTooltip hit={hit} coordinatePrecision={interaction?.coordinatePrecision} showPoint={!hasMarker} width={w} height={h} fields={tooltipFields} renderTooltip={renderTooltip} showCoordinates={showCoordinates} />}
  </div>;
}
