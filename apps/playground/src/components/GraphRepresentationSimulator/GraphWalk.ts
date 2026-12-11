import { adjacencyList, vertexName, type Graph } from "./GraphModel.ts";

export type WalkMode="recursive"|"iterative"|"bfs"|"components-dfs"|"components-bfs"|"distance"|"path";
export type WalkFrame={note:string;active:number|null;frontier:number[];visited:number[];order:number[];distance:Record<number,number>;parent:Record<number,number|null>;labels:Record<number,number>;component:number;edgeChecks:number;path:number[];done:boolean;truncated:boolean};
export function graphWalkFrames(graph:Graph,mode:WalkMode,start=0,target=4,broken=false,reverse=false):WalkFrame[]{
  const adjacency=adjacencyList(graph),frames:WalkFrame[]=[],frontier:number[]=[],visited=new Set<number>(),order:number[]=[],distance:Record<number,number>={},parent:Record<number,number|null>={},labels:Record<number,number>={};
  let component=0,edgeChecks=0,active:number|null=null,path:number[]=[],done=false,truncated=false;
  const record=(note:string)=>frames.push({note,active,frontier:[...frontier],visited:[...visited],order:[...order],distance:{...distance},parent:{...parent},labels:{...labels},component,edgeChecks,path:[...path],done,truncated});
  const full=mode==="components-dfs"||mode==="components-bfs";
  const recursive=mode==="recursive"||mode==="components-dfs";
  const iterative=mode==="iterative";
  if(full&&graph.directed)throw new Error("Connected components here require an undirected graph");
  function discover(v:number,from:number|null){
    visited.add(v);labels[v]=component;parent[v]=from;distance[v]=from===null?0:distance[from]+1;
  }
  function dfs(v:number,from:number|null):void{
    if(truncated)return;
    if(!broken&&visited.has(v)){active=v;record("Already visited; return");return;}
    if(broken&&order.length>=12){truncated=true;record("Stop after 12 visits: missing visited check");return;}
    discover(v,from);frontier.push(v);order.push(v);active=v;record("Enter vertex "+vertexName(v));
    for(const {vertex:next} of adjacency[v]){
      edgeChecks++;active=v;record("Examine edge to "+vertexName(next));dfs(next,v);
      if(truncated)break;
    }
    frontier.pop();active=v;record("Return from "+vertexName(v));
  }
  function loop(seed:number){
    frontier.push(seed);
    if(!iterative)discover(seed,null);
    record("Seed frontier");
    const proposals: {v:number;from:number|null;depth:number}[]=[{v:seed,from:null,depth:0}];
    let head=0;
    while(iterative?proposals.length:head<proposals.length){
      if(broken&&order.length>=12){truncated=true;record("Stop after 12 visits: missing visited check");return;}
      const entry=iterative?proposals.pop()!:proposals[head++];
      const v=entry.v;active=v;
      if(iterative)frontier.pop();else frontier.shift();
      if(iterative&&!broken&&visited.has(v)){record("Pop duplicate; skip");continue;}
      if(iterative)discover(v,entry.from);
      order.push(v);record(iterative?"Pop and visit "+vertexName(v):"Dequeue and process "+vertexName(v));
      if(mode==="path"&&v===target)return;
      const neighbors=iterative&&reverse?[...adjacency[v]].reverse():adjacency[v];
      for(const {vertex:next} of neighbors){
        edgeChecks++;record("Examine edge to "+vertexName(next));
        if(!broken&&visited.has(next)){record("Already discovered; skip");continue;}
        if(!iterative){
          if(!visited.has(next))discover(next,v);
        }
        proposals.push({v:next,from:v,depth:entry.depth+1});frontier.push(next);record(iterative?"Push "+vertexName(next):"Enqueue "+vertexName(next));
      }
    }
  }
  record("Ready");
  if(graph.size===0){done=true;record("Empty graph");return frames;}
  const seeds=full?Array.from({length:graph.size},(_,i)=>i):[start];
  for(const seed of seeds){
    active=seed;
    if(visited.has(seed)){record("Outer loop: vertex already labeled");continue;}
    component++;record("Launch traversal "+component);
    if(recursive)dfs(seed,null);else loop(seed);
    if(truncated)break;
  }
  if(mode==="path"&&visited.has(target)&&!truncated){
    let node:number|null=target;
    while(node!==null){path.push(node);active=node;record("Follow parent backward");node=parent[node];}
    path.reverse();record("Reverse to obtain shortest path");
  }
  active=null;done=true;record(truncated?"Stopped safely":mode==="path"&&!path.length?"Target unreachable":"Finished");return frames;
}
