import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { inDomain, safeEvaluate, sampleCurve, graphEndpoints } from "./graphGeometry.js";
import { tickStep, graphTransform } from "./graphViewport.js";

export function drawFunctionGraph(el: HTMLCanvasElement, size: {w:number;h:number}, view: GraphBounds, values: readonly CompiledGraphValue[], hidden: readonly string[], focused: string | null, showEndpoints: boolean) {
  const {w,h} = size;
  if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(w*dpr); el.height = Math.round(h*dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const [l,t,r,b] = view;
    const {px,py} = graphTransform(view,size);
    const ink = getComputedStyle(el).color;
    ctx.font = "11px system-ui";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 1;
    const xs = tickStep(r-l,w*1.35), ys = tickStep(t-b,h*1.35);
    for (const [lo,hi,step,horizontal] of [[l,r,xs,false],[b,t,ys,true]] as const) {
      for(let n=Math.ceil(lo/step); n<=Math.floor(hi/step); n++) {
        const v=n*step;
        const p=horizontal?py(v):px(v);
        ctx.globalAlpha = n===0 ? .45 : .10;
        ctx.setLineDash(n===0 ? [4,3] : []);
        ctx.strokeStyle=ink;ctx.beginPath();
        if(horizontal){ctx.moveTo(0,p);ctx.lineTo(w,p);}else{ctx.moveTo(p,0);ctx.lineTo(p,h);}
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha=.65;ctx.fillStyle=ink;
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
      ctx.strokeStyle=value.color;ctx.fillStyle=value.color;ctx.lineWidth=value.id===focused?3:1.8;
      ctx.globalAlpha=focused && active.some(v=>v.id===focused) && value.id!==focused ? .35 : 1;
      const min=Math.max(l,value.domain?.[0]??l),max=Math.min(r,value.domain?.[1]??r);
      if(max<min)continue;
      const evaluate=(x:number)=>safeEvaluate(value,x);
      if(value.integerOnly){
        const start=Math.ceil(min),end=Math.floor(max),step=Math.max(1,Math.ceil((end-start)/2000));
        for(let x=start;x<=end;x+=step){const y=evaluate(x);if(!inDomain(value,x)||!Number.isFinite(y)||y<b||y>t)continue;ctx.beginPath();ctx.arc(px(x),py(y),3,0,Math.PI*2);ctx.stroke();}
        continue;
      }
      ctx.beginPath();
      let previous: {x:number;y:number} | undefined;
      for (const [a,b] of sampleCurve(value,min,max,px,py,w,h)) {
        if (!previous || Math.hypot(previous.x-a.x,previous.y-a.y)>1e-5) ctx.moveTo(a.x,a.y);
        ctx.lineTo(b.x,b.y);previous=b;
      }
      ctx.stroke();
    }
    // Draw endpoints after every curve, so later curves cannot paint over their rings.
    if (showEndpoints) {
      const background = getComputedStyle(el.closest(".function-graph") ?? el).backgroundColor;
      for (const value of ordered) {
        ctx.globalAlpha = focused && active.some(v=>v.id===focused) && value.id!==focused ? .35 : 1;
        for (const {x,y,open} of graphEndpoints(value)) {
          if (x<l || x>r || y<b || y>t) continue;
          ctx.lineWidth=1.8;
          ctx.strokeStyle=value.color;
          ctx.fillStyle=open ? background : value.color;
          ctx.beginPath();
          ctx.arc(px(x),py(y),4,0,Math.PI*2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha=1;
}
