export type Item={name:string;weight:number;value:number};
export type KnapsackMode="fractional"|"whole-greedy"|"whole-dp";
export type KnapsackFrame={note:string;active:number|null;fractions:number[];weight:number;value:number;table:number[][];result?:number};
export function knapsackFrames(items:readonly Item[],capacity:number,mode:KnapsackMode):KnapsackFrame[]{
 if(!Number.isInteger(capacity)||capacity<0||items.some(item=>!Number.isInteger(item.weight)||item.weight<=0||item.value<0))throw new Error("Expected nonnegative integer capacity, positive integer weights and nonnegative values");
 const fractions=items.map(()=>0),frames:KnapsackFrame[]=[],table:number[][]=[];
 let active:number|null=null;
 const record=(note:string,result?:number)=>frames.push({note,active,fractions:[...fractions],weight:items.reduce((sum,item,i)=>sum+item.weight*fractions[i],0),value:items.reduce((sum,item,i)=>sum+item.value*fractions[i],0),table:table.map(row=>[...row]),result});
 record("Empty bag");
 if(mode==="whole-dp"){
  table.push(Array<number>(capacity+1).fill(0));
  record("No items: every capacity has value zero");
  for(let i=0;i<items.length;i++){
   active=i;const item=items[i],previous=table[i],row=Array<number>(capacity+1).fill(0);
   for(let c=0;c<=capacity;c++)row[c]=Math.max(previous[c],c>=item.weight?item.value+previous[c-item.weight]:0);
   table.push(row);record("Compare taking or skipping "+item.name+" for each capacity");
  }
  let remaining=capacity;
  for(let i=items.length;i>0;i--){
   active=i-1;
   if(table[i][remaining]>table[i-1][remaining]){fractions[i-1]=1;remaining-=items[i-1].weight;record("Reconstruct: take "+items[i-1].name);}
   else record("Reconstruct: skip "+items[i-1].name);
  }
  active=null;record("Optimal whole-item answer",table[items.length][capacity]);return frames;
 }
 let remaining=capacity;
 const order=items.map((_,i)=>i).sort((a,b)=>items[b].value/items[b].weight-items[a].value/items[a].weight);
 for(const i of order){
  active=i;const item=items[i];
  if(remaining===0){record("Capacity exhausted");break;}
  const weight=mode==="fractional"?Math.min(item.weight,remaining):item.weight<=remaining?item.weight:0;
  fractions[i]=weight/item.weight;remaining-=weight;
  record(weight===0?"Skip "+item.name+": whole item does not fit":"Take "+weight+" of "+item.weight+" weight units from "+item.name);
 }
 active=null;record("Finished",items.reduce((sum,item,i)=>sum+item.value*fractions[i],0));return frames;
}
