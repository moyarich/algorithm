export type MatrixMode="paths"|"min-path"|"lcs";
export type MatrixStrategy="full"|"rows"|"array";
export type Coordinate=readonly [number,number];
export type MatrixOptions={mode:MatrixMode;strategy:MatrixStrategy;rows:number;columns:number;grid:readonly (readonly number[])[];first:string;second:string;broken?:boolean};
export type MatrixFrame={note:string;table:(number|null)[][];active:Coordinate|null;dependencies:Coordinate[];position:Coordinate|null;tags:number[];diagonal:number|null;saved:number|null;path:Coordinate[];sequence:string;result?:number;writes:number};
export function matrixFrames({mode,strategy,rows,columns,grid,first,second,broken=false}:MatrixOptions):MatrixFrame[]{
 const a=Array.from(first),b=Array.from(second);
 const m=mode==="lcs"?a.length+1:mode==="min-path"?grid.length:rows,n=mode==="lcs"?b.length+1:mode==="min-path"?grid[0]?.length??0:columns;
 if(!Number.isInteger(m)||!Number.isInteger(n)||m<1||n<1||m>10||n>10)throw new Error("Expected a small nonempty state table");
 if(mode==="min-path"&&grid.some(row=>row.length!==n||row.some(v=>!Number.isFinite(v)||v<0)))throw new Error("Expected rectangular nonnegative costs");
 const frames:MatrixFrame[]=[],table:(number|null)[][]=Array.from({length:strategy==="full"?m:strategy==="rows"?2:1},()=>Array<number|null>(n).fill(null)),tags=Array<number>(n).fill(-1),path:Coordinate[]=[];
 let active:Coordinate|null=null,position:Coordinate|null=null,dependencies:Coordinate[]=[],diagonal:number|null=null,saved:number|null=null,sequence="",result:number|undefined,writes=0;
 const record=(note:string)=>frames.push({note,table:table.map(row=>[...row]),active,dependencies:[...dependencies],position,tags:[...tags],diagonal,saved,path:[...path],sequence,result,writes});
 function compute(r:number,c:number,up:number,left:number,diag:number):number{
  if(mode==="lcs")return r===0||c===0?0:a[r-1]===b[c-1]?(broken&&strategy==="array"?left:diag)+1:Math.max(up,left);
  if(mode==="paths")return r===0||c===0?1:up+left;
  return grid[r][c]+(r===0&&c===0?0:r===0?left:c===0?up:Math.min(up,left));
 }
 function message(r:number,c:number,up:number,left:number,diag:number){
  if(mode==="lcs")return r===0||c===0?"Empty prefix: zero":a[r-1]===b[c-1]?"Match "+a[r-1]+": "+(broken&&strategy==="array"?"current left (wrong) = "+left:"previous diagonal = "+diag)+" + 1":"Mismatch: max("+up+", "+left+")";
  if(mode==="paths")return r===0||c===0?"Boundary: one route":"Add "+up+" + "+left;
  return r===0&&c===0?"Start cost "+grid[r][c]:r===0?"Left cost "+left+" + "+grid[r][c]:c===0?"Upper cost "+up+" + "+grid[r][c]:"Min("+up+", "+left+") + "+grid[r][c];
 }
 record("Allocate state storage");
 for(let r=0;r<m;r++){
  if(strategy==="array"){diagonal=0;record("Begin row "+r+"; reset diagonal");}
  if(strategy==="rows"){table[1].fill(null);record("Begin current row "+r);}
  for(let c=0;c<n;c++){
   position=[r,c];
   const row=strategy==="full"?r:strategy==="rows"?1:0;
   active=[row,c];dependencies=[];
   const up=r===0?0:strategy==="full"?table[r-1][c]!:strategy==="rows"?table[0][c]!:table[0][c]!;
   const left=c===0?0:table[row][c-1]!;
   const diag=r===0||c===0?0:strategy==="full"?table[r-1][c-1]!:strategy==="rows"?table[0][c-1]!:diagonal!;
   const upRow=strategy==="full"?r-1:0;
   const boundary=mode==="lcs"||mode==="paths"?r===0||c===0:r===0&&c===0;
   if(!boundary){
    if(mode==="lcs"&&a[r-1]===b[c-1]){
     if(strategy==="array"){if(broken)dependencies.push([0,c-1]);}else dependencies.push([upRow,c-1]);
    }else{if(r>0)dependencies.push([upRow,c]);if(c>0)dependencies.push([row,c-1]);}
   }
   if(strategy==="array"){saved=up;record("Save old upper value before overwrite");}
   record(message(r,c,up,left,diag));
   table[row][c]=compute(r,c,up,left,diag);writes++;
   if(strategy==="array")tags[c]=r;
   record("Write state ("+r+", "+c+") = "+table[row][c]);
   if(strategy==="array"){diagonal=saved;record("Preserve old upper value as next diagonal");}
  }
  if(strategy==="rows"){[table[0],table[1]]=[table[1],table[0]];table[1].fill(null);active=null;dependencies=[];record("Promote completed row to previous row");}
 }
 result=table[strategy==="full"?m-1:0][n-1]!;
 if(strategy==="full"){
  let r=m-1,c=n-1;
  if(mode==="lcs"){
   while(r>0&&c>0){position=[r,c];active=position;path.push(position);dependencies=[];
    if(a[r-1]===b[c-1]){sequence=a[r-1]+sequence;record("Collect "+a[r-1]+" and move diagonally");r--;c--;}
    else if(table[r-1][c]!>=table[r][c-1]!){record("Move up");r--;}else{record("Move left");c--;}
   }
  }else{
   while(true){position=[r,c];active=position;path.unshift(position);record("Recover a route");if(r===0&&c===0)break;
    if(c===0||r>0&&(mode==="paths"||table[r-1][c]!<=table[r][c-1]!))r--;else c--;
   }
  }
 }
 active=null;dependencies=[];record("Finished");return frames;
}
