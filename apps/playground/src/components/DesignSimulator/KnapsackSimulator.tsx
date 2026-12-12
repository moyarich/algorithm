import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { knapsackFrames,type KnapsackMode,type Item } from "./KnapsackDecisions.js";
const items:Item[]=[{name:"A",weight:10,value:60},{name:"B",weight:20,value:100},{name:"C",weight:30,value:120}];
export function KnapsackSimulator(){
 const [mode,setMode]=useState<KnapsackMode>("fractional"),[capacity,setCapacity]=useState(50);
 return <section aria-label="Knapsack comparison">
 <label>Capacity <input type="number" min={0} max={60} value={capacity} onChange={e=>setCapacity(Math.max(0,Math.min(60,Math.trunc(Number(e.target.value)||0))))}/></label>{" "}
 <label>Strategy <select value={mode} onChange={e=>setMode(e.target.value as KnapsackMode)}><option value="fractional">Fractional: ratio greedy</option><option value="whole-greedy">Whole items: ratio greedy</option><option value="whole-dp">Whole items: optimal DP</option></select></label>
 <TracePlayer key={mode+capacity} frames={knapsackFrames(items,capacity,mode)} render={frame=><>
 <p role="status">{frame.note}</p>
 <table><thead><tr><th>Item</th><th>Value</th><th>Weight</th><th>Ratio</th><th>Amount taken</th></tr></thead><tbody>{items.map((item,i)=><tr key={item.name} style={{fontWeight:frame.active===i?700:400}}><td>{item.name}</td><td>{item.value}</td><td>{item.weight}</td><td>{item.value/item.weight}</td><td>{Math.round(frame.fractions[i]*item.weight*100)/100} / {item.weight}</td></tr>)}</tbody></table>
 <div role="img" aria-label={"Bag contains "+frame.weight+" of "+capacity+" weight units"} style={{display:"flex",height:28,border:"1px solid currentColor",maxWidth:480}}>{items.map((item,i)=><div key={item.name} title={item.name} style={{width:(capacity?100*item.weight*frame.fractions[i]/capacity:0)+"%",background:["#91a9d0","#6dbe8d","#dfb46d"][i],overflow:"hidden",color:"#17212b"}}>{frame.fractions[i]>0?item.name:""}</div>)}</div>
 <p>Weight: {frame.weight}/{capacity} · Value: {Math.round(frame.value*100)/100}</p>
 {mode==="whole-dp"&&frame.table.length>0&&<div style={{overflowX:"auto"}}><table><thead><tr><th>Items / capacity</th>{Array.from({length:capacity+1},(_,c)=><th key={c}>{c}</th>)}</tr></thead><tbody>{frame.table.map((row,i)=><tr key={i}><th>{i}</th>{row.map((v,c)=><td key={c}>{v}</td>)}</tr>)}</tbody></table></div>}
 {frame.result!==undefined&&<p>Result: {Math.round(frame.result*100)/100}</p>}
 </>}/>
 </section>;
}
