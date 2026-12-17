import { useEffect, useRef, useState } from "react";
import { inDomain, safeEvaluate, sampleCurve } from "./graphGeometry.js";
import { GraphValueText, type GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue } from "./FunctionGraph.js";

export type GraphBounds = [number, number, number, number];
export function zoomBounds(view: GraphBounds, factor: number, axis: "both" | "x" | "y", fx = .5, fy = .5): GraphBounds {
  const [l,t,r,b] = view;
  const x = l + (r-l)*fx, y = t - (t-b)*fy;
  const sx = axis === "y" ? 1 : factor, sy = axis === "x" ? 1 : factor;
  if ((r-l)*sx < 1e-8 || (t-b)*sy < 1e-8 || (r-l)*sx > 1e12 || (t-b)*sy > 1e12) return view;
  return [x+(l-x)*sx,y+(t-y)*sy,x+(r-x)*sx,y+(b-y)*sy];
}

function tickStep(range: number, pixels: number) {
  const raw = range / Math.max(2,pixels/65);
  const base = 10 ** Math.floor(Math.log10(raw));
  return ([1,2,5,10].find(n => n*base >= raw) ?? 10)*base;
}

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
  const inspectedX = hover && w ? l + hover.x*(r-l)/w : null;
  const inspected = inspectedX === null || !hover || !h ? [] : values.flatMap(value => {
    if (hidden.includes(value.id)) return [];
    const x = value.integerOnly ? Math.round(inspectedX) : inspectedX;
    if (!inDomain(value,x)) return [];
    const y = safeEvaluate(value,x);
    const sx = (x-l)*w/(r-l), sy = (t-y)*h/(t-b);
    return Number.isFinite(y) && Math.hypot(sx-hover.x,sy-hover.y) <= 12 ? [{value,x,y}] : [];
  });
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
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(w*dpr); el.height = Math.round(h*dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const [l,t,r,b] = view;
    const px = (x:number) => (x-l)*w/(r-l);
    const py = (y:number) => (t-y)*h/(t-b);
    const ink = getComputedStyle(el).color;
    ctx.font = "11px system-ui";
    ctx.lineWidth = 1;
    const xs = tickStep(r-l,w), ys = tickStep(t-b,h);
    for (const [lo,hi,step,horizontal] of [[l,r,xs,false],[b,t,ys,true]] as const) {
      for(let n=Math.ceil(lo/step); n<=Math.floor(hi/step); n++) {
        const v=n*step;
        const p=horizontal?py(v):px(v);
        ctx.globalAlpha = n===0?.55:.12;
        ctx.strokeStyle=ink;ctx.beginPath();
        if(horizontal){ctx.moveTo(0,p);ctx.lineTo(w,p);}else{ctx.moveTo(p,0);ctx.lineTo(p,h);}
        ctx.stroke();
        ctx.globalAlpha=.75;ctx.fillStyle=ink;
        if(n!==0) {
          const label=Number(v.toPrecision(6)).toString();
          if(horizontal) ctx.fillText(label,Math.max(3,Math.min(w-45,px(0)+5)),Math.max(11,p-4));
          else ctx.fillText(label,Math.min(w-30,p+3),Math.max(12,Math.min(h-4,py(0)+14)));
        }
      }
    }
    ctx.globalAlpha=1;
    const active=values.filter(v=>!hidden.includes(v.id));
    const ordered=active.filter(v=>v.id!==focused).concat(active.filter(v=>v.id===focused));
    for(const value of ordered){
      ctx.strokeStyle=value.color;ctx.fillStyle=value.color;ctx.lineWidth=value.id===focused?3.5:2;
      ctx.globalAlpha=focused && active.some(v=>v.id===focused) && value.id!==focused ? .35 : 1;
      const min=Math.max(l,value.domain?.[0]??l),max=Math.min(r,value.domain?.[1]??r);
      if(max<min)continue;
      const evaluate=(x:number)=>{try{return value.evaluate(x);}catch{return NaN;}};
      if(value.integerOnly){
        const start=Math.ceil(min),end=Math.floor(max),step=Math.max(1,Math.ceil((end-start)/2000));
        for(let x=start;x<=end;x+=step){const y=evaluate(x);if(!inDomain(value,x)||!Number.isFinite(y)||y<b||y>t)continue;ctx.beginPath();ctx.arc(px(x),py(y),3,0,Math.PI*2);ctx.stroke();}
        continue;
      }
      ctx.beginPath();
      for (const [a,b] of sampleCurve(value,min,max,px,py,w,h)) {
        ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      }
      ctx.stroke();
      if (showEndpoints && value.domain) {
        for (const [x,open] of [[value.domain[0],value.openStart],[value.domain[1],value.openEnd]] as const) {
          if (x === undefined || x<l || x>r) continue;
          const y=evaluate(x);
          if (!Number.isFinite(y) || y<b || y>t) continue;
          ctx.beginPath();ctx.arc(px(x),py(y),3.5,0,Math.PI*2);
          ctx.fillStyle=open ? getComputedStyle(el).backgroundColor : value.color;
          if(open && (ctx.fillStyle === "rgba(0, 0, 0, 0)" || ctx.fillStyle === "transparent")) ctx.fillStyle = getComputedStyle(el).getPropertyValue("--background").trim() || "#fff";
          ctx.fill();ctx.stroke();
        }
      }
    }
    ctx.globalAlpha=1;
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
