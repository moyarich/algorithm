import { useLayoutEffect, useRef, useState } from "react";
import { drawFunctionGraph } from "./drawFunctionGraph.js";
import { inspectGraph, nearestGraphHit } from "./inspectGraph.js";
import { type GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue, GraphBounds, CurveTooltipRenderer } from "./graphTypes.js";
import { GraphMarkerLayer } from "./GraphMarkerLayer.js";
import { GraphCurveTooltip } from "./GraphCurveTooltip.js";
import { useGraphPointerNavigation } from "./useGraphPointerNavigation.js";

export function FunctionGraphCanvas({ values, hidden, focused, view, setView, axis, showCoordinates, showEndpoints, tooltipFields, renderTooltip }: {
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
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size,setSize] = useState({w:0,h:0});
  const { hover, dragging, pointerHandlers } = useGraphPointerNavigation(canvas, size, axis, setView);
  const {w,h} = size;
  const inspected = inspectGraph(values, hidden, view, size, hover);
  const nearest = dragging ? undefined : nearestGraphHit(inspected, focused);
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
    drawFunctionGraph(el, size, view, values, hidden, focused);
  },[size,view,values,hidden,focused]);
  return <div className="function-graph-canvas-wrap">
    <canvas ref={canvas} className="function-graph-canvas"
      data-cursor={dragging ? "grabbing" : nearest && tooltipFields !== false && (showCoordinates || renderTooltip || tooltipFields?.length) ? "none" : "grab"}
      {...pointerHandlers} />
    <GraphMarkerLayer values={values} hidden={hidden} focused={focused} view={view} size={size} showEndpoints={showEndpoints} />
    {nearest && <GraphCurveTooltip hit={nearest} width={w} height={h} fields={tooltipFields} renderTooltip={renderTooltip} showCoordinates={showCoordinates} />}
  </div>;
}
