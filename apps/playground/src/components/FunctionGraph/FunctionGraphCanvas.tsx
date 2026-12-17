import { useEffect, useRef, useState } from "react";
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

export function FunctionGraphCanvas({ values, hidden, focused, view, setView, axis }: {
  values: readonly CompiledGraphValue[];
  hidden: readonly string[];
  focused: string | null;
  view: GraphBounds;
  setView: React.Dispatch<React.SetStateAction<GraphBounds>>;
  axis: "both" | "x" | "y";
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size,setSize] = useState({w:0,h:0});
  const drag = useRef<{x:number;y:number;view:GraphBounds} | null>(null);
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
        for(let x=start;x<=end;x+=step){const y=evaluate(x);if(!Number.isFinite(y)||y<b||y>t)continue;ctx.beginPath();ctx.arc(px(x),py(y),3,0,Math.PI*2);ctx.stroke();}
        continue;
      }
      ctx.beginPath();let previous:number|null=null;
      const samples=Math.max(2,Math.ceil((px(max)-px(min))*2));
      for(let i=0;i<=samples;i++){
        const x=min+(max-min)*i/samples,y=evaluate(x),p=py(y);
        if(!Number.isFinite(p)){previous=null;continue;}
        const clipped=Math.max(-h*2,Math.min(h*3,p));
        if(previous===null || (Math.abs(p-previous)>h*2 && (p<0)!==(previous<0)))ctx.moveTo(px(x),clipped);
        else ctx.lineTo(px(x),clipped);
        previous=p;
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  },[size,view,values,hidden,focused]);
  useEffect(()=>{
    const el=canvas.current;
    if(!el)return;
    const wheel=(event:WheelEvent)=>{event.preventDefault();const rect=el.getBoundingClientRect();const fx=(event.clientX-rect.left)/rect.width,fy=(event.clientY-rect.top)/rect.height;setView(v=>zoomBounds(v,Math.exp(Math.max(-1,Math.min(1,event.deltaY*.002))),axis,fx,fy));};
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[axis,setView]);
  return <canvas ref={canvas} className="function-graph-canvas"
    onPointerDown={event=>{if(event.button!==0)return;drag.current={x:event.clientX,y:event.clientY,view};event.currentTarget.setPointerCapture(event.pointerId);}}
    onPointerMove={event=>{const d=drag.current;if(!d||!size.w||!size.h)return;const [l,t,r,b]=d.view;const dx=(event.clientX-d.x)*(r-l)/size.w,dy=(event.clientY-d.y)*(t-b)/size.h;setView([l-dx,t+dy,r-dx,b+dy]);}}
    onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} />;
}
