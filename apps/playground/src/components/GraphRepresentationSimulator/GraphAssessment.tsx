import { useState } from "react";
import { adjacencyList, vertexName, type Graph } from "./GraphModel.js";
import { GraphDiagram } from "./GraphDiagram.js";
import { graphWalkFrames } from "./GraphWalk.js";

const training:Graph={size:6,directed:false,edges:[[0,1],[0,2],[1,3],[1,4],[2,4],[3,5],[4,5]]};
const listGraph:Graph={size:5,directed:false,edges:[[0,1],[1,2],[2,0],[1,3],[3,4]]};
const componentGraph:Graph={size:10,directed:false,edges:[[0,1],[1,2],[2,0],[3,4],[4,5],[6,7],[7,8],[8,6]]};
const directedGraph:Graph={size:6,directed:true,edges:[[0,1],[0,2],[1,3],[2,3],[3,4],[5,2]]};
const vertices=(graph:Graph)=>Array.from({length:graph.size},(_,i)=>i);
function NeighborTable({graph}:{graph:Graph}){
 return <table><thead><tr><th>Vertex</th><th>Neighbors in loop order</th></tr></thead><tbody>{adjacencyList(graph).map((row,i)=><tr key={i}><td>{vertexName(i)}</td><td>{row.map(n=>vertexName(n.vertex)).join(", ")||"—"}</td></tr>)}</tbody></table>;
}
function WalkTrainer({breadth}:{breadth:boolean}){
 const [start,setStart]=useState(0),[selected,setSelected]=useState<number[]>([]),[feedback,setFeedback]=useState(""),[hint,setHint]=useState(false),[revealed,setRevealed]=useState(false);
 const frames=graphWalkFrames(training,breadth?"bfs":"recursive",start),expected=frames.at(-1)!.order;
 const next=frames.find(f=>f.order.length===selected.length+1);
 function reset(){setSelected([]);setFeedback("");setHint(false);setRevealed(false);}
 function choose(v:number){
   setRevealed(false);
   if(selected.includes(v)){setSelected(selected.slice(0,selected.indexOf(v)));setFeedback("Rewound selection.");return;}
   if(v!==expected[selected.length]){setFeedback("Incorrect next vertex. "+(breadth?"Process the oldest queued vertex first.":"Follow the first unvisited neighbor before returning."));return;}
   setSelected([...selected,v]);setFeedback("Correct.");
 }
 return <section aria-label="Graph traversal exercise"><label>Start <select value={start} onChange={e=>{setStart(Number(e.target.value));reset();}}>{vertices(training).map(v=><option key={v} value={v}>{vertexName(v)}</option>)}</select></label>
 <GraphDiagram graph={training} active={selected} labels={Object.fromEntries(selected.map((v,i)=>[v,String(i+1)]))} onSelect={choose}/>
 <NeighborTable graph={training}/><p>Order: {selected.map(vertexName).join(" → ")||"Empty"}</p>
 <p role="status">{selected.length===expected.length?(revealed?"Answer revealed.":"Correct traversal."):feedback||"Select the next vertex."}</p>
 {hint&&next&&<p>{breadth?"Queue after next dequeue":"Stack at next visit"}: {next.frontier.map(vertexName).join(" → ")||"Empty"}; next vertex: {vertexName(expected[selected.length])}</p>}
 <button type="button" onClick={()=>setHint(!hint)}>{breadth?"Show queue":"Show call stack"}</button>{" "}<button type="button" onClick={()=>{setSelected(expected);setRevealed(true);}}>Reveal order</button>{" "}<button type="button" onClick={reset}>Reset</button>
 </section>;
}
function AdjacencyTrainer(){
 const [directed,setDirected]=useState(false),[row,setRow]=useState(0),[answers,setAnswers]=useState<number[][]>(()=>Array.from({length:5},()=>[])),[feedback,setFeedback]=useState("");
 const graph={...listGraph,directed},expected=adjacencyList(graph),complete=expected.every((neighbors,i)=>neighbors.length===answers[i].length);
 const entries=answers.reduce((n,r)=>n+r.length,0);
 function reset(){setAnswers(Array.from({length:5},()=>[]));setRow(0);setFeedback("");}
 return <section aria-label="Adjacency-list construction exercise"><label><input type="checkbox" checked={directed} onChange={e=>{setDirected(e.target.checked);reset();}}/> Directed</label>
 <GraphDiagram graph={graph} active={answers[row]} onSelect={v=>{if(!expected[row].some(n=>n.vertex===v)){setFeedback(vertexName(v)+" is not an outgoing neighbor of "+vertexName(row)+".");return;}setAnswers(prev=>prev.map((items,i)=>i!==row?items:items.includes(v)?items.filter(n=>n!==v):[...items,v]));setFeedback("Selection updated.");}}/>
 <table><thead><tr><th>Choose row</th><th>Selected neighbors</th><th>Complete?</th></tr></thead><tbody>{answers.map((items,i)=><tr key={i}><td><button type="button" aria-pressed={row===i} onClick={()=>setRow(i)}>{vertexName(i)}</button></td><td>{items.map(vertexName).join(", ")||"—"}</td><td>{items.length===expected[i].length?"Yes":"No"}</td></tr>)}</tbody></table>
 <p role="status">{complete?"Correct: "+graph.edges.length+" edges, "+entries+" entries.":feedback||"Choose a row, then its neighbors."}</p><button type="button" onClick={reset}>Reset</button>
 </section>;
}
function ComponentTrainer(){
 const [label,setLabel]=useState(1),[answers,setAnswers]=useState<Record<number,number>>({}),[checked,setChecked]=useState(false);
 const expected=graphWalkFrames(componentGraph,"components-bfs").at(-1)!.labels;
 const complete=vertices(componentGraph).every(v=>answers[v]!==undefined);
 const correct=complete&&vertices(componentGraph).every(a=>vertices(componentGraph).every(b=>(answers[a]===answers[b])===(expected[a]===expected[b])));
 return <section aria-label="Connected component partition exercise"><label>Group <select value={label} onChange={e=>setLabel(Number(e.target.value))}>{vertices(componentGraph).map(v=><option key={v} value={v+1}>{v+1}</option>)}</select></label>
 <GraphDiagram graph={componentGraph} active={vertices(componentGraph).filter(v=>answers[v]!==undefined)} labels={Object.fromEntries(Object.entries(answers).map(([v,g])=>[v,"Group "+g]))} onSelect={v=>{setAnswers(old=>({...old,[v]:label}));setChecked(false);}}/>
 <p>Assigned: {Object.keys(answers).length}/{componentGraph.size}</p>
 <button type="button" disabled={!complete} onClick={()=>setChecked(true)}>Check</button>{" "}<button type="button" onClick={()=>{setAnswers({});setChecked(false);}}>Reset</button>
 {checked&&<p role="status">{correct?"Correct partition: four components. Two contain cycles, and three additional edges can connect all components.":"Try again: vertices share a group exactly when they are connected."}</p>}
 </section>;
}
function DirectedTrainer(){
 const [vertex,setVertex]=useState(0);
 const row=adjacencyList(directedGraph)[vertex],incoming=directedGraph.edges.filter(e=>e[1]===vertex).map(e=>e[0]);
 const reachable=graphWalkFrames(directedGraph,"bfs",vertex).at(-1)!.order;
 return <section aria-label="Directed graph inspection"><p>Choose a vertex to inspect incoming and outgoing edges.</p><GraphDiagram graph={directedGraph} active={[vertex]} onSelect={setVertex}/>
 <p>{vertexName(vertex)}: in-degree {incoming.length}; out-degree {row.length}</p><p>Incoming: {incoming.map(vertexName).join(", ")||"None"} · Outgoing: {row.map(n=>vertexName(n.vertex)).join(", ")||"None"}</p>
 <p>Reachable: {reachable.map(vertexName).join(", ")}</p><NeighborTable graph={directedGraph}/></section>;
}
export function GraphAssessment({mode}:{mode:"dfs"|"bfs"|"adjacency"|"components"|"directed"}){
 if(mode==="dfs"||mode==="bfs")return <WalkTrainer breadth={mode==="bfs"}/>;
 if(mode==="adjacency")return <AdjacencyTrainer/>;
 if(mode==="components")return <ComponentTrainer/>;
 return <DirectedTrainer/>;
}
