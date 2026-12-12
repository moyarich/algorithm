export type GreedyFrame={note:string;active:number|null;state:string;values:(number|string)[];chosen:number[];result?:string};
export function coinFrames(amount:number,coins:readonly number[],strategy:"greedy"|"dp"):GreedyFrame[]{
 if(!Number.isInteger(amount)||amount<0||coins.some(c=>!Number.isInteger(c)||c<=0))throw new Error("Expected nonnegative integer amount and positive integer denominations");
 const frames:GreedyFrame[]=[],chosen:number[]=[],ordered=[...coins].sort((a,b)=>b-a);
 let remaining=amount;
 const record=(note:string,active:number|null,values:(number|string)[],result?:string)=>frames.push({note,active,values:[...values],chosen:[...chosen],state:"Remaining: "+remaining,result});
 if(strategy==="greedy"){
  record("Start with the full amount",null,ordered);
  for(let i=0;i<ordered.length;i++){
   while(ordered[i]<=remaining){remaining-=ordered[i];chosen.push(ordered[i]);record("Choose largest fitting coin "+ordered[i],i,ordered);}
  }
  record("Finished",null,ordered,remaining===0?chosen.length+" coins":"Cannot make exact change");return frames;
 }
 const dp=Array<number>(amount+1).fill(Infinity),pick=Array<number>(amount+1).fill(0);dp[0]=0;
 const values=()=>dp.map(v=>Number.isFinite(v)?v:"∞");
 record("DP[0] = 0",0,values());
 for(let a=1;a<=amount;a++)for(const c of ordered){
  if(c<=a&&dp[a-c]+1<dp[a]){dp[a]=dp[a-c]+1;pick[a]=c;}
  if(c<=a)record("Compare first coin "+c+" for amount "+a,a,values());
 }
 if(Number.isFinite(dp[amount]))while(remaining>0){chosen.push(pick[remaining]);remaining-=pick[remaining];record("Reconstruct optimal choice",remaining,values());}
 record("Finished",null,values(),remaining===0?chosen.length+" coins":"Impossible");return frames;
}
export function cookieFrames(requirements:readonly number[],cookies:readonly number[]):GreedyFrame[]{
 const children=[...requirements].sort((a,b)=>a-b),sizes=[...cookies].sort((a,b)=>a-b),frames:GreedyFrame[]=[],chosen:number[]=[];
 let i=0,j=0;
 const record=(note:string,result?:string)=>frames.push({note,active:j,values:[...sizes],chosen:[...chosen],state:"Requirements: "+children.join(", ")+" | Child index: "+i+" | Cookie index: "+j,result});
 record("Sort both arrays");
 while(i<children.length&&j<sizes.length){
  if(sizes[j]>=children[i]){record("Cookie "+sizes[j]+" satisfies requirement "+children[i]);chosen.push(sizes[j]);i++;j++;}
  else{record("Discard cookie "+sizes[j]+"; too small for every remaining child");j++;}
  record("Advance pointers");
 }
 record("Finished",i+" satisfied children");return frames;
}
export function jumpFrames(nums:readonly number[],strategy:"dp"|"backward"|"forward"):GreedyFrame[]{
 const frames:GreedyFrame[]=[],good=Array<boolean|null>(nums.length).fill(null),chosen:number[]=[];
 let boundary=strategy==="backward"?nums.length-1:0;
 const record=(note:string,active:number|null,result?:string)=>frames.push({note,active,values:strategy==="dp"?good.map(v=>v===null?"?":String(v)):[...nums],chosen:[...chosen],state:strategy==="dp"?"good[i]: can index i reach the end?":(strategy==="backward"?"Goal: ":"Max reach: ")+boundary,result});
 if(!nums.length){record("Empty input is outside the standard problem",null,"false");return frames;}
 if(strategy==="dp"){
  good[nums.length-1]=true;record("Destination is good",nums.length-1);
  for(let i=nums.length-2;i>=0;i--){
   good[i]=false;
   for(let j=i+1;j<=Math.min(nums.length-1,i+nums[i]);j++){record("Test landing "+j,i);if(good[j]){good[i]=true;break;}}
   record("Store good["+i+"] = "+good[i],i);
  }
  record("Finished",null,String(good[0]));
 }else if(strategy==="backward"){
  chosen.push(boundary);record("Start at destination",boundary);
  for(let i=nums.length-2;i>=0;i--){if(i+nums[i]>=boundary){boundary=i;chosen.push(i);record("Move goal left",i);}else record("Cannot reach current goal",i);}
  record("Finished",null,String(boundary===0));
 }else{
  record("Index 0 is reachable",0);
  for(let i=0;i<nums.length;i++){
   if(i>boundary){record("Unreachable gap",i,"false");return frames;}
   chosen.push(i);boundary=Math.max(boundary,i+nums[i]);record("Extend reachable boundary",i);
   if(boundary>=nums.length-1){record("Destination reachable",i,"true");return frames;}
  }
 }
 return frames;
}
export function gasFrames(gas:readonly number[],cost:readonly number[],strategy:"brute"|"greedy"|"prefix"|"trip",initialStart=0):GreedyFrame[]{
 const diff=gas.map((v,i)=>v-cost[i]),total=diff.reduce((a,b)=>a+b,0),frames:GreedyFrame[]=[],chosen:number[]=[];
 let start=initialStart,tank=0;
 const record=(note:string,active:number|null,result?:string,values:(number|string)[]=diff)=>frames.push({note,active,values:[...values],chosen:[...chosen],state:"Start: "+start+" | Tank: "+tank+" | Total net: "+total,result});
 record("Net fuel changes",null);
 if(strategy==="brute"||strategy==="trip"){
  for(const candidate of strategy==="trip"?[initialStart]:diff.map((_,i)=>i)){
   start=candidate;tank=0;record("Begin with empty tank",start);
   let ok=true;
   for(let k=0;k<diff.length;k++){
    const i=(start+k)%diff.length;tank+=diff[i];record("Collect fuel and pay road cost",i);
    if(tank<0){ok=false;record("Cannot pay road",i);break;}
   }
   if(ok){record("Complete circuit",null,String(start));return frames;}
  }
  record("No successful attempted start",null,"-1");return frames;
 }
 if(total<0){record("Total fuel deficit",null,"-1");return frames;}
 if(strategy==="prefix"){
  const prefix=[0];let minimum=0;start=0;
  for(let i=0;i<diff.length;i++){tank+=diff[i];prefix.push(tank);if(tank<minimum){minimum=tank;start=i+1;}record("Prefix boundary "+(i+1),i,undefined,prefix);}
  record("Start at minimum prefix boundary",null,String(start%diff.length),prefix);return frames;
 }
 start=0;
 for(let i=0;i<diff.length;i++){tank+=diff[i];record("Add net fuel",i);if(tank<0){for(let j=start;j<=i;j++)chosen.push(j);start=i+1;tank=0;record("Reject failed segment and reset",i);}}
 record("Candidate completes circuit by total-budget invariant",null,String(start));return frames;
}
