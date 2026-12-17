import { collectGraphMarkers } from "./graphMarkers.js";
import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";

export function drawGraphMarkers(ctx: CanvasRenderingContext2D, values: readonly CompiledGraphValue[], view: GraphBounds, px:(x:number)=>number, py:(y:number)=>number, background:string, focused:string|null, showEndpoints:boolean) {
  const focusedVisible = values.some(value => value.id === focused);
  for (const group of collectGraphMarkers(values,view,showEndpoints)) {
    // Filled points occupy the center; excluded boundaries remain hollow rings.
    const ordered = [...group].sort((a,b) => Number(a.open)-Number(b.open));
    const {x,y} = ordered[0];
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.arc(px(x),py(y),3.5+(ordered.length-1)*2+1,0,Math.PI*2);
    ctx.fill();
    for (let i=0; i<ordered.length; i++) {
      const marker = ordered[i];
      ctx.globalAlpha = focusedVisible && marker.value.id !== focused ? .35 : 1;
      ctx.strokeStyle = marker.value.color;
      ctx.fillStyle = marker.value.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(px(x),py(y),3.5+i*2,0,Math.PI*2);
      if (i===0 && !marker.open) ctx.fill();
      else ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
}
