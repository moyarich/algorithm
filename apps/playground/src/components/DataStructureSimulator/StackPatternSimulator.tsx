import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Mode = "array-stack" | "linked-stack" | "parentheses" | "rpn" | "min-stack" | "temperatures";
type Frame = { note: string; stack: string[]; auxiliary: string[]; input: string[]; cursor: number; output: string; capacity?: number; writes: number };
const examples: Record<Mode, {label:string;input:string[]}[]> = {
  "array-stack":[{label:"Grow past four slots",input:["4","7","2","9","5","pop","pop","pop","pop","pop","pop"]}],
  "linked-stack":[{label:"Push and pop",input:["4","7","2","pop","pop","pop","pop"]}],
  parentheses:[{label:"Balanced",input:[..."([{}])"]},{label:"Wrong nesting",input:[..."([)]"]},{label:"Unclosed opener",input:[..."(()"]},{label:"Unexpected closer",input:[...")("]}],
  rpn:[{label:"Addition and multiplication",input:["2","1","+","3","*"]},{label:"Operand order",input:["3","4","-"]},{label:"Truncate division toward zero",input:["-7","3","/"]}],
  "min-stack":[{label:"Duplicate minimums",input:["5","3","7","3","pop","min","pop","min","pop","min"]}],
  temperatures:[{label:"Mixed temperatures",input:["73","74","75","71","69","72","76","73"]},{label:"Increasing",input:["60","65","70","75"]},{label:"Decreasing",input:["75","70","65","60"]},{label:"Equal temperatures",input:["70","70","71"]}],
};
export function stackPatternFrames(mode:Mode,input:string[],broken=false):Frame[]{
  const stack:string[]=[], auxiliary:string[]=[],frames:Frame[]=[];
  let cursor=-1,output="",writes=0,capacity=4;
  const record=(note:string)=>frames.push({note,stack:[...stack],auxiliary:[...auxiliary],input:[...input],cursor,output,writes,...(mode==="array-stack"?{capacity}:{})});
  record("Initialize empty stack");
  if(mode==="array-stack"||mode==="linked-stack"){
    const objects:{id:number;value:string;next:number|null}[]=[];
    let top:number|null=null;
    for(cursor=0;cursor<input.length;cursor++){
      const token=input[cursor];
      if(token==="pop"){
        if(!stack.length){record("Underflow: nothing to pop");continue;}
        output=stack.pop()!;
        if(mode==="linked-stack"){top=objects[top!].next;writes++;auxiliary.splice(0,auxiliary.length,...objects.map(o=>"#"+o.id+" "+o.value+" → "+(o.next??"null")));record("Set top to "+(top??"null"));}
        else{writes++;record("Remove last occupied slot");}
      }else{
        if(mode==="array-stack"&&stack.length===capacity){
          capacity*=2;auxiliary.length=0;record("Allocate new block with capacity "+capacity);
          for(const item of stack){auxiliary.push(item);writes++;record("Copy "+item+" into new block");}
          auxiliary.length=0;record("Replace old backing array");
        }
        if(mode==="linked-stack"){
          const id=objects.length;objects.push({id,value:token,next:null});
          auxiliary.push("#"+id+" "+token+" → null");record("Allocate node #"+id);
          objects[id].next=top;auxiliary[id]="#"+id+" "+token+" → "+(top??"null");writes++;record("new.next = top");
          top=id;stack.push(token);writes++;record("top = new node #"+id);
        }else{stack.push(token);writes++;record("Write at size, then increment size");}
      }
    }
  }else if(mode==="parentheses"){
    const pairs:Record<string,string>={")":"(","]":"[","}":"{"};
    for(cursor=0;cursor<input.length;cursor++){
      const ch=input[cursor];
      if(!Object.prototype.hasOwnProperty.call(pairs,ch)){stack.push(ch);record("Push unmatched opener "+ch);}
      else if(stack.at(-1)!==pairs[ch]){output="false";record("Mismatch or empty stack");return frames;}
      else{const opener=stack.pop();auxiliary.push(opener+" "+ch);record("Match and pop "+opener);}
    }
    output=String(stack.length===0);record(stack.length?"Unmatched openers remain":"Every opener matched");return frames;
  }else if(mode==="rpn"){
    for(cursor=0;cursor<input.length;cursor++){
      const token=input[cursor];
      if(!["+","-","*","/"].includes(token)){stack.push(token);record("Push operand "+token);continue;}
      const right=Number(stack.pop());record("Pop right operand: "+right);
      const left=Number(stack.pop());record("Pop left operand: "+left);
      const a=broken?right:left,b=broken?left:right;
      const value=token==="+"?a+b:token==="-"?a-b:token==="*"?a*b:Math.trunc(a/b);
      stack.push(String(value));record(a+" "+token+" "+b+" = "+value);
    }
    output=stack.at(-1)??"";record("Return top of stack");return frames;
  }else if(mode==="min-stack"){
    for(cursor=0;cursor<input.length;cursor++){
      const token=input[cursor];
      if(token==="pop"){
        const removed=stack.pop();
        if(removed!==undefined&&removed===auxiliary.at(-1))auxiliary.pop();
        record("Pop "+removed);
      }else if(token==="min"){output=auxiliary.at(-1)??"Empty";record("Minimum: "+output);}
      else{
        stack.push(token);
        const min=auxiliary.at(-1);
        if(min===undefined||(broken?Number(token)<Number(min):Number(token)<=Number(min)))auxiliary.push(token);
        record("Push "+token+"; update minimum history");
      }
    }
  }else{
    const answers=input.map(()=>0);
    for(cursor=0;cursor<input.length;cursor++){
      while(stack.length&&Number(input[Number(stack.at(-1))])<Number(input[cursor])){
        const previous=Number(stack.pop());
        answers[previous]=cursor-previous;
        output=answers.join(", ");auxiliary.push(previous+" → "+cursor);
        record("Resolve day "+previous+": wait "+answers[previous]);
      }
      stack.push(String(cursor));output=answers.join(", ");record("Push unresolved day "+cursor);
    }
    record("Unresolved days keep answer zero");return frames;
  }
  record("Finished");return frames;
}

