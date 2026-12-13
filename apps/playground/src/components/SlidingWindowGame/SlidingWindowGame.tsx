import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import "./SlidingWindowGame.css";

type Kind = "treasure" | "market" | "road" | "gems" | "detective" | "race";
const datasets: Record<Kind, number[]> = {
  treasure: [2,5,1,8,3,6,4,2,7], market: [3,2,5,1,2,1,4,3,2],
  road: [1,1,0,0,1,1,1,0,1,1,0,1], gems: [0,1,2,0,3,4,1,5,2,3],
  detective: [2,5,1,8,3,6,4], race: [2,5,1,8,3,6,4,2,7,5],
};
const sum = (a: number[]) => a.reduce((x,y)=>x+y,0);
export function SlidingWindowGame({kind}: {kind: Kind}) {
  const reducedMotion = useReducedMotion();
  const values = datasets[kind];
  const fixed = kind === "treasure" || kind === "detective" || kind === "race";
  const [size,setSize] = useState(3);
  const [l,L] = useState(0), [r,R] = useState(fixed?2:0);
  const [mode,M] = useState("play"), [assisted,H] = useState(0);
  const [out,O] = useState(-1), [inc,I] = useState(-1), [pick,P] = useState("");
  const [answer,A] = useState(""), [feedback,F] = useState("");
  const [xp,X] = useState(0), [done,D] = useState(false), [moves,T] = useState(0);
  const [best,B] = useState(fixed?sum(values.slice(0,3)):1);
  const [last,Q] = useState("");
  const [previous, setPrevious] = useState<{l:number;r:number}|null>(null);
  const window = values.slice(l,r+1);
  const metric = (a: number[]) => kind==="road"?a.filter(v=>v===0).length:kind==="gems"?a.length-new Set(a).size:sum(a);
  const current = metric(window);
  const valid = (a: number[]) => kind==="road"?metric(a)<=2:kind==="gems"?metric(a)===0:kind==="market"?metric(a)<=10:true;
  const expected = fixed?(r===values.length-1?"finish":"slide"):!valid(window)?"shrink":r===values.length-1?"finish":"expand";
  const reveal = mode!=="play";
  const action = reveal?expected:fixed?"slide":pick;
  const outgoing = reveal?(expected==="slide"||expected==="shrink"?l:-1):fixed?out:pick==="shrink"?l:-1;
  const incoming = reveal?(expected==="slide"||expected==="expand"?r+1:-1):fixed?inc:pick==="expand"?r+1:-1;
  const nl=l+(expected==="slide"||expected==="shrink"?1:0), nr=r+(expected==="slide"||expected==="expand"?1:0);
  const next=values.slice(nl,nr+1);
  const retained = values.slice(Math.max(l,nl),Math.min(r,nr)+1);
  const bug = moves % 3;
  const wrongOut = bug===0 ? values[l+1] : values[l];
  const wrongIn = bug===1 ? values[r] : values[r+1];
  const reported = current-wrongOut+wrongIn+(bug===2?2:0);
  const target=kind==="detective"?metric(next):kind==="race"?size+(moves+1)*2:metric(next);
  const label=(i:number)=>kind==="gems"?["💎","🔴","🟢","🟣","🟡","🔵"][values[i]]:kind==="road"?(values[i]?"🟩 1":"🟥 0"):kind==="market"?["🍎","🍌","🍇","🥕","🍐","🍋","🍓","🍊","🥝"][i]+" $"+values[i]:"🪙 "+values[i];
  const resetRound=()=>{O(-1);I(-1);P("");A("");M("play");H(0);F("");};
  const submit=()=>{
    if(expected==="finish" && fixed){D(true);return;}
    if(action!==expected || (!reveal&&fixed&&(out!==l||inc!==r+1)) || (expected!=="finish"&&mode!=="full"&&(answer.trim()===""||Number(answer)!==target))){F("Check the operation and your prediction.");return;}
    X(x=>x+(assisted===2?25:assisted===1?50:100));
    if(expected==="finish"){D(true);return;}
    Q("Correct: "+current+" − "+(current-metric(retained))+" + "+(metric(next)-metric(retained))+" = "+metric(next));
    setPrevious({l,r});L(nl);R(nr);T(v=>v+1);
    if(valid(next))B(v=>Math.max(v,fixed?sum(next):next.length));
    resetRound();
  };
  const reset=(nextSize=size)=>{setPrevious(null);L(0);R(fixed?nextSize-1:0);X(0);D(false);T(0);B(fixed?sum(values.slice(0,nextSize)):1);Q("");resetRound();};
  return <section className="sw-game" aria-label="Sliding window game">
    <div className="sw-controls">{["play","hint","full"].map(m=><button key={m} aria-pressed={mode===m} disabled={done} onClick={()=>{M(m);if(m!=="play")H(v=>Math.max(v,m==="full"?2:1));F("");}}>{m==="play"?"Play":m==="hint"?"Visual hint":"Walkthrough"}</button>)}</div>
    {kind==="race"&&<label>Window size <select value={size} onChange={e=>{const n=Number(e.target.value);setSize(n);reset(n);}}>{[2,3,4,5,6,7].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
    <div className="sw-stats"><span>Current {kind==="road"?"kits":kind==="gems"?"duplicates":"total"}: <b>{current}</b></span><span>Best {fixed?"sum":"length"}: <b>{best}</b></span><span>XP: <b>{xp}</b></span></div>
    {kind==="market"||kind==="road"?<div className="sw-meter" aria-label={current+" used"}>{Array.from({length:kind==="market"?10:2},(_,i)=><span key={i} className={i<current?(valid(window)?"used":"over"):""}/>)}<span className="sw-meter-label">{current} / {kind==="market"?10:2}{!valid(window)?" · Over limit":""}</span></div>:null}
    <div className="sw-board" style={{gridTemplateColumns:"repeat("+values.length+", minmax(0, 1fr))"}}>
      {previous && reveal && <div className="sw-previous" style={{gridColumn:(previous.l+1)+" / "+(previous.r+2)}}/>}
      <motion.div layout={!reducedMotion} className="sw-window" transition={reducedMotion?{duration:0}:{ type: "spring", stiffness: 350, damping: 32 }} style={{gridColumn:(l+1)+" / "+(r+2)}}/>
      {values.map((_,i)=><button key={i} style={{gridColumn:i+1}} className={i===outgoing?"out":i===incoming?"in":""} aria-label={"Index "+i+": "+label(i)} disabled={!fixed||reveal||done} onClick={()=>{if(out<0||inc>=0){O(i);I(-1);}else I(i);F("");}}>{label(i)}<small>{i}</small></button>)}
    </div>
    <svg className="sw-arrows" viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true">
      {outgoing>=0&&outgoing<values.length&&!done&&<path d={`M${(outgoing+.5)*360/values.length} 0 Q${(outgoing+.5)*360/values.length} 35 60 62 m-5 -8 l5 8 5 -8`} stroke="#dc6262" strokeWidth="2" fill="none"/>}
      {incoming>=0&&incoming<values.length&&!done&&<path d={`M${(incoming+.5)*360/values.length} 0 Q${(incoming+.5)*360/values.length} 35 300 62 m-5 -8 l5 8 5 -8`} stroke="#16a36a" strokeWidth="2" fill="none"/>}
    </svg>
    <div className="sw-stats"><span className="out">Leaves: {outgoing>=0&&outgoing<values.length?label(outgoing):"?"}</span><span>Retained: {reveal?retained.length+" items · "+metric(retained):"?"}</span><span className="in">Enters: {incoming>=0&&incoming<values.length?label(incoming):"?"}</span></div>
    {mode==="full" && !done && expected!=="finish" && <div className="sw-equation" aria-label="Worked calculation"><span>Old <b>{current}</b></span><span className="out">− <b>{current-metric(retained)}</b></span><span className="in">+ <b>{metric(next)-metric(retained)}</b></span><span>New <b>{metric(next)}</b></span></div>}
    {kind==="gems"&&<div className="sw-stats">{[...new Set(values)].map(v=><span key={v}>{label(values.indexOf(v))}: {window.filter(x=>x===v).length}</span>)}</div>}
    {done?<p role="status">Complete! Best result: {best}. Earned {xp} XP.</p>:<>
      {fixed? <p>{expected==="finish"?"All windows explored.":kind==="detective"?"Find the mistake in the calculation below. Select the correct outgoing and incoming items and repair the total.": "Select the outgoing item, then the incoming item."}</p>:<div className="sw-controls">{["shrink","expand","finish"].map(a=><button key={a} disabled={reveal} aria-pressed={pick===a} onClick={()=>{P(a);F("");}}>{a==="shrink"?"Shrink left":a==="expand"?"Expand right":"Finish"}</button>)}</div>}
      {kind==="detective" && expected!=="finish" && <div className="sw-equation" aria-label="Incorrect calculation to investigate"><span>Old total <b>{current}</b></span><span>Removed <b>−{wrongOut}</b></span><span>Added <b>+{wrongIn}</b></span><span>Reported <b>{reported}</b></span></div>}
      {kind==="detective" && reveal && expected!=="finish" && <p>{bug===0?"The removed value must come from the left boundary.":bug===1?"The added value must come from just outside the right boundary.":"The boundary values are correct, but the arithmetic is wrong."}</p>}
      {reveal&&<p>{expected==="finish"?"All endpoints explored.":expected==="shrink"?"Restore the constraint by removing the leftmost item.":expected==="expand"?"Explore the next right endpoint.":"Keep the overlap and replace the two boundary items."}</p>}
      {expected!=="finish"&&<label>{kind==="race"?"Predict cumulative sliding-window operations":kind==="road"?"Predict kits needed":kind==="gems"?"Predict duplicate count":"Predict next total"} {mode==="full"?<strong>{target}</strong>:<input type="number" value={answer} onChange={e=>A(e.target.value)}/>}</label>}
      {kind==="race"&&<div className="sw-race"><p>Processed {moves+1} of {values.length-size+1} windows</p>{[["Brute force",(moves+1)*size],["Sliding window",size+moves*2]].map(([name,count])=><div key={name}><strong>{name}: {count} operations</strong><div className="sw-race-track"><motion.div initial={false} animate={{width:(Number(count)/((values.length-size+1)*size)*100)+"%"}} transition={{duration:reducedMotion?0:.3}}/></div></div>)}<p>Operations saved: {(moves+1)*size-(size+moves*2)}</p><small>Count each addition or subtraction as one operation. The first window costs {size} additions for both approaches.</small></div>}
      <div className="sw-controls"><button onClick={submit}>{mode==="full"?"Apply walkthrough":"Submit move"}</button></div>
      <p role="status">{feedback||last}</p>
    </>}
    <button onClick={()=>reset()}>Restart</button>
  </section>;
}
