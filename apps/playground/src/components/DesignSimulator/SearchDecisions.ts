export type SearchMode="subsets-binary"|"subsets-loop"|"permutations"|"combinations"|"combination-sum"|"swap"|"bundle";
export type SearchNode={id:number;parent:number|null;label:string;depth:number};
export type SearchFrame={note:string;path:number[];stack:string[];nodes:SearchNode[];active:number|null;answers:number[][];calls:number;pruned:number;used:number[];result?:number};
export function searchFrames(input:readonly number[],mode:SearchMode,k=2,target=7,broken=false):SearchFrame[]{
 if(input.length>8||!Number.isInteger(target)||target<0||target>50||!Number.isInteger(k)||k<0)throw new Error("Choose a small teaching example");
 if((mode==="combination-sum"||mode==="bundle")&&input.some(v=>!Number.isInteger(v)||v<=0))throw new Error("Positive integer candidates required");
 const values=mode==="combination-sum"||mode==="bundle"?[...input].sort((a,b)=>a-b):[...input],path:number[]=[],stack:{id:number;label:string}[]=[],nodes:SearchNode[]=[],answers:number[][]=[],used=new Set<number>(),frames:SearchFrame[]=[];
 let calls=0,pruned=0,result:number|undefined;
 const record=(note:string)=>frames.push({note,path:[...path],stack:stack.map(f=>f.label),nodes:nodes.map(n=>({...n})),active:stack.at(-1)?.id??null,answers:answers.map(a=>[...a]),calls,pruned,used:[...used],result});
 function enter(label:string,work:()=>void){
  const id=nodes.length;nodes.push({id,parent:stack.at(-1)?.id??null,label,depth:stack.length});stack.push({id,label});calls++;record("Enter "+label);work();record("Return "+label);stack.pop();
 }
 function save(){answers.push([...path]);record("Save independent result");}
 function choice(i:number,work:()=>void,mark=false){
  path.push(values[i]);if(mark)used.add(i);record("Choose "+values[i]);work();
  path.pop();if(mark&&!broken)used.delete(i);record(broken&&mark?"Bug: used index was not restored":"Undo choice");
 }
 function binary(i:number){
  enter("i="+i,()=>{if(i===values.length){save();return;}choice(i,()=>binary(i+1));record("Skip "+values[i]);binary(i+1);});
 }
 function subset(start:number){
  enter("start="+start,()=>{save();for(let i=start;i<values.length;i++)choice(i,()=>subset(i+1));});
 }
 function permute(){
  enter("length="+path.length,()=>{if(path.length===values.length){save();return;}for(let i=0;i<values.length;i++){if(used.has(i))continue;choice(i,permute,true);}});
 }
 function combinations(start:number){
  enter("start="+start+", need="+(k-path.length),()=>{if(path.length===k){save();return;}for(let i=start;i<values.length;i++){if(values.length-i<k-path.length){pruned++;record("Not enough positions remain");break;}choice(i,()=>combinations(i+1));}});
 }
 function sum(start:number,remaining:number){
  enter("start="+start+", remaining="+remaining,()=>{if(remaining===0){save();return;}for(let i=start;i<values.length;i++){if(values[i]>remaining){pruned++;record("Reject "+values[i]+": exceeds remainder; later sorted candidates also exceed it");break;}choice(i,()=>sum(mode==="bundle"?i+1:i,remaining-values[i]));}});
 }
 function swap(position:number){
  enter("position="+position,()=>{if(position===values.length){answers.push([...values]);record("Save arrangement "+values.join(", "));return;}for(let j=position;j<values.length;j++){[values[position],values[j]]=[values[j],values[position]];path.push(values[position]);record("Swap positions "+position+" and "+j);swap(position+1);path.pop();[values[position],values[j]]=[values[j],values[position]];record("Restore swap");}});
 }
 record("Ready");
 if(mode==="subsets-binary")binary(0);else if(mode==="subsets-loop")subset(0);else if(mode==="permutations")permute();else if(mode==="combinations")combinations(0);else if(mode==="swap")swap(0);else sum(0,target);
 result=answers.length;record("Finished");return frames;
}
