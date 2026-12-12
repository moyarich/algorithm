import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { StateTable } from "./StateTable.js";
import { matrixFrames,type MatrixMode,type MatrixStrategy } from "./MatrixDecisions.js";
const grids=[[[1,3,1],[1,5,1],[4,2,1]],[[1,2,3,4]],[[1],[2],[3]],[[0]]];
const strings=[["abcde","ace"],["a","aa"],["abc","def"],["","abc"],["abcbdab","bdcaba"]];
export function MatrixSimulator({mode:initialMode="paths",initialStrategy="full",initialExample=0,initialBroken=false,compare=false}:{mode?:MatrixMode;initialStrategy?:MatrixStrategy;initialExample?:number;initialBroken?:boolean;compare?:boolean}){
 const [mode,setMode]=useState(initialMode),[strategy,setStrategy]=useState(initialStrategy),[example,setExample]=useState(initialExample),[broken,setBroken]=useState(initialBroken),[rows,setRows]=useState(3),[columns,setColumns]=useState(4);
 const grid=grids[example]??grids[0],[first,second]=strings[example]??strings[0];
 const frames=matrixFrames({mode,strategy,rows,columns,grid,first,second,broken});
 const colLabels=mode==="lcs"?Array.from({length:Array.from(second).length+1},(_,i)=>second.slice(0,i)||"∅"):undefined;
 const rowLabels=strategy==="rows"?["Previous","Current"]:strategy==="array"?["dp"]:mode==="lcs"?Array.from({length:Array.from(first).length+1},(_,i)=>first.slice(0,i)||"∅"):undefined;
 return <section aria-label="Two-dimensional dynamic programming">
 {compare&&<label>Problem <select value={mode} onChange={e=>{setMode(e.target.value as MatrixMode);setExample(0);setBroken(false);}}><option value="paths">Unique Paths</option><option value="min-path">Minimum Path Sum</option><option value="lcs">Longest Common Subsequence</option></select></label>}
 <label> Storage <select value={strategy} onChange={e=>{setStrategy(e.target.value as MatrixStrategy);setBroken(false);}}><option value="full">Full table</option><option value="rows">Rolling rows</option><option value="array">One array</option></select></label>
 {mode==="paths"?<><label> Rows <select value={rows} onChange={e=>setRows(Number(e.target.value))}>{[1,2,3,4,5].map(v=><option key={v}>{v}</option>)}</select></label><label> Columns <select value={columns} onChange={e=>setColumns(Number(e.target.value))}>{[1,2,3,4,5].map(v=><option key={v}>{v}</option>)}</select></label></>:<label> Example <select value={example} onChange={e=>setExample(Number(e.target.value))}>{(mode==="lcs"?strings.map(([a,b])=>(a||"∅")+" / "+(b||"∅")):grids.map(g=>JSON.stringify(g))).map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>}
 {mode==="lcs"&&strategy==="array"&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Incorrect: use new left instead of old diagonal</label>}
 {mode==="lcs"&&<p>First string: {first||"∅"} · Second string: {second||"∅"}</p>}
 <TracePlayer key={[mode,strategy,example,broken,rows,columns].join(":")} frames={frames} render={frame=><>
 <p role="status">{frame.note}</p><p>Logical state: {frame.position?.join(", ")??"—"} · Writes: {frame.writes} · Live table slots: {frame.table.reduce((sum,row)=>sum+row.length,0)}</p>
 {mode==="min-path"&&<><p>Input costs (unchanged)</p><StateTable rows={grid} active={frame.position} dependencies={frame.path}/></>}
 <StateTable rows={frame.table} active={frame.active} dependencies={frame.dependencies} rowLabels={rowLabels} columnLabels={colLabels}/>
 {strategy==="array"&&<><p>Row ownership: {frame.tags.map(v=>v<0?"—":v).join(", ")}</p>{mode==="lcs"&&<p>Previous diagonal: {frame.diagonal??"—"} · Saved upper: {frame.saved??"—"}</p>}</>}
 {frame.path.length>0&&<p>{mode==="lcs"?"Reconstruction walk":"Recovered route"}: {frame.path.map(([r,c])=>"("+r+","+c+")").join(" → ")}</p>}
 {mode==="lcs"&&frame.sequence&&<p>Common subsequence: {frame.sequence}</p>}
 {frame.result!==undefined&&<p>Result: {frame.result}</p>}
 {strategy!=="full"&&<p>Value-only storage: previous full rows are discarded; reconstruction is not retained.</p>}
 </>}/>
 </section>;
}
