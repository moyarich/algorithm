import { BinaryHeap } from "../DataStructureSimulator/BinaryHeap.js";

export type Proposal = readonly [distance: number, vertex: number];
type Edge = readonly [from: number, to: number, weight: number];
export type Network = { label: string; size: number; edges: readonly Edge[] };
export const compare = (a:Proposal,b:Proposal) => a[0]-b[0] || a[1]-b[1];

export const pair=(p:Proposal)=>"("+p.join(", ")+")";
type HeapFrame = { heap: Proposal[]; removed: Proposal[]; note: string };
export function heapFrames(): HeapFrame[] {
  const heap=new BinaryHeap<Proposal>(compare), removed:Proposal[]=[];
  const frames:HeapFrame[]=[];
  const record=(note:string)=>frames.push({heap:heap.snapshot(),removed:[...removed],note});
  record("Empty min-heap");
  for(const p of [[5,2],[1,3],[3,1],[1,0]] as Proposal[]) {
    heap.push(p);record("Push "+pair(p));
  }
  while(heap.size) {
    const p=heap.pop()!;removed.push(p);record("Pop "+pair(p));
  }
  return frames;
}
export type DistanceFrame = { heap: Proposal[]; distances: number[]; settled: number[]; note: string; current?: Proposal; edge?: Edge; result?: number };
export function dijkstraFrames(network:Network): DistanceFrame[] {
  const {size,edges}=network;
  if (!Number.isInteger(size) || size < 1) throw new RangeError("Expected a nonempty network");
  if (edges.some(([a,b]) => !Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < 1 || a > size || b > size)) throw new RangeError("Invalid network endpoint");
  if(edges.some(([, ,w])=>!Number.isFinite(w)||w<0)) throw new Error("Dijkstra requires finite nonnegative weights");
  const adjacency:Edge[][]=Array.from({length:size+1},()=>[]);
  for(const edge of edges) adjacency[edge[0]].push(edge);
  const distances=Array<number>(size+1).fill(Infinity);
  const settled:number[]=[];
  const heap=new BinaryHeap<Proposal>(compare);
  const frames:DistanceFrame[]=[];
  const record=(note:string,extra:Partial<Pick<DistanceFrame,"current"|"edge"|"result">>={})=>frames.push({heap:heap.snapshot(),distances:[...distances],settled:[...settled],note,...extra});
  distances[1]=0;heap.push([0,1]);
  record("Initialize source and heap");
  while(heap.size) {
    const current=heap.pop()!;
    const [distance,node]=current;
    record("Pop "+pair(current),{current});
    if(distance!==distances[node]) {record("Skip stale proposal "+pair(current),{current});continue;}
    settled.push(node);record("Finalize vertex "+node,{current});
    for(const edge of adjacency[node]) {
      const [,next,weight]=edge;
      const candidate=distance+weight;
      if(candidate<distances[next]) {
        distances[next]=candidate;
        heap.push([candidate,next]);
        record("Improve distance to "+next+" = "+candidate,{current,edge});
      } else record("Keep existing distance to "+next,{current,edge});
    }
  }
  const maximum=Math.max(...distances.slice(1));
  const result=Number.isFinite(maximum)?maximum:-1;
  record("Network delay: "+result,{result});
  return frames;
}

