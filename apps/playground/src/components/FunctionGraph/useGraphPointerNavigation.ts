import { useEffect, useRef, useState, type Dispatch, type SetStateAction, type RefObject, type PointerEvent } from "react";
import type { GraphBounds, GraphAxis, GraphInteractionConfig } from "./graphTypes.js";
import { zoomBounds } from "./graphViewport.js";

export function useGraphPointerNavigation(canvas: RefObject<HTMLCanvasElement | null>, size: {w:number;h:number}, axis: GraphAxis, setView: Dispatch<SetStateAction<GraphBounds>>, interaction?: GraphInteractionConfig) {
  const pointers = useRef(new Map<number,{x:number;y:number}>());
  const [dragging,setDragging] = useState(false);
  const [hover,setHover] = useState<{x:number;y:number} | null>(null);
  useEffect(()=>{
    const el=canvas.current;
    if(!el || interaction?.wheelZoom === false)return;
    const wheel=(event:WheelEvent)=>{event.preventDefault();const rect=el.getBoundingClientRect();const fx=(event.clientX-rect.left)/rect.width,fy=(event.clientY-rect.top)/rect.height;setView(v=>zoomBounds(v,Math.exp(Math.max(-1,Math.min(1,event.deltaY*.002))),axis,fx,fy));};
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[axis,setView,interaction?.wheelZoom]);
  const removePointer = (id:number) => { pointers.current.delete(id); setDragging(pointers.current.size > 0); };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) =>{
        if(event.button!==0 || (interaction?.pan === false && (interaction?.pinchZoom === false || event.pointerType !== "touch")))return;
        pointers.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
        event.currentTarget.setPointerCapture(event.pointerId);setHover(null);setDragging(true);
      };
  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) =>{
        const p=pointers.current.get(event.pointerId);
        const rect=event.currentTarget.getBoundingClientRect();
        if(!p){if(pointers.current.size===0 && event.pointerType==="mouse")setHover({x:event.clientX-rect.left,y:event.clientY-rect.top});return;}
        if(!size.w||!size.h)return;
        const others=[...pointers.current.entries()].filter(([id])=>id!==event.pointerId);
        const next={x:event.clientX,y:event.clientY};
        pointers.current.set(event.pointerId,next);
        if(others.length){
          if(interaction?.pinchZoom === false)return;
          const q=others[0][1];
          const before=Math.hypot(p.x-q.x,p.y-q.y),after=Math.hypot(next.x-q.x,next.y-q.y);
          if(before<2||after<2)return;
          const fx=((p.x+q.x)/2-rect.left)/size.w,fy=((p.y+q.y)/2-rect.top)/size.h;
          setView(v=>zoomBounds(v,before/after,axis,fx,fy));
        }else{
          if(interaction?.pan === false)return;
          setView(([l,t,r,b])=>{
            const dx=(next.x-p.x)*(r-l)/size.w,dy=(next.y-p.y)*(t-b)/size.h;
            return [l-dx,t+dy,r-dx,b+dy];
          });
        }
      };
  const onPointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
    removePointer(event.pointerId);
    if (event.type === "pointerup" && event.pointerType === "mouse" && pointers.current.size === 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      setHover(x >= 0 && x <= rect.width && y >= 0 && y <= rect.height ? {x,y} : null);
    } else if (event.type === "pointercancel") setHover(null);
  };
  return { hover, dragging, pointerHandlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onLostPointerCapture: onPointerEnd, onPointerLeave: () => setHover(null) } };
}
