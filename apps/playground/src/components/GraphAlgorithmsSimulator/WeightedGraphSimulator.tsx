import { useId, useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Proposal = readonly [distance: number, vertex: number];
type Edge = readonly [from: number, to: number, weight: number];
type Network = { label: string; size: number; edges: Edge[] };
const networks: Network[] = [
  {label:"Lesson network",size:4,edges:[[1,2,4],[1,3,1],[2,4,1],[3,2,2],[3,4,5]]},
  {label:"Unreachable vertex",size:3,edges:[[1,2,2]]},
  {label:"Single vertex",size:1,edges:[]},
  {label:"Zero-weight edges",size:3,edges:[[1,2,0],[2,3,0]]},
];
const compare = (a:Proposal,b:Proposal) => a[0]-b[0] || a[1]-b[1];

export class ProposalHeap {
  private items: Proposal[] = [];
  get size() { return this.items.length; }
  snapshot() { return [...this.items]; }
  push(value: Proposal) {
    const a=this.items;
    a.push(value);
    let i=a.length-1;
    while(i>0) {
      const p=Math.floor((i-1)/2);
      if(compare(a[p],a[i])<=0) break;
      [a[p],a[i]]=[a[i],a[p]];
      i=p;
    }
  }
  pop(): Proposal | undefined {
    const a=this.items;
    if(!a.length) return undefined;
    const first=a[0], last=a.pop()!;
    if(a.length) {
      a[0]=last;
      let i=0;
      while(true) {
        const left=2*i+1,right=left+1;
        let smallest=i;
        if(left<a.length && compare(a[left],a[smallest])<0) smallest=left;
        if(right<a.length && compare(a[right],a[smallest])<0) smallest=right;
        if(smallest===i) break;
        [a[i],a[smallest]]=[a[smallest],a[i]];
        i=smallest;
      }
    }
    return first;
  }
}
const pair=(p:Proposal)=>"("+p.join(", ")+")";
type HeapFrame = { heap: Proposal[]; removed: Proposal[]; note: string };
export function heapFrames(): HeapFrame[] {
  const heap=new ProposalHeap(), removed:Proposal[]=[];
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
type DistanceFrame = { heap: Proposal[]; distances: number[]; settled: number[]; note: string; current?: Proposal; edge?: Edge; result?: number };
export function dijkstraFrames(network:Network): DistanceFrame[] {
  const {size,edges}=network;
  if(edges.some(([, ,w])=>w<0)) throw new Error("Dijkstra requires nonnegative weights");
  const adjacency:Edge[][]=Array.from({length:size+1},()=>[]);
  for(const edge of edges) adjacency[edge[0]].push(edge);
  const distances=Array<number>(size+1).fill(Infinity);
  const settled:number[]=[];
  const heap=new ProposalHeap();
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

function HeapView({heap}:{heap:Proposal[]}) {
  const levels=heap.length?Math.floor(Math.log2(heap.length))+1:1;
  const positions=heap.map((_,i)=>{
    const level=Math.floor(Math.log2(i+1));
    return [(i-(2**level-1)+0.5)*320/2**level,25+level*55];
  });
  return <>
    <p>Heap array: {heap.map(pair).join(" · ")||"Empty"}</p>
    {heap.length>0&&<svg viewBox={"0 0 320 "+(levels*55)} role="img" aria-label="Binary min-heap" style={{width:"100%",maxWidth:400}}>
      {positions.slice(1).map(([x,y],i)=>{const [px,py]=positions[Math.floor(i/2)];return <line key={i} x1={px} y1={py} x2={x} y2={y} stroke="currentColor"/>;})}
      {positions.map(([x,y],i)=><g key={i}><rect x={x-23} y={y-13} width={46} height={26} rx={5} fill="var(--mf-bg,white)" stroke="currentColor"/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={10} fill="currentColor">{pair(heap[i])}</text></g>)}
    </svg>}
    <p>Removal preview: {[...heap].sort(compare).map(pair).join(" → ")||"Empty"}</p>
  </>;
}

function NetworkDiagram({network,frame}:{network:Network;frame:DistanceFrame}) {
  const id=useId();
  const points=network.size===4?[[40,90],[150,35],[150,145],[275,90]]:Array.from({length:network.size},(_,i)=>[45+i*100,90]);
  return <svg viewBox="0 0 320 180" role="img" aria-label="Directed weighted network" style={{width:"100%",maxWidth:450}}>
    <defs><marker id={id} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"/></marker></defs>
    {network.edges.map((edge,i)=>{
      const [a,b,w]=edge,[x,y]=points[a-1],[u,v]=points[b-1];
      const length=Math.hypot(u-x,v-y)||1,dx=(u-x)/length,dy=(v-y)/length;
      return <g key={i}><line x1={x+dx*16} y1={y+dy*16} x2={u-dx*20} y2={v-dy*20} stroke="currentColor" strokeWidth={frame.edge===edge?4:1.5} markerEnd={"url(#"+id+")"}/><text x={(x+u)/2-dy*12} y={(y+v)/2+dx*12} textAnchor="middle" fill="currentColor" fontSize={12}>{w}</text></g>;
    })}
    {points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={16} fill={frame.current?.[1]===i+1?"var(--mf-accent,#667eea)":frame.settled.includes(i+1)?"var(--mf-soft,#aaa)":"var(--mf-bg,white)"} stroke="currentColor"/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor">{i+1}</text></g>)}
  </svg>;
}

function Dijkstra() {
  const [index,setIndex]=useState(0);
  const network=networks[index];
  return <>
    <label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{networks.map((n,i)=><option key={n.label} value={i}>{n.label}</option>)}</select></label>
    <TracePlayer key={index} frames={dijkstraFrames(network)} render={frame=><>
      <p role="status">{frame.note}</p>
      <NetworkDiagram network={network} frame={frame}/>
      <p>Current proposal: {frame.current?pair(frame.current):"None"}</p>
      <p>Finalized: {frame.settled.join(", ")||"None"}</p>
      <table aria-label="Distance records"><thead><tr><th>Vertex</th><th>Distance</th><th>Finalized</th></tr></thead><tbody>{frame.distances.slice(1).map((distance,i)=><tr key={i}><td>{i+1}</td><td>{Number.isFinite(distance)?distance:"∞"}</td><td>{frame.settled.includes(i+1)?"Yes":"No"}</td></tr>)}</tbody></table>
      <HeapView heap={frame.heap}/>
      {frame.result!==undefined&&<p>Result: {frame.result}</p>}
    </>}/>
  </>;
}

export function WeightedGraphSimulator({mode}:{mode:"dijkstra"|"priority-queue"}) {
  if(mode==="dijkstra") return <Dijkstra/>;
  return <TracePlayer frames={heapFrames()} render={frame=><><p role="status">{frame.note}</p><HeapView heap={frame.heap}/><p>Removed: {frame.removed.map(pair).join(" → ")||"None"}</p></>}/>;
}
