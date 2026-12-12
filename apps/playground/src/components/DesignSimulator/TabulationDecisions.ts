export type TableMode="stairs"|"robber"|"coins";
export type TableStrategy="full"|"rolling"|"suffix";
export type CellValue=number|null;
export type TableFrame={note:string;cells:CellValue[];active:number|null;reads:number[];rolling:{prev2:number;prev1:number;curr:number|null}|null;writes:number;checks:number;result?:number;selected:number[]};
export function tabulationFrames(mode:TableMode,input:readonly number[],n:number,strategy:TableStrategy="full",broken=false):TableFrame[]{
 if(!Number.isInteger(n)||n<0||n>30)throw new Error("Expected bounded nonnegative integer size");
 if(mode==="coins"&&input.some(v=>!Number.isInteger(v)||v<=0))throw new Error("Positive integer denominations required");
 if(mode==="robber"&&input.some(v=>!Number.isFinite(v)||v<0))throw new Error("Nonnegative house values required");
 if(strategy==="rolling"&&mode==="coins"||strategy==="suffix"&&mode!=="robber")throw new Error("Unsupported evaluation strategy");
 const size=mode==="robber"?input.length:n;
 const frames:TableFrame[]=[],cells:CellValue[]=strategy==="rolling"?[]:Array<CellValue>(size+1).fill(null),selected:number[]=[];
 let active:number|null=null,reads:number[]=[],writes=0,checks=0,result:number|undefined,rolling:TableFrame["rolling"]=null;
 const record=(note:string)=>frames.push({note,cells:[...cells],active,reads:[...reads],rolling:rolling?{...rolling}:null,writes,checks,result,selected:[...selected]});
 function write(i:number,value:number,note:string){active=i;cells[i]=value;writes++;record(note);}
 record("Ready");
 if(strategy==="rolling"){
  rolling={prev2:mode==="stairs"?1:0,prev1:mode==="stairs"?1:0,curr:null};record("Initialize saved values");
  const first=mode==="stairs"?2:1;
  for(let i=first;i<=size;i++){
   active=i;checks++;reads=[i-2,i-1];
   rolling.curr=mode==="stairs"?rolling.prev2+rolling.prev1:Math.max(rolling.prev1,rolling.prev2+input[i-1]);record("Compute curr from both old values");
   if(broken){rolling.prev1=rolling.curr;record("Incorrect: overwrite prev1 first");rolling.prev2=rolling.prev1;}
   else{rolling.prev2=rolling.prev1;record("Move old prev1 into prev2");rolling.prev1=rolling.curr;}
   rolling.curr=null;writes++;record("Complete update");
  }
  result=rolling.prev1;active=null;record("Finished");return frames;
 }
 if(mode==="stairs"){
  write(0,1,"Base: empty route counts once");if(size>=1)write(1,1,"Base: one step");
  for(let i=2;i<=size;i++){active=i;reads=[i-1,i-2];checks++;record("Read completed predecessor counts");write(i,cells[i-1]!+cells[i-2]!,"Add disjoint final-move counts");}
  result=cells[size]!;
 }else if(mode==="robber"){
  if(strategy==="suffix"){
   write(size,0,"Base: empty suffix");
   for(let i=size-1;i>=0;i--){active=i;reads=[i+1,...(i+2<=size?[i+2]:[])];checks++;const skip=cells[i+1]!,take=input[i]+(cells[i+2]??0);record("Compare take "+take+" with skip "+skip);write(i,Math.max(take,skip),"Save best suffix value");}
   result=cells[0]!;
   for(let i=0;i<size;){active=i;if(cells[i]!==cells[i+1]){selected.push(i);record("Reconstruct: take house "+i);i+=2;}else{record("Reconstruct: skip house "+i);i++;}}
  }else{
   write(0,0,"Base: no houses");if(size>=1)write(1,input[0],"Base: one house");
   for(let i=2;i<=size;i++){active=i;reads=[i-1,i-2];checks++;const skip=cells[i-1]!,take=cells[i-2]!+input[i-1];record("Compare take "+take+" with skip "+skip);write(i,Math.max(take,skip),"Save best prefix value");}
   result=cells[size]!;
   for(let i=size;i>0;){active=i;if(cells[i]!==cells[i-1]){selected.unshift(i-1);record("Reconstruct: take house "+(i-1));i-=2;}else{record("Reconstruct: skip house "+(i-1));i--;}}
  }
 }else{
  const pick=Array<number>(size+1).fill(0);
  cells.fill(Infinity);write(0,0,"Initialize zero and infinity");
  for(let a=1;a<=size;a++){
   active=a;reads=[];
   for(const coin of input){checks++;if(coin>a){record("Coin "+coin+" exceeds current amount");continue;}
    reads=[a-coin];const candidate=cells[a-coin]!+1;record("Try coin "+coin+"; candidate "+(Number.isFinite(candidate)?candidate:"∞"));
    if(candidate<cells[a]!){pick[a]=coin;write(a,candidate,"Improve minimum");}
   }
   record("Complete amount "+a);
  }
  result=Number.isFinite(cells[size]!)?cells[size]!:-1;
  if(result>=0)for(let a=size;a>0;){active=a;selected.push(pick[a]);a-=pick[a];record("Reconstruct selected coin");}
 }
 active=null;reads=[];record("Finished");return frames;
}
