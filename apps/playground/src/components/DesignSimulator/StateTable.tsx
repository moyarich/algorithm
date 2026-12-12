import "../TracePlayer/simulator.css";
import { motion, useReducedMotion } from "motion/react";
import type { CellValue } from "./TabulationDecisions.js";
export const displayValue=(value:CellValue)=>value===null?"—":Number.isFinite(value)?String(value):"∞";
export function StateTable({rows,active,dependencies=[],rowLabels,columnLabels}:{rows:readonly (readonly CellValue[])[];active?:readonly [number,number]|null;dependencies?:readonly (readonly [number,number])[];rowLabels?:readonly string[];columnLabels?:readonly string[]}){
 const reduced = useReducedMotion();
 return <div className="simulator-table-scroll"><table aria-label="Dynamic programming state table"><thead><tr><th scope="col">State</th>{(rows[0]??[]).map((_,c)=><th key={c} scope="col">{columnLabels?.[c]??c}</th>)}</tr></thead><tbody>{rows.map((row,r)=><tr key={r}><th scope="row">{rowLabels?.[r]??r}</th>{row.map((v,c)=>{const current=active?.[0]===r&&active[1]===c,dependency=dependencies.some(([i,j])=>i===r&&j===c);return <td key={c} aria-label={(rowLabels?.[r]??r)+", "+(columnLabels?.[c]??c)+": "+displayValue(v)+(current?", current":dependency?", dependency":"")} className="simulator-state-cell" data-current={current} data-dependency={dependency}><motion.span style={{display:"inline-block"}} initial={false} animate={{scale:current&&!reduced?1.12:1}} transition={{duration:reduced?0:0.18}}>{displayValue(v)}</motion.span></td>;})}</tr>)}</tbody></table></div>;
}
