import { useEffect, useRef, useState } from "react";
import { drawFunctionGraph } from "./drawFunctionGraph.js";
import { inspectGraph } from "./inspectGraph.js";
import { GraphValueText, type GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { zoomBounds } from "./graphViewport.js";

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
  const pointers = useRef(new Map<number,{x:number;y:number}>());
  const [hover,setHover] = useState<{x:number;y:number} | null>(null);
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
  useEffect(()=>{
    const el=canvas.current;
    if(!el)return;
    const wheel=(event:WheelEvent)=>{event.preventDefault();const rect=el.getBoundingClientRect();const fx=(event.clientX-rect.left)/rect.width,fy=(event.clientY-rect.top)/rect.height;setView(v=>zoomBounds(v,Math.exp(Math.max(-1,Math.min(1,event.deltaY*.002))),axis,fx,fy));};
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[axis,setView]);
  const removePointer = (id:number) => { pointers.current.delete(id); };
  return <div className="function-graph-canvas-wrap">
    <canvas ref={canvas} className="function-graph-canvas"
      onPointerDown={event=>{
        if(event.button!==0)return;
        pointers.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
        event.currentTarget.setPointerCapture(event.pointerId);setHover(null);
      }}
      onPointerMove={event=>{
        const p=pointers.current.get(event.pointerId);
        const rect=event.currentTarget.getBoundingClientRect();
        if(!p){if(event.pointerType==="mouse")setHover({x:event.clientX-rect.left,y:event.clientY-rect.top});return;}
        if(!size.w||!size.h)return;
        const others=[...pointers.current.entries()].filter(([id])=>id!==event.pointerId);
        const next={x:event.clientX,y:event.clientY};
        pointers.current.set(event.pointerId,next);
        if(others.length){
          const q=others[0][1];
          const before=Math.hypot(p.x-q.x,p.y-q.y),after=Math.hypot(next.x-q.x,next.y-q.y);
          if(before<2||after<2)return;
          const fx=((p.x+q.x)/2-rect.left)/size.w,fy=((p.y+q.y)/2-rect.top)/size.h;
          setView(v=>zoomBounds(v,before/after,axis,fx,fy));
        }else{
          setView(([l,t,r,b])=>{
            const dx=(next.x-p.x)*(r-l)/size.w,dy=(next.y-p.y)*(t-b)/size.h;
            return [l-dx,t+dy,r-dx,b+dy];
          });
        }
      }}
      onPointerUp={event=>removePointer(event.pointerId)}
      onPointerCancel={event=>removePointer(event.pointerId)}
      onLostPointerCapture={event=>removePointer(event.pointerId)}
      onPointerLeave={()=>setHover(null)} />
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
