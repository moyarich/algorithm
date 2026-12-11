import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Nested = number | Nested[];
type Walk = { note:string; pending:string[]; output:number[]; groups:number[][]; current:number[]; boundary?:number };
const input: Nested[]=[1,[2,3],[4,[5]],6];
const label=(item:Nested)=>JSON.stringify(item);

export function nestedFrames(values:Nested[],mode:"recursive"|"stack"|"queue",broken=false):Walk[]{
  const frames:Walk[]=[],pending:Nested[]=[],output:number[]=[],groups:number[][]=[];
  let current:number[]=[],boundary:number|undefined;
  const record=(note:string)=>frames.push({note,pending:pending.map(label),output:[...output],groups:groups.map(g=>[...g]),current:[...current],boundary});
  if(mode==="recursive"){
    function walk(item:Nested){
      pending.push(item);record("Enter "+label(item));
      if(Array.isArray(item))for(const child of item)walk(child);
      else{output.push(item);record("Collect "+item);}
      pending.pop();record("Return");
    }
    record("Ready");walk(values);
  }else if(mode==="stack"){
    pending.push(...[...values].reverse());record("Push outer items in reverse order");
    while(pending.length){
      const item=pending.pop()!;record("Pop "+label(item));
      if(Array.isArray(item)){for(const child of [...item].reverse()){pending.push(child);record("Push "+label(child));}}
      else{output.push(item);record("Collect "+item);}
    }
  }else{
    pending.push(...values);record("Enqueue outer items");
    while(pending.length){
      const size=pending.length;boundary=size;current=[];record("Start level with "+size+" items");
      for(let i=0;i<(broken?pending.length:size);i++){
        const item=pending.shift()!;
        boundary=Math.max(0,size-i-1);record("Dequeue "+label(item));
        if(Array.isArray(item)){pending.push(...item);record("Enqueue children for the next level");}
        else{current.push(item);output.push(item);record("Collect "+item);}
      }
      groups.push([...current]);current=[];boundary=undefined;record("Finish level");
    }
  }
  record("Finished");return frames;
}

type Cell=readonly [number,number];
type GridFrame={note:string;distances:number[][];queue:Cell[];active?:Cell;probe?:Cell;path:Cell[];result?:number};
const boards=[
  {label:"Reachable",grid:[[0,0,0,1,0],[1,1,0,1,0],[0,0,0,0,0],[0,1,1,1,0]]},
  {label:"Walled",grid:[[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0]]},
  {label:"Start is goal",grid:[[0]]},
];
export function gridBfsFrames(grid:number[][]):GridFrame[]{
  const rows=grid.length,cols=grid[0].length;
  const distances=grid.map(row=>row.map(()=>-1));
  const parents=new Map<string,Cell>();
  const queue:Cell[]=[[0,0]],frames:GridFrame[]=[];
  let active:Cell|undefined,probe:Cell|undefined,path:Cell[]=[],result:number|undefined;
  const record=(note:string)=>frames.push({note,distances:distances.map(row=>[...row]),queue:[...queue],active,probe,path:[...path],result});
  distances[0][0]=0;record("Mark start visited and enqueue it");
  while(queue.length){
    active=queue.shift()!;probe=undefined;
    const [r,c]=active;record("Dequeue ("+r+", "+c+")");
    if(r===rows-1&&c===cols-1){
      result=distances[r][c];let cur:Cell|undefined=active;
      while(cur){path.unshift(cur);cur=parents.get(cur.join(","));}
      record("Goal reached at distance "+result);return frames;
    }
    for(const [dr,dc] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const nr=r+dr,nc=c+dc;probe=[nr,nc];
      if(nr<0||nr>=rows||nc<0||nc>=cols){record("Reject: outside grid");continue;}
      if(grid[nr][nc]===1){record("Reject: wall");continue;}
      if(distances[nr][nc]!==-1){record("Reject: already discovered");continue;}
      distances[nr][nc]=distances[r][c]+1;parents.set(probe.join(","),active);queue.push(probe);
      record("Discover and enqueue ("+nr+", "+nc+")");
    }
  }
  active=undefined;probe=undefined;result=-1;record("Queue exhausted: goal unreachable");return frames;
}

export function NestedTraversalSimulator({mode}:{mode:"flatten"|"levels"|"grid"}){
  const [broken,setBroken]=useState(false);
  const [index,setIndex]=useState(0);
  const [strategy,setStrategy]=useState<"recursive"|"stack">("recursive");
  if(mode==="grid"){
    const board=boards[index];
    return <section aria-label="Grid breadth-first search">
      <label>Grid <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{boards.map((b,i)=><option key={b.label} value={i}>{b.label}</option>)}</select></label>
      <TracePlayer key={index} frames={gridBfsFrames(board.grid)} render={frame=><>
        <p role="status">{frame.note}</p>
        <table aria-label="Grid distances"><tbody>{board.grid.map((row,r)=><tr key={r}>{row.map((wall,c)=>{
          const same=(cell?:Cell)=>cell?.[0]===r&&cell?.[1]===c;
          const onPath=frame.path.some(same);
          return <td key={c} style={{padding:12,textAlign:"center",border:same(frame.active)||same(frame.probe)?"2px solid currentColor":"1px solid currentColor",background:onPath?"var(--mf-accent,#667eea)":wall?"var(--mf-soft,#888)":undefined}}>{wall?"Wall":frame.distances[r][c]<0?"—":frame.distances[r][c]}</td>;
        })}</tr>)}</tbody></table>
        <p>Queue: {frame.queue.map(cell=>"("+cell.join(", ")+")").join(" → ")||"Empty"}</p>
        {frame.probe&&<p>Probe: ({frame.probe.join(", ")})</p>}
        {frame.result!==undefined&&<p>Shortest distance: {frame.result}</p>}
      </>}/>
    </section>;
  }
  return <section aria-label="Nested traversal">
    <p>Input: <code>{label(input)}</code></p>
    {mode==="flatten"?<label>Implementation <select value={strategy} onChange={e=>setStrategy(e.target.value==="stack"?"stack":"recursive")}><option value="recursive">Recursive call stack</option><option value="stack">Explicit application stack</option></select></label>:<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Broken: recompute queue length during level</label>}
    <TracePlayer key={mode+strategy+String(broken)} frames={nestedFrames(input,mode==="levels"?"queue":strategy,broken)} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>{mode==="levels"?"Queue (front first)":"Stack (top last)"}: {frame.pending.join(" → ")||"Empty"} · Entries: {frame.pending.length}</p>
      {frame.boundary!==undefined&&<p>Original level items remaining: {frame.boundary}</p>}
      {mode==="levels"?<><p>Current group: {JSON.stringify(frame.current)}</p><p>Completed groups: {JSON.stringify(frame.groups)}</p></>:<p>Output: {JSON.stringify(frame.output)}</p>}
    </>}/>
  </section>;
}