export function StackPatternSimulator({mode}:{mode:Mode}){
  const [index,setIndex]=useState(0);
  const [broken,setBroken]=useState(false);
  const example=examples[mode][index];
  return <section aria-label="Stack pattern simulator">
    {examples[mode].length>1&&<label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{examples[mode].map((item,i)=><option key={item.label} value={i}>{item.label}</option>)}</select></label>}
    {(mode==="min-stack"||mode==="rpn")&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/>{mode==="min-stack"?"Broken strict < comparison":"Reverse operand order (broken)"}</label>}
    <TracePlayer key={mode+index+String(broken)} frames={stackPatternFrames(mode,example.input,broken)} render={frame=><>
      <p role="status">{frame.note}</p>
      <div aria-label="Input sequence" style={{display:"flex",flexWrap:"wrap",gap:6}}>{frame.input.map((token,i)=><code key={i} style={{padding:6,border:i===frame.cursor?"2px solid currentColor":"1px solid currentColor",fontWeight:i===frame.cursor?700:400}}>{token}</code>)}</div>
      <p>Stack (bottom → top): {frame.stack.join(" → ")||"Empty"}</p>
      {mode==="array-stack"&&<><p>Size: {frame.stack.length} · Capacity: {frame.capacity} · Writes: {frame.writes}</p><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{Array.from({length:frame.capacity??0},(_,i)=><code key={i} style={{padding:8,border:"1px solid currentColor"}}>{frame.stack[i]??"—"}</code>)}</div></>}
      {mode==="linked-stack"&&<p>Reference writes: {frame.writes}</p>}
      <p>{mode==="min-stack"?"Minimum stack":mode==="temperatures"?"Resolved index pairs":mode==="parentheses"?"Matched pairs":mode==="array-stack"?"New block during copy":mode==="linked-stack"?"Allocated nodes":"Auxiliary state"}: {frame.auxiliary.join(" · ")||"Empty"}</p>
      {mode==="temperatures"&&<div aria-label="Temperature chart" style={{display:"flex",alignItems:"end",gap:6,minHeight:110}}>{frame.input.map((v,i)=><div key={i} style={{textAlign:"center",flex:1}}><div style={{height:Number(v),background:frame.stack.includes(String(i))?"var(--mf-accent,#667eea)":"var(--mf-soft,#999)",border:i===frame.cursor?"2px solid currentColor":"1px solid currentColor"}}/><small>{v}</small></div>)}</div>}
      {frame.output!==""&&<p>Result: {frame.output}</p>}
    </>}/>
  </section>;
}
