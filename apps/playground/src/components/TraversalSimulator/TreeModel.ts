export type TreeNode = { id:number; value:number; left:TreeNode|null; right:TreeNode|null };
export function fromLevelOrder(values:readonly (number|null)[]):TreeNode|null {
  if(!values.length||values[0]===null)return null;
  const root:TreeNode={id:0,value:values[0],left:null,right:null};
  const queue=[root];let cursor=1,id=1;
  for(let i=0;i<queue.length&&cursor<values.length;i++){
    const node=queue[i];
    for(const side of ["left","right"] as const){
      if(cursor>=values.length)break;
      const value=values[cursor++];
      if(value!==null){const child:TreeNode={id:id++,value,left:null,right:null};node[side]=child;queue.push(child);}
    }
  }
  return root;
}
export type TreeRow={id:number;value:number;left:number|null;right:number|null};
export function treeRows(root:TreeNode|null):TreeRow[]{
  const result:TreeRow[]=[];
  function walk(node:TreeNode|null){if(!node)return;result.push({id:node.id,value:node.value,left:node.left?.id??null,right:node.right?.id??null});walk(node.left);walk(node.right);}
  walk(root);return result;
}
