export type Nested = number | Nested[];
type Walk = { note:string; pending:string[]; output:number[]; groups:number[][]; current:number[]; boundary?:number };
export const label=(item:Nested)=>JSON.stringify(item);

export function nestedFrames(values:Nested[],mode:"recursive"|"stack"|"queue",broken=false):Walk[]{
  const frames:Walk[]=[],pending:Nested[]=[],output:number[]=[],groups:number[][]=[];
  let current:number[]=[],boundary:number|undefined;
  const record=(note:string)=>frames.push({note,pending:pending.map(label),output:[...output],groups:groups.map(g=>[...g]),current:[...current],boundary});
  if(mode==="recursive"){
    function walk(item:Nested){
      pending.push(item);record("Enter "+label(item));
      if(Array.isArray(item))for(const child of item)walk(child);
      else{output.push(item);record("Collect "+item);}
      pending.pop();record("Return");
    }
    record("Ready");walk(values);
  }else if(mode==="stack"){
    pending.push(...[...values].reverse());record("Push outer items in reverse order");
    while(pending.length){
      const item=pending.pop()!;record("Pop "+label(item));
      if(Array.isArray(item)){for(const child of [...item].reverse()){pending.push(child);record("Push "+label(child));}}
      else{output.push(item);record("Collect "+item);}
    }
  }else{
    pending.push(...values);record("Enqueue outer items");
    while(pending.length){
      const size=pending.length;boundary=size;current=[];record("Start level with "+size+" items");
      for(let i=0;i<(broken?pending.length:size);i++){
        const item=pending.shift()!;
        boundary=Math.max(0,size-i-1);record("Dequeue "+label(item));
        if(Array.isArray(item)){pending.push(...item);record("Enqueue children for the next level");}
        else{current.push(item);output.push(item);record("Collect "+item);}
      }
      groups.push([...current]);current=[];boundary=undefined;record("Finish level");
    }
  }
  record("Finished");return frames;
}

