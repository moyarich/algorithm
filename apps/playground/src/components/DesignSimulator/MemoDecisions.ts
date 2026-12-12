export type MemoMode="fibonacci"|"stairs"|"robber"|"cache-key"|"coins";
export type MemoOptions={mode:MemoMode;n:number;values:readonly number[];memo:boolean;incompleteKey?:boolean};
type Call={state:string;key:string;locals:string[]};
export type MemoFrame={note:string;stack:Call[];cache:{key:string;value:number;state:string}[];calls:number;computes:number;hits:number;distinct:number;transitions:number;peak:number;returned?:number;result?:number};
const fmt=(v:number)=>Number.isFinite(v)?String(v):"∞";
export type MemoCallEvent = { kind: "enter" | "return"; state: string; stack: readonly string[]; calls: number; value?: number };
export function memoFrames({mode,n,values,memo,incompleteKey=false}:MemoOptions, onCall?: (event: MemoCallEvent) => void):MemoFrame[]{
 if(!Number.isInteger(n)||n<0||n>12||values.length>8)throw new Error("Expected a bounded teaching example");
 if(mode==="coins"&&values.some(v=>!Number.isInteger(v)||v<=0))throw new Error("Positive integer denominations required");
 const frames:MemoFrame[]=[],stack:Call[]=[],cache=new Map<string,{value:number;state:string}>(),states=new Set<string>();
 let calls=0,computes=0,hits=0,transitions=0,peak=0,returned:number|undefined,result:number|undefined;
 const record=(note:string)=>frames.push({note,stack:stack.map(f=>({...f,locals:[...f.locals]})),cache:[...cache].map(([key,v])=>({key,...v})),calls,computes,hits,distinct:states.size,transitions,peak,returned,result});
 function local(message:string){stack.at(-1)!.locals.push(message);record(message);}
 function visit(i:number,blocked=false):number{
  if(stack.length)transitions++;
  const state=mode==="cache-key"?i+","+blocked:String(i),key=mode==="cache-key"&&!incompleteKey?state:String(i);
  stack.push({state,key,locals:[]});calls++;states.add(state);peak=Math.max(peak,stack.length);returned=undefined;record("Enter "+state);
  onCall?.({kind:"enter",state,stack:stack.map(call=>call.state),calls});
  const existing=memo?cache.get(key):undefined;
  let value:number;
  if(existing!==undefined){
   hits++;value=existing.value;record(existing.state!==state?"Collision: key "+key+" belongs to "+existing.state:"Cache hit: "+key);
  }else{
   computes++;
   let base=true;
   if(mode==="fibonacci"&&i<=1)value=i;
   else if(mode==="stairs"&&i<=0)value=i===0?1:0;
   else if(mode==="coins"&&i<=0)value=i===0?0:Infinity;
   else if((mode==="robber"||mode==="cache-key")&&i>=values.length)value=0;
   else{
    base=false;
    record(memo?"Cache miss: evaluate recurrence":"Evaluate recurrence");
    if(mode==="fibonacci"||mode==="stairs"){
     const left=visit(i-1);local("left = "+fmt(left));
     const right=visit(i-2);local("right = "+fmt(right));value=left+right;
    }else if(mode==="robber"){
     const take=values[i]+visit(i+2);local("take = "+take);
     const skip=visit(i+1);local("skip = "+skip);value=Math.max(take,skip);
    }else if(mode==="cache-key"){
     const skip=visit(i+1,false);local("skip = "+skip);
     const take=blocked?-Infinity:values[i]+visit(i+1,true);
     local(blocked?"take not allowed":"take = "+take);value=Math.max(skip,take);
    }else{
     value=Infinity;
     for(const coin of values){
      local("Try coin "+coin);
      const sub=visit(i-coin),candidate=1+sub;
      value=Math.min(value,candidate);local("child = "+fmt(sub)+"; candidate = "+fmt(candidate)+"; best = "+fmt(value));
     }
    }
   }
   if(base)record("Base case: "+fmt(value));
   else if(memo){cache.set(key,{value,state});record("Store "+key+" = "+fmt(value));}
  }
  returned=value;record("Return "+fmt(value));stack.pop();
  onCall?.({kind:"return",state,stack:stack.map(call=>call.state),calls,value});return value;
 }
 record("Fresh cache and stack");
 const raw=visit(mode==="robber"||mode==="cache-key"?0:n);
 result=mode==="coins"&&!Number.isFinite(raw)?-1:raw;record("Finished");return frames;
}
