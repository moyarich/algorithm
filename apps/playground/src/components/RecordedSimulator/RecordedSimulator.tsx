import { useState, useEffect } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Node = { id: string; label: string; parent: string | null; depth: number; status?: string };
type Step = { key: string; message: string; nodeRefs?: number[]; activeNode?: string | null; [key: string]: unknown };
type Fixture = { id: string; label: string; note?: string; input: unknown; code: Record<string, {key:string;text:string}[]>; steps: Step[]; nodes: Node[] };
type Simulation = { title:string; complexity?:string; fixtures:Fixture[] };
const loaders = import.meta.glob<Simulation>("./data/*.json", { import: "default" });
function StateValue({value}:{value:unknown}) { return <pre style={{overflowX:"auto",whiteSpace:"pre-wrap"}}>{JSON.stringify(value,null,2)}</pre>; }
function CallTree({nodes,active}:{nodes:Node[];active?:string|null}) {
  const levels = new Map<number,Node[]>();
  for(const node of nodes) { const level=levels.get(node.depth)??[];level.push(node);levels.set(node.depth,level); }
  const width=Math.max(360,...Array.from(levels.values(),level=>level.length*110));
  const height=Math.max(80,levels.size*70+10);
  const positions=new Map<string,[number,number]>();
  for(const [depth,level] of levels)level.forEach((node,i)=>positions.set(node.id,[(i+0.5)*width/level.length,35+depth*70]));
  return <div style={{overflowX:"auto"}}><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Execution tree">
    {nodes.map(node=>{const p=positions.get(node.id),q=node.parent&&positions.get(node.parent);return p&&q?<line key={node.id} x1={q[0]} y1={q[1]} x2={p[0]} y2={p[1]} stroke="currentColor"/>:null;})}
    {nodes.map(node=>{const p=positions.get(node.id);return p?<g key={node.id}><rect x={p[0]-50} y={p[1]-18} width={100} height={36} rx={5} fill={node.id===active?"var(--mf-accent,#667eea)":"var(--mf-bg,white)"} stroke="currentColor"/><text x={p[0]} y={p[1]} dominantBaseline="central" textAnchor="middle" fontSize={10} fill="currentColor">{node.label}</text></g>:null;})}
  </svg></div>;
}
function SimulationPanel({simulation}:{simulation:Simulation}) {
  const [fixtureIndex,setFixtureIndex]=useState(0);
  const [language,setLanguage]=useState("python");
  const fixture=simulation.fixtures[fixtureIndex];
  return <section aria-label={simulation.title}>
    <h3>{simulation.title}</h3><p>{simulation.complexity}</p>
    <label>Example <select value={fixtureIndex} onChange={e=>setFixtureIndex(Number(e.target.value))}>{simulation.fixtures.map((f,i)=><option key={f.id} value={i}>{f.label}</option>)}</select></label>{" "}
    <label>Language <select value={language} onChange={e=>setLanguage(e.target.value)}>{Object.keys(fixture.code).map(lang=><option key={lang}>{lang}</option>)}</select></label>
    {fixture.note&&<p>{fixture.note}</p>}
    <TracePlayer key={fixture.id} frames={fixture.steps} render={step=><>
      <p role="status">{step.message}</p>
      <pre style={{overflowX:"auto"}}>{(fixture.code[language]??fixture.code.python??[]).map((line,i)=><div key={i} style={{background:line.key===step.key?"var(--mf-soft,#ddd)":undefined}}><code>{line.text||" "}</code></div>)}</pre>
      {step.nodeRefs?.length?<CallTree nodes={step.nodeRefs.map(i=>fixture.nodes[i])} active={step.activeNode}/>:null}
      {["stack","state","path","results","memo","stats","result"].filter(key=>step[key]!==undefined).map(key=><div key={key}><strong>{key}</strong><StateValue value={step[key]}/></div>)}
    </>}/>
  </section>;
}
export function RecordedSimulator({example}:{example:string}) {
  const [simulation,setSimulation]=useState<Simulation|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{let active=true;setSimulation(null);setError(false);const load=loaders[`./data/${example}.json`];if(!load){setError(true);return;}load().then(value=>{if(active)setSimulation(value);},()=>{if(active)setError(true);});return()=>{active=false;};},[example]);
  return error?<p role="alert">Unable to load simulation.</p>:simulation?<SimulationPanel key={example} simulation={simulation}/>:<p>Loading simulation…</p>;
}
