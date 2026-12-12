import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { tabulationFrames,type TableMode,type TableStrategy } from "./TabulationDecisions.js";
import { StateTable } from "./StateTable.js";
import { coinExamples as coins, rewardExamples as houses, stairExample } from "./DpExamples.js";
export function TabulationSimulator({mode:initialMode="stairs",initialStrategy="full",initialExample=0,compare=false}:{mode?:TableMode;initialStrategy?:TableStrategy;initialExample?:number;compare?:boolean}){
 const [mode,setMode]=useState(initialMode),[strategy,setStrategy]=useState(initialStrategy),[example,setExample]=useState(initialExample),[n,setN]=useState(stairExample),[broken,setBroken]=useState(false);
 const coin=coins[example]??coins[0],input=mode==="coins"?coin.values:mode==="robber"?houses[example]??houses[0]:[],size=mode==="coins"?coin.n:n;
 return <section aria-label="One-dimensional dynamic programming">
 {compare&&<label>Problem <select value={mode} onChange={e=>{setMode(e.target.value as TableMode);setStrategy("full");setExample(0);setBroken(false);}}><option value="stairs">Climbing Stairs</option><option value="robber">House Robber</option><option value="coins">Coin Change</option></select></label>}
 {mode==="stairs"?<label> Steps <select value={n} onChange={e=>setN(Number(e.target.value))}>{Array.from({length:11},(_,i)=><option key={i}>{i}</option>)}</select></label>:<label> Example <select value={example} onChange={e=>setExample(Number(e.target.value))}>{(mode==="coins"?coins.map(c=>c.label):houses.map(h=>h.join(", ")||"Empty")).map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>}
 {mode!=="coins"&&<label> Evaluation <select value={strategy} onChange={e=>{setStrategy(e.target.value as TableStrategy);setBroken(false);}}><option value="full">Full prefix table</option><option value="rolling">Two saved values</option>{mode==="robber"&&<option value="suffix">Suffix table</option>}</select></label>}
 {strategy==="rolling"&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Incorrect overwrite order</label>}
 {mode!=="stairs"&&<p>Input: [{input.join(", ")}]{mode==="coins"?" · Amount: "+size:""}</p>}
 <TracePlayer key={[mode,strategy,example,n,broken].join(":")} frames={tabulationFrames(mode,input,size,strategy,broken)} render={frame=><>
 <p role="status">{frame.note}</p><p>Current state: {frame.active??"—"} · Transition checks: {frame.checks} · Writes: {frame.writes}</p>
 {frame.rolling?<StateTable rows={[[frame.rolling.prev2,frame.rolling.prev1,frame.rolling.curr]]} rowLabels={["Saved"]} columnLabels={["prev2","prev1","curr"]}/>:<StateTable rows={[frame.cells]} rowLabels={["dp"]} active={frame.active===null?null:[0,frame.active]} dependencies={frame.reads.map(i=>[0,i] as const)}/>}
 {frame.selected.length>0&&<p>{mode==="robber"?"Reconstructed house indices":"Reconstructed coins"}: {frame.selected.join(", ")}</p>}
 {frame.result!==undefined&&<p>Result: {frame.result}</p>}
 </>}/>
 </section>;
}
