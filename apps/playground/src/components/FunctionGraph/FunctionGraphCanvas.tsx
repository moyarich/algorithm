import { useEffect, useRef, useState } from "react";
import { drawFunctionGraph } from "./drawFunctionGraph.js";
import { inspectGraph } from "./inspectGraph.js";
import { GraphValueText, type GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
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
  const [l,t,r,b] = view;
  const {w,h} = size;
  const inspected = inspectGraph(values, hidden, view, size, hover);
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
    {showCoordinates && hover && w>0 && h>0 && <output className="function-graph-coordinate" style={{left:Math.max(0,Math.min(w-145,hover.x+10)),top:Math.max(0,Math.min(h-28,hover.y+10))}}>
      ({Number((l+hover.x*(r-l)/w).toPrecision(5))}, {Number((t-hover.y*(t-b)/h).toPrecision(5))})
    </output>}
    {hover && inspected.length>0 && tooltipFields!==false && <div role="tooltip" className="function-graph-curve-tooltip" style={{left:Math.max(0,Math.min(w-220,hover.x+14)),top:Math.max(0,Math.min(h-110,hover.y-90))}}>
      {inspected.map(({value,x,y})=><div key={value.id} className="function-graph-curve-entry">
        <GraphValueText value={value} fields={tooltipFields??["label","equation"]} />
        <span>({Number(x.toPrecision(6))}, {Number(y.toPrecision(6))})</span>
      </div>)}
    </div>}
  </div>;
}
