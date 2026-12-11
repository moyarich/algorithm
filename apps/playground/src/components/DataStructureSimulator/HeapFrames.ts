import { BinaryHeap } from "./BinaryHeap.js";

export type HeapMode = "push" | "pop" | "build";
type HeapFrame = { values: number[]; active: number[]; note: string };
export function heapFrames(mode: HeapMode, maximum: boolean, input: number): HeapFrame[] {
  const initial = mode==="build"?[7,2,9,4,8,5,input]:maximum?[9,7,8,2,4,5]:[2,4,5,9,7,8];
  const frames:HeapFrame[]=[];
  const heap=new BinaryHeap<number>((a,b)=>maximum?b-a:a-b,initial,event=>{
    const note=event.kind==="initialize"?(mode==="build"?"Unordered array":"Initial heap"):event.kind==="append"?"Append "+event.value:event.kind==="swap"?"Swap indices "+event.active.join(" and "):"Remove "+event.value+"; repair root";
    frames.push({values:event.values,active:event.active,note});
  });
  if(mode==="push")heap.push(input);
  if(mode==="pop")heap.pop();
  frames.push({values:heap.snapshot(),active:[],note:"Heap property restored"});
  return frames;
}

