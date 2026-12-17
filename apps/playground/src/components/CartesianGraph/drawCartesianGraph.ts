import type { CompiledGraphValue, GraphBounds, GraphAxesConfig, GraphGridConfig } from "./graphTypes.js";
import { sampleCurve } from "./graphGeometry.js";
import { tickStep, graphTransform } from "./graphViewport.js";

export function drawCartesianGraph(el: HTMLCanvasElement, size: {w:number;h:number}, view: GraphBounds, values: readonly CompiledGraphValue[], hidden: readonly string[], focused: string | null, axes?: GraphAxesConfig, grid?: GraphGridConfig) {
  const {w,h} = size;
  const [l,t,r,b] = view;
  if (!w || !h || !view.every(Number.isFinite) || r<=l || t<=b) return;
  const dpr = window.devicePixelRatio || 1;
  el.width = Math.max(1,Math.round(w*dpr)); el.height = Math.max(1,Math.round(h*dpr));
  const ctx = el.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(el.width/w,0,0,el.height/h,0,0);
  const {px,py} = graphTransform(view,size);
  const style = getComputedStyle(el);
  const token = (name:string,fallback:string) => style.getPropertyValue("--_cg-"+name).trim() || fallback;
  const num = (name:string,fallback:number,min=0,max=1000) => {
    const value = Number.parseFloat(token(name,String(fallback)));
    return Number.isFinite(value) ? Math.max(min,Math.min(max,value)) : fallback;
  };
  ctx.font = token("tick-font","11px system-ui");
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = num("grid-width",1,.1);
  const density = num("grid-density",1.35,.1,5);
  const xs = tickStep(r-l,w*density), ys = tickStep(t-b,h*density);
  for (const [lo,hi,step,horizontal] of [[l,r,xs,false],[b,t,ys,true]] as const) {
    if (!(step>0) || !Number.isFinite(step)) continue;
    const axis = horizontal ? axes?.x : axes?.y;
    const tickAxis = horizontal ? axes?.y : axes?.x;
    const first = Math.ceil(lo/step), last = Math.floor(hi/step);
    for(let i=0;i<=Math.min(2000,last-first);i++) {
      const n=first+i, v=n*step, p=horizontal?py(v):px(v);
      if (n===0 ? axis?.visible !== false : grid?.visible !== false) {
        ctx.globalAlpha = n===0 ? num("axis-opacity",.45,0,1) : num("grid-opacity",.10,0,1);
        ctx.strokeStyle=token(n===0?"axis-color":"grid-color",style.color);
        const dash=token("axis-dash","4 3").split(/[ ,]+/).map(Number);
        ctx.setLineDash(n===0 && dash.every(x=>Number.isFinite(x)&&x>=0) ? dash : []);
        ctx.beginPath();
        if(horizontal){ctx.moveTo(0,p);ctx.lineTo(w,p);}else{ctx.moveTo(p,0);ctx.lineTo(p,h);}
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha=num("tick-opacity",.65,0,1);ctx.fillStyle=token("tick-color",style.color);
      if(n!==0 && tickAxis?.visible !== false && tickAxis?.showTicks !== false) {
        const label=Number(v.toPrecision(6)).toString();
        if(horizontal) ctx.fillText(label,Math.max(3,Math.min(w-45,px(0)+5)),Math.max(11,p-4));
        else ctx.fillText(label,Math.min(w-30,p+3),Math.max(12,Math.min(h-4,py(0)+14)));
      }
    }
  }
  ctx.globalAlpha=1;
  ctx.fillStyle=token("tick-color",style.color);
  if(axes?.x?.visible !== false && axes?.x?.label) { ctx.textAlign="right";ctx.fillText(axes.x.label,w-8,h-8); }
  if(axes?.y?.visible !== false && axes?.y?.label) { ctx.textAlign="left";ctx.fillText(axes.y.label,8,14); }
  ctx.textAlign="start";
  const active=values.filter(v=>!hidden.includes(v.id));
  const ordered=active.filter(v=>v.id!==focused).concat(active.filter(v=>v.id===focused));
  for(const value of ordered){
    ctx.strokeStyle=value.color;ctx.fillStyle=value.color;ctx.lineWidth=value.id===focused?num("selected-curve-width",3,.1):num("curve-width",1.8,.1);
    ctx.globalAlpha=focused && active.some(v=>v.id===focused) && value.id!==focused ? num("dimmed-opacity",.35,0,1) : 1;
    const min=Math.max(l,value.domain?.[0]??l),max=Math.min(r,value.domain?.[1]??r);
    if(max<min || value.integerOnly)continue;
    ctx.beginPath();
    let previous: {x:number;y:number} | undefined;
    for (const [a,b] of sampleCurve(value,min,max,px,py,w,h)) {
      if (!previous || Math.hypot(previous.x-a.x,previous.y-a.y)>1e-5) ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);previous=b;
    }
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}
