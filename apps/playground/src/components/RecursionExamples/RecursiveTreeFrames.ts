export type Mode = "organization" | "folders" | "comments" | "count-comments" | "people-line";
export type TreeNode = { id: string; label: string; children?: TreeNode[]; container?: boolean };
type Local = { id: string; values: string[]; count: number };
export type Frame = { note: string; stack: Local[]; visited: string[]; output: string[]; calls: number; peak: number; count?: number };

export function recursiveTreeFrames(root: TreeNode, mode: Mode): Frame[] {
  const stack: Local[] = [], visited: string[] = [], output: string[] = [], frames: Frame[] = [];
  let calls=0,peak=0;
  const counting=mode==="count-comments"||mode==="people-line";
  const printing=mode==="comments";
  const record=(note:string,count?:number)=>frames.push({note,stack:stack.map(s=>({...s,values:[...s.values]})),visited:[...visited],output:[...output],calls,peak,count});
  function visit(node: TreeNode, prefix=""): Local {
    const fullLabel=prefix+node.label;
    const local:Local={id:node.id,values:[],count:node.container?0:1};
    stack.push(local);
    calls++;
    peak=Math.max(peak,stack.length);
    visited.push(node.id);
    record("Enter "+fullLabel);
    if(!node.container&&!counting){
      local.values.push(mode==="folders"?fullLabel:node.label);
      if(printing)output.push("  ".repeat(stack.length-1)+node.label);
      record(printing?"Print "+node.label:"Collect "+fullLabel);
    }
    for(const child of node.children??[]){
      const result=visit(child,mode==="folders"?fullLabel:prefix);
      local.count+=result.count;
      if(!counting&&!printing)local.values.push(...result.values);
      record("Resume "+node.label+" after "+child.label);
    }
    stack.pop();
    if(!stack.length&&!counting&&!printing)output.push(...local.values);
    record("Return from "+node.label+(counting?": "+local.count:""),counting?local.count:undefined);
    return local;
  }
  record("Ready");
  visit(root);
  return frames;
}

