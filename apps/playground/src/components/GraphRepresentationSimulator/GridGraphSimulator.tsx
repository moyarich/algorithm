import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { gridFrames,cellKey,gridNeighbors,type Cell,type Grid,type GridFrame } from "./GridGraph.js";

const walls=[[0,0,0],[0,1,0],[0,1,0]];
const image=[[0,0,0,0,0,0,0,0],[0,0,1,1,1,1,0,0],[0,1,1,1,1,1,1,0],[0,0,2,2,2,2,0,0],[0,0,2,3,3,2,0,0],[0,0,2,3,3,2,0,0],[4,4,4,4,4,4,4,4]];
const islands=[[1,1,0,0,0],[1,1,0,0,0],[0,0,1,0,0],[0,0,0,1,1]];
const maze=[[0,0,1,0,0],[0,1,1,0,0],[0,0,0,0,1],[1,1,1,0,0]];
const prediction=[[0,1,1,1,1],[0,0,0,1,1],[1,1,0,0,1],[1,1,1,0,0]];
const colors=["#90c6ed","#b45335","#e5c787","#795548","#61a86d","#d77aaa","#aab1c3"];
function GridBoard({grid,frame,mode,start,target,onSelect}:{grid:Grid;frame?:GridFrame;mode:string;start:Cell;target:Cell;onSelect?:(cell:Cell)=>void}){
  const current=frame?.grid??grid;
  return <div style={{display:"grid",gridTemplateColumns:"repeat("+current[0].length+",minmax(0,1fr))",gap:3,maxWidth:480,marginBlock:12}}>{current.flatMap((row,r)=>row.map((v,c)=>{
    const cell:Cell=[r,c],key=cellKey(cell),isStart=cellKey(start)===key,isEnd=cellKey(target)===key,active=frame?.active&&cellKey(frame.active)===key,path=frame?.path.some(p=>cellKey(p)===key),seen=frame?.seen.some(p=>cellKey(p)===key);
    const background=mode==="fill"?colors[v%colors.length]:path?"#7fcf9b":seen?"#b6c5f2":v===1?"#60666f":"#f5f5f5";
    const label=mode==="fill"?String(v):mode==="islands"?String(v):mode==="maze"&&isStart?"S":mode==="maze"&&isEnd?"E":frame?.distance[key]!==undefined?String(frame.distance[key]):v===1?"■":key;
    return <button key={key} type="button" disabled={!onSelect} onClick={()=>onSelect?.(cell)} aria-label={"Cell "+key+", value "+v} style={{aspectRatio:"1",padding:2,background,color:v===1&&mode!=="fill"&&!seen?"white":"#17202b",border:active?"3px solid #e09122":"1px solid #888",opacity:1,fontSize:12}}>{label}</button>;
  }))}</div>;
}
export function GridGraphSimulator({mode}:{mode:"neighbors"|"fill"|"islands"|"maze"|"predict"|"compare"}){
  const [start,setStart]=useState<Cell>(mode==="neighbors"||mode==="compare"?[1,0]:[0,0]),[color,setColor]=useState(5),[answer,setAnswer]=useState(""),[block,setBlock]=useState(false),[modified,setModified]=useState<number[][]|null>(null),[empty,setEmpty]=useState(false);
  const grid=modified??(mode==="neighbors"||mode==="compare"?walls:mode==="fill"?image:mode==="islands"?empty?islands.map(row=>row.map(()=>0)):islands:mode==="predict"?prediction:maze);
  const target:Cell=[grid.length-1,grid[0].length-1],actualMode=mode==="predict"?"maze":mode==="compare"?"neighbors":mode;
  const frames=gridFrames(grid,actualMode,start,target,color);
  const select=(cell:Cell)=>{
    if(block&&mode==="predict"){
      if(cellKey(cell)===cellKey(start)||cellKey(cell)===cellKey(target))return;
      setModified(grid.map((row,r)=>row.map((v,c)=>r===cell[0]&&c===cell[1]?1-v:v)));
    }else if(mode==="fill"||mode==="neighbors"||mode==="compare")setStart(cell);
  };
  return <section aria-label="Implicit grid graph simulator">
    {mode==="fill"&&<label>Paint color <select value={color} onChange={e=>setColor(Number(e.target.value))}>{colors.map((v,i)=><option key={v} value={i}>Color {i}</option>)}</select><span style={{display:"inline-block",background:colors[color],width:20,height:20,marginInline:6}}/></label>}
    {mode==="islands"&&<label><input type="checkbox" checked={empty} onChange={e=>setEmpty(e.target.checked)}/> All water</label>}
    {mode==="predict"&&<div><p>Predict the shortest number of moves before revealing the trace.</p><label>Prediction <select value={answer} onChange={e=>setAnswer(e.target.value)}><option value="">Choose…</option>{["-1","6","7","8","9"].map(v=><option key={v}>{v}</option>)}</select></label>{answer&&<p role="status">{answer==="7"?"Correct: seven moves.":"The original maze requires seven moves. Count edges, not cells."}</p>}{answer&&<label><input type="checkbox" checked={block} onChange={e=>setBlock(e.target.checked)}/> Toggle corridor walls by clicking cells</label>} <button type="button" onClick={()=>{setModified(null);setBlock(false);setAnswer("");}}>Reset maze</button></div>}
    <GridBoard grid={grid} mode={actualMode} start={start} target={target} onSelect={mode==="fill"||mode==="neighbors"||mode==="compare"||block?select:undefined}/>
    {mode==="compare"&&<p>A 3 × 3 grid has nine cell vertices. Its unobstructed adjacency matrix would have 81 entries and {Array.from({length:3},(_,r)=>Array.from({length:3},(_,c)=>gridNeighbors([[0,0,0],[0,0,0],[0,0,0]],[r,c],()=>true).length)).flat().reduce((a,b)=>a+b,0)} ones.</p>}
    {(mode!=="predict"||answer)&&<TracePlayer key={mode+cellKey(start)+color+JSON.stringify(grid)} frames={frames} render={frame=><>
      <p role="status">{frame.note}</p><GridBoard grid={grid} frame={frame} mode={actualMode} start={start} target={target}/>
      <p>{actualMode==="maze"?"Queue":"Call stack"}: {frame.pending.map(cell=> "("+cellKey(cell)+")").join(" → ")||"Empty"}</p>
      <p>{actualMode==="neighbors"?"Accepted neighbors":"Visited cells"}: {frame.seen.map(cell=>"("+cellKey(cell)+")").join(", ")||"None"}</p>
      {actualMode==="islands"&&<p>Islands counted: {frame.count}</p>}
      {actualMode==="maze"&&<p>Path: {frame.path.map(cell=>"("+cellKey(cell)+")").join(" → ")||"Not yet reconstructed"}</p>}
      {frame.result!==undefined&&<p>Result: {frame.result}{actualMode==="maze"&&frame.result>=0?" moves":""}</p>}
    </>}/>}
  </section>;
}
