import { useState } from "react";
import exercises from "./exercises.json";
import graphExercises from "./graph-exercises.json";
import linkedListExercises from "./linked-list-exercises.json";
import heapExercises from "./heap-exercises.json";
import treeExercises from "./tree-exercises.json";
import bstExercises from "./bst-exercises.json";
import representationExercises from "./representation-exercises.json";
import greedyExercises from "./greedy-exercises.json";
import memoExercises from "./memo-exercises.json";
import dpExercises from "./dp-exercises.json";
type Option = { id: string; label: string };
type Field = { id: string; label: string; answer: string; aliases?: string[] };
type Exercise = { type: "set" | "sequence" | "inputs" | "classify" | "topological"; prompt: string; options?: Option[]; fields?: Field[]; expected?: string[]; explanation: string; diagram?: string; precedence?: string[][]; grid?: number[][] };
const rawRegistry = { ...exercises, ...graphExercises, ...linkedListExercises, ...heapExercises, ...treeExercises, ...bstExercises, ...representationExercises, ...greedyExercises, ...memoExercises, ...dpExercises };
const exerciseTypes: readonly string[] = ["set", "sequence", "inputs", "classify", "topological"];
const registry: Record<string, Exercise> = Object.fromEntries(Object.entries(rawRegistry).map(([id, activity]) => {
  if (!exerciseTypes.includes(activity.type)) throw new Error("Invalid exercise type: " + id);
  const type = activity.type as Exercise["type"];
  return [id, { ...activity, type }];
}));
const normalize = (value: string) => value.trim().toLowerCase().replace(/−/g, "-").replace(/\s+/g, "");
function Plain({ value }: { value: string }) {
  // Repository-authored exercise text uses a small set of inline HTML tags.
  return <span>{value.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ")}</span>;
}
function ExercisePanel({ activity }: { activity: Exercise }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const options = activity.options ?? [];
  const fields = activity.fields ?? [];
  const expected = activity.expected ?? [];
  const correctField = (f: Field) => [f.answer, ...(f.aliases ?? [])].some(a => normalize(a) === normalize(answers[f.id] ?? ""));
  const ordered = activity.type === "sequence" || activity.type === "topological";
  const invalidEdge = activity.type === "topological" && activity.precedence?.find(([a,b]) => selected.indexOf(a) >= selected.indexOf(b));
  const selectionCorrect = activity.type === "set" ? selected.length === expected.length && expected.every(id => selected.includes(id)) : activity.type === "sequence" ? selected.length === expected.length && expected.every((id,i) => selected[i] === id) : activity.type === "topological" ? selected.length === options.length && !invalidEdge : true;
  const correct = selectionCorrect && fields.every(correctField);
  function toggle(id: string) {
    setChecked(false);
    setSelected(previous => previous.includes(id) ? ordered ? previous.slice(0, previous.indexOf(id)) : previous.filter(x => x !== id) : [...previous,id]);
  }
  function update(id: string, value: string) { setChecked(false); setAnswers(previous => ({...previous,[id]:value})); }
  return <section aria-label="Interactive exercise" style={{border:"1px solid var(--mf-line, #888)",borderRadius:8,padding:16,marginBlock:16}}>
    <p><Plain value={activity.prompt}/></p>
    {activity.diagram && <div className="course-exercise-diagram" dangerouslySetInnerHTML={{__html:activity.diagram}}/>}
    {(!activity.grid && (activity.type === "set" || ordered)) && <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{options.map(option=><button type="button" key={option.id} aria-pressed={selected.includes(option.id)} onClick={()=>toggle(option.id)}>{ordered && selected.includes(option.id) ? (selected.indexOf(option.id)+1)+". " : ""}<Plain value={option.label}/></button>)}</div>}
    {activity.grid && <table aria-label="Orange grid"><tbody>{activity.grid.map((row,r)=><tr key={r}>{row.map((value,c)=>{const id="("+r+","+c+")";return <td key={c}>{value===0?"Empty":<button type="button" aria-label={id+" "+(value===2?"rotten":"fresh")} aria-pressed={selected.includes(id)} onClick={()=>toggle(id)}>{id} · {value===2?"Rotten":"Fresh"}</button>}</td>;})}</tr>)}</tbody></table>}
    {fields.map(field=><div key={field.id} style={{marginBlock:8}}><label><Plain value={field.label}/>{" "}{activity.type==="classify"?<select value={answers[field.id]??""} onChange={e=>update(field.id,e.target.value)}><option value="">Choose…</option>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>:<input value={answers[field.id]??""} onChange={e=>update(field.id,e.target.value)}/>}</label>{checked&&<span> {correctField(field)?"Correct":"Try again"}</span>}</div>)}
    <div style={{display:"flex",gap:8,marginBlock:12}}><button type="button" onClick={()=>setChecked(true)}>Check</button><button type="button" onClick={()=>{setSelected([]);setAnswers({});setChecked(false);}}>Reset</button></div>
    {checked&&<div role="status"><strong>{correct?"Correct!":"Not quite. Try again."}</strong>{!correct&&invalidEdge&&selected.length===options.length&&<p>Move {invalidEdge[0]} before {invalidEdge[1]}.</p>}{correct&&<p><Plain value={activity.explanation}/></p>}</div>}
    <details><summary>Show explanation</summary><p><Plain value={activity.explanation}/></p></details>
  </section>;
}
export function CourseExercise({ exercise }: { exercise: string }) {
  const activity=registry[exercise];
  if(!activity)throw new Error("Unknown course exercise: "+exercise);
  return <ExercisePanel key={exercise} activity={activity}/>;
}
