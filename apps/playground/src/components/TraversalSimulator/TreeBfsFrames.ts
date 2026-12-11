import type { TreeNode } from "./TreeModel.js";

export type Mode="levels"|"dfs-levels"|"right"|"left"|"largest"|"average"|"bottom"|"width"|"minimum"|"zigzag"|"compare";
type Entry={id:number;value:number;depth:number};
type Frame={note:string;active:number|null;pending:Entry[];discovered:number[];visited:number[];remaining:number;collected:number[];levels:number[][];answer:number[]|number[][]|number;peak:number;committed:number[]};
export function treeBfsFrames(root:TreeNode|null,mode:Mode,broken=false):Frame[]{
  const frames:Frame[]=[],queue:{node:TreeNode;depth:number}[]=[],discovered:number[]=[],visited:number[]=[],levels:number[][]=[],committed:number[]=[];
  let active:number|null=null,remaining=0,collected:number[]=[],peak=0,answer:Frame["answer"]=mode==="minimum"||mode==="width"?0:[];
  const record=(note:string)=>frames.push({note,active,pending:queue.map(({node,depth})=>({id:node.id,value:node.value,depth})),discovered:[...discovered],visited:[...visited],remaining,collected:[...collected],levels:levels.map(row=>[...row]),answer:Array.isArray(answer)?answer.map(item=>Array.isArray(item)?[...item]:item) as number[]|number[][]:answer,peak,committed:[...committed]});
  if(!root){record("Empty tree: return empty result or zero");return frames;}
  if(mode==="dfs-levels"){
    function walk(node:TreeNode|null,depth:number){
      if(!node)return;
      queue.push({node,depth});peak=Math.max(peak,queue.length);discovered.push(node.id);
      active=node.id;visited.push(node.id);(levels[depth]??=[]).push(node.value);answer=levels;
      record("Append "+node.value+" to depth bucket "+depth);
      walk(node.left,depth+1);walk(node.right,depth+1);queue.pop();active=node.id;record("Return from "+node.value);
    }
    record("Ready");walk(root,0);active=null;record("Finished");return frames;
  }
  queue.push({node:root,depth:0});discovered.push(root.id);peak=1;record("Enqueue root");
  while(queue.length){
    const size=queue.length,depth=queue[0].depth;
    remaining=size;collected=[];const ids:number[]=[];
    record("Snapshot level size: "+size);
    for(let i=0;i<(broken?queue.length:size);i++){
      const {node,depth:actualDepth}=queue.shift()!;
      active=node.id;visited.push(node.id);ids.push(node.id);collected.push(node.value);remaining=Math.max(0,size-i-1);
      record("Dequeue "+node.value+" at depth "+actualDepth);
      if(mode==="minimum"&&!node.left&&!node.right){answer=actualDepth+1;committed.push(node.id);record("First leaf: return "+answer+" nodes");return frames;}
      for(const child of [node.left,node.right]){
        if(!child)continue;
        queue.push({node:child,depth:actualDepth+1});discovered.push(child.id);peak=Math.max(peak,queue.length);record("Enqueue child "+child.value);
      }
    }
    const row=mode==="zigzag"&&depth%2===1?[...collected].reverse():[...collected];
    levels.push(row);
    if(mode==="right"||mode==="left"){
      const i=mode==="right"?collected.length-1:0;
      committed.push(ids[i]);answer=[...(answer as number[]),collected[i]];
    }else if(mode==="largest")answer=[...(answer as number[]),Math.max(...collected)];
    else if(mode==="average")answer=[...(answer as number[]),collected.reduce((a,b)=>a+b,0)/collected.length];
    else if(mode==="width")answer=Math.max(answer as number,collected.length);
    else if(mode==="bottom")answer=[...levels].reverse();
    else if(mode!=="minimum")answer=levels;
    remaining=0;record("Commit level "+depth);
  }
  active=null;record("Finished");return frames;
}
