import { BinaryHeap } from "../DataStructureSimulator/BinaryHeap.ts";

export type Interval=readonly [start:number,end:number];
export type IntervalMode="finish"|"start"|"duration"|"conflicts"|"replace"|"dp"|"exhaustive"|"merge"|"heap"|"sweep"|"count"|"arrows"|"overlap";
export type IntervalFrame={note:string;active:number|null;kept:number[];rejected:number[];points:number[];boundary:number|null;heap:number[];rooms:Record<number,number>;groups:Interval[];table:number[];time:number|null;running:number;peak:number;result?:string};
export function overlaps(a:Interval,b:Interval,closed=false):boolean{return closed?a[0]<=b[1]&&b[0]<=a[1]:a[0]<b[1]&&b[0]<a[1];}
export function intervalFrames(input:readonly Interval[],mode:IntervalMode,wrong=false):IntervalFrame[]{
 const frames:IntervalFrame[]=[],kept:number[]=[],rejected:number[]=[],points:number[]=[],groups:Interval[]=[],table:number[]=[],rooms:Record<number,number>={};
 const indices=input.map((_,i)=>i),byStart=[...indices].sort((a,b)=>input[a][0]-input[b][0]),byEnd=[...indices].sort((a,b)=>input[a][1]-input[b][1]);
 const heap=new BinaryHeap<{end:number;room:number}>((a,b)=>a.end-b.end||a.room-b.room);
 let active:number|null=null,boundary:number|null=null,time:number|null=null,running=0,peak=0,result:string|undefined;
 const record=(note:string)=>frames.push({note,active,kept:[...kept],rejected:[...rejected],points:[...points],boundary,heap:heap.snapshot().map(v=>v.end),rooms:{...rooms},groups:groups.map(v=>[...v] as Interval),table:[...table],time,running,peak,result});
 record("Ready");
 if(mode==="overlap"){
  result=input.length<2?"Need two intervals":overlaps(input[0],input[1],wrong)?"Overlap":"Disjoint";
  record(wrong?"Closed endpoints":"Half-open endpoints");return frames;
 }
 if(mode==="merge"){
  for(const i of byStart){
   active=i;const [s,e]=input[i],last=groups.at(-1);
   if(last&&s<last[1]){groups[groups.length-1]=[last[0],Math.max(last[1],e)];record("Extend current group");}
   else{groups.push([s,e]);record("Start new group");}
   boundary=groups.at(-1)![1];
  }
  result=JSON.stringify(groups);
 }else if(mode==="heap"){
  let allocated=0;
  for(const i of byStart){
   active=i;const [s,e]=input[i];time=s;const first=heap.peek();
   record("Compare start "+s+" with earliest room availability");
   const room=first&&first.end<=s?heap.pop()!.room:++allocated;
   if(first&&first.end<=s)record("Reuse room "+room);
   else record("Allocate room "+room);
   rooms[i]=room;heap.push({end:e,room});kept.push(i);peak=heap.size;record("Push new availability "+e);
  }
  result=peak+" rooms";
 }else if(mode==="sweep"){
  const events=input.flatMap(([s,e],i)=>[{t:s,delta:1,i},{t:e,delta:-1,i}]).sort((a,b)=>a.t-b.t||(wrong?b.delta-a.delta:a.delta-b.delta));
  for(const event of events){active=event.i;time=event.t;running+=event.delta;peak=Math.max(peak,running);record(event.delta===1?"Start meeting":"End meeting");}
  result=peak+" rooms";
 }else if(mode==="count"){
  for(const i of byStart){active=i;time=input[i][0];running=input.filter(([s,e])=>s<=time!&&time!<e).length;peak=Math.max(peak,running);record("Count meetings active at "+time);}
  result=peak+" rooms";
 }else if(mode==="arrows"){
  for(const i of byEnd){active=i;const [s,e]=input[i];if(boundary===null||(wrong?s>=boundary:s>boundary)){boundary=e;points.push(e);record("Place arrow at "+e);}else record("Existing arrow covers balloon");}
  result=points.length+" arrows";
 }else if(mode==="replace"){
  for(const i of byStart){active=i;const [s,e]=input[i];const previous=kept.at(-1);
   if(previous===undefined||s>=input[previous][1]){kept.push(i);boundary=e;record("Keep compatible interval");}
   else if(e<input[previous][1]){kept.pop();rejected.push(previous);kept.push(i);boundary=e;record("Replace later-ending interval");}
   else{rejected.push(i);record("Reject current interval");}
  }
  result=(input.length-kept.length)+" removed";
 }else if(mode==="dp"){
  const predecessor=new Map<number,number>();let best=-1;
  for(const i of byStart){active=i;table[i]=1;
   for(const j of byStart){if(j===i)break;record("Compare predecessor "+j);if(input[j][1]<=input[i][0]&&table[j]+1>table[i]){table[i]=table[j]+1;predecessor.set(i,j);record("Extend best sequence");}}
   if(best<0||table[i]>table[best])best=i;
  }
  for(let i:number|undefined=best<0?undefined:best;i!==undefined;i=predecessor.get(i))kept.unshift(i);
  result=kept.length+" kept; "+(input.length-kept.length)+" removed";
 }else if(mode==="exhaustive"){
  let best:number[]=[];
  function visit(position:number,lastEnd:number){
   if(position===byStart.length){if(kept.length>best.length)best=[...kept];record("Complete candidate");return;}
   const i=byStart[position];active=i;record("Skip interval "+i);visit(position+1,lastEnd);
   if(input[i][0]>=lastEnd){kept.push(i);active=i;record("Take compatible interval "+i);visit(position+1,input[i][1]);kept.pop();}
  }
  visit(0,-Infinity);kept.push(...best);result=kept.length+" kept";
 }else{
  const ordered=mode==="finish"?byEnd:mode==="start"?byStart:mode==="duration"?[...indices].sort((a,b)=>(input[a][1]-input[a][0])-(input[b][1]-input[b][0])):[...indices].sort((a,b)=>input.filter((v,i)=>i!==a&&overlaps(v,input[a])).length-input.filter((v,i)=>i!==b&&overlaps(v,input[b])).length);
  for(const i of ordered){active=i;const [s,e]=input[i];
   const compatible=mode==="finish"||mode==="start"?boundary===null||(wrong?s>boundary:s>=boundary):kept.every(j=>!overlaps(input[j],input[i]));
   if(compatible){kept.push(i);boundary=e;record("Accept interval");}else{rejected.push(i);record("Reject overlapping interval");}
  }
  result=kept.length+" kept; "+(input.length-kept.length)+" removed";
 }
 active=null;record("Finished");return frames;
}
