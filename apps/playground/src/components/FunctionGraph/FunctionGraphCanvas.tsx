import { useEffect, useRef, useState } from "react";
import { drawFunctionGraph } from "./drawFunctionGraph.js";
import { inspectGraph } from "./inspectGraph.js";
import { type GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { GraphCurveTooltip } from "./GraphCurveTooltip.js";
import { useGraphPointerNavigation } from "./useGraphPointerNavigation.js";

export function FunctionGraphCanvas({ values, hidden, focused, view, setView, axis, showCoordinates, showEndpoints, tooltipFields }: {
  values: readonly CompiledGraphValue[];
  hidden: readonly string[];
  focused: string | null;
  view: GraphBounds;
  setView: React.Dispatch<React.SetStateAction<GraphBounds>>;
  axis: "both" | "x" | "y";
  showCoordinates: boolean;
  showEndpoints: boolean;
  tooltipFields?: readonly GraphTextField[] | false;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size,setSize] = useState({w:0,h:0});
  const { hover, pointerHandlers } = useGraphPointerNavigation(canvas, size, axis, setView);
  const {w,h} = size;
  const inspected = inspectGraph(values, hidden, view, size, hover);
  const nearest = inspected.reduce<(typeof inspected)[number] | undefined>((best, hit) => !best || hit.distance < best.distance || (hit.distance === best.distance && hit.value.id === focused) ? hit : best, undefined);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => setSize({w:el.clientWidth,h:el.clientHeight});
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  },[]);
  useEffect(() => {
    const el = canvas.current;
    const {w,h} = size;
    if (!el || !w || !h) return;
    drawFunctionGraph(el, size, view, values, hidden, focused, showEndpoints);
  },[size,view,values,hidden,focused,showEndpoints]);
  return <div className="function-graph-canvas-wrap">
    <canvas ref={canvas} className="function-graph-canvas"
      {...pointerHandlers} />
    {nearest && <GraphCurveTooltip hit={nearest} width={w} height={h} fields={tooltipFields} showCoordinates={showCoordinates} />}
  </div>;
}
