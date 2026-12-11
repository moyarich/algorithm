export type Mode = "array-queue" | "ring" | "linked-queue" | "two-stacks" | "recent" | "average" | "deque";
type Node = { value: string; next: number | null };
export type Frame = {
  note: string; queue: string[]; slots: (string|null)[]; front: number; size: number;
  incoming: string[]; outgoing: string[]; moves: number; nodes: Node[];
  head: number|null; tail: number|null; result: string; cutoff?: number; sum: number;
};
export function queuePatternFrames(mode:Mode, variant=false,k=3):Frame[]{
  if (mode === "average" && (!Number.isInteger(k) || k < 1)) throw new RangeError("Window size must be a positive integer");
  const frames:Frame[]=[],queue:string[]=[],incoming:string[]=[],outgoing:string[]=[],nodes:Node[]=[];
  const slots:(string|null)[]=mode==="ring"?Array(6).fill(null):[];
  let front=0,size=0,moves=0,head:number|null=null,tail:number|null=null,result="",sum=0,cutoff:number|undefined;
  const record=(note:string)=>frames.push({note,queue:[...queue],slots:[...slots],front,size,incoming:[...incoming],outgoing:[...outgoing],moves,nodes:nodes.map(n=>({...n})),head,tail,result,cutoff,sum});
  record("Initialize empty structure");
  if(mode==="array-queue"||mode==="ring"){
    const ops=["A","B","C","D","-","-","E","F","G","H","I","-","-","-","-","-","-","-"];
    for(const op of ops){
      if(op==="-"){
        if(!size){record("Empty queue");continue;}
        const index=mode==="array-queue"&&!variant?0:front;
        result=slots[index]!;
        if(mode==="array-queue"&&!variant){
          for(let i=0;i<size-1;i++){slots[i]=slots[i+1];moves++;record("Shift slot "+(i+1)+" to "+i);}
          slots.pop();
        }else{
          slots[index]=null;
          front=mode==="ring"?(front+1)%6:front+1;
        }
        size--;queue.shift();record("Dequeue "+result+"; front = "+front);
      }else{
        if(mode==="ring"&&size===6){record("Full: refuse "+op);continue;}
        const index=mode==="ring"?(front+size)%6:slots.length;
        slots[index]=op;size++;queue.push(op);moves++;
        record(mode==="ring"?"Write "+op+" at ("+front+" + "+(size-1)+") % 6 = "+index:"Append "+op+" at slot "+index);
      }
    }
  }else if(mode==="linked-queue"){
    for(const op of ["A","B","-","-","C","-"]){
      if(op==="-"){
        if(head===null){record("Empty queue");continue;}
        result=nodes[head].value;head=nodes[head].next;moves++;queue.shift();record("Advance head");
        if(head===null){if(!variant){tail=null;moves++;record("Clear tail when the last item leaves");}else record("Bug: tail still points to removed node");}
      }else{
        const id=nodes.length;nodes.push({value:op,next:null});record("Allocate node #"+id);
        if(tail===null){head=id;moves++;}else{nodes[tail].next=id;moves++;}
        tail=id;moves++;
        if(head!==null)queue.push(op);
        record(head===null?"Bug: new node unreachable from head":"Enqueue "+op);
      }
    }
  }else if(mode==="two-stacks"){
    for(const op of ["1","2","3","-","4","-","-","-"]){
      if(op!=="-"){incoming.push(op);moves++;record("Push "+op+" to in_stack");continue;}
      if(variant||!outgoing.length){
        while(incoming.length){const item=incoming.pop()!;outgoing.push(item);moves+=2;record("Transfer "+item+" to out_stack");}
      }
      result=outgoing.pop()??"Empty";if(result!=="Empty")moves++;record("Pop "+result+" from out_stack");
    }
  }else if(mode==="recent"){
    for(const t of variant?[1,100,3001,3002,10000]:[1,100,3001,3002]){
      cutoff=t-3000;queue.push(String(t));record("ping("+t+"); inclusive window begins at "+cutoff);
      while(queue.length&&Number(queue[0])<cutoff){const expired=queue.shift();record("Expire "+expired);}
      result=String(queue.length);record("Return "+result+" live calls");
    }
  }else if(mode==="average"){
    for(const value of [1,10,3,5,9]){
      queue.push(String(value));sum+=value;record("Add "+value+" to running sum");
      if(queue.length>k){const removed=Number(queue.shift());sum-=removed;record("Evict "+removed+" and subtract it");}
      result=String(Number((sum/queue.length).toFixed(3)));record(sum+" / "+queue.length+" = "+result);
    }
  }else{
    queue.push("A","B");record("Deque: append A and B");
    queue.unshift("C");record("Deque: append left C");
    result=queue.pop()!;record("Deque: pop right "+result);
    queue.push("D");record("Stack: push D");
    result=queue.pop()!;record("Stack: pop "+result);
    queue.push("E");record("Queue: enqueue E");
    result=queue.shift()!;record("Queue: dequeue "+result);
  }
  record("Finished");return frames;
}

