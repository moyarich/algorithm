export type Cell=readonly [number,number];
export type Grid=readonly (readonly number[])[];
export const directions:readonly Cell[]=[[-1,0],[1,0],[0,-1],[0,1]];
export const cellKey=([r,c]:Cell)=>r+","+c;
export function inside(grid:Grid,[r,c]:Cell):boolean{return r>=0&&r<grid.length&&c>=0&&c<grid[r].length;}
export function gridNeighbors(grid:Grid,[r,c]:Cell,passable:(value:number)=>boolean):Cell[]{
  return directions.map(([dr,dc]):Cell=>[r+dr,c+dc]).filter(cell=>inside(grid,cell)&&passable(grid[cell[0]][cell[1]]));
}
export type GridFrame={note:string;grid:number[][];active:Cell|null;pending:Cell[];seen:Cell[];distance:Record<string,number>;path:Cell[];count:number;result?:number};
export function gridFrames(input:Grid,mode:"neighbors"|"fill"|"islands"|"maze",start:Cell=[0,0],target:Cell=[input.length-1,(input[input.length-1]?.length??0)-1],color=3):GridFrame[]{
  const grid=input.map(row=>[...row]),frames:GridFrame[]=[],pending:Cell[]=[],seen:Cell[]=[],distance:Record<string,number>={},parent=new Map<string,Cell|null>();
  let active:Cell|null=null,path:Cell[]=[],count=0,result:number|undefined;
  const record=(note:string)=>frames.push({note,grid:grid.map(row=>[...row]),active,pending:[...pending],seen:[...seen],distance:{...distance},path:[...path],count,result});
  record("Ready");
  if(mode==="neighbors"){
    active=start;
    if(!inside(grid,start)){record("Invalid start");return frames;}
    for(const [dr,dc] of directions){
      const candidate:Cell=[start[0]+dr,start[1]+dc];
      if(!inside(grid,candidate)){record("Reject ("+cellKey(candidate)+"): outside bounds");continue;}
      active=candidate;
      if(grid[candidate[0]][candidate[1]]!==0){record("Reject ("+cellKey(candidate)+"): wall");continue;}
      seen.push(candidate);record("Accept ("+cellKey(candidate)+")");
    }
    result=seen.length;record("Finished");return frames;
  }
  if(mode==="fill"||mode==="islands"){
    function paint(cell:Cell,old:number,next:number){
      if(!inside(grid,cell)||grid[cell[0]][cell[1]]!==old)return;
      active=cell;grid[cell[0]][cell[1]]=next;seen.push(cell);pending.push(cell);record("Paint ("+cellKey(cell)+")");
      for(const neighbor of gridNeighbors(grid,cell,value=>value===old))paint(neighbor,old,next);
      pending.pop();active=cell;record("Return from ("+cellKey(cell)+")");
    }
    if(mode==="fill"){
      if(!inside(grid,start)){record("Invalid start");return frames;}
      const old=grid[start[0]][start[1]];
      if(old===color){result=0;record("Same-color guard: nothing to change");return frames;}
      paint(start,old,color);result=seen.length;
    }else{
      for(let r=0;r<grid.length;r++)for(let c=0;c<grid[r].length;c++){
        active=[r,c];record("Scan ("+r+","+c+")");
        if(grid[r][c]===1){count++;record("Start island "+count);paint([r,c],1,0);}
      }
      result=count;
    }
    active=null;record("Finished");return frames;
  }
  if(!inside(grid,start)||!inside(grid,target)||grid[start[0]][start[1]]!==0||grid[target[0]][target[1]]!==0){result=-1;record("Start or target blocked");return frames;}
  const queue:Cell[]=[start];let head=0;
  pending.push(start);seen.push(start);distance[cellKey(start)]=0;parent.set(cellKey(start),null);record("Enqueue start");
  while(head<queue.length){
    const cell=queue[head++];pending.shift();active=cell;record("Dequeue ("+cellKey(cell)+")");
    if(cellKey(cell)===cellKey(target)){
      result=distance[cellKey(cell)];let current:Cell|null=cell;
      while(current!==null){path.push(current);active=current;record("Follow parent");current=parent.get(cellKey(current))??null;}
      path.reverse();record("Shortest path: "+result+" moves");return frames;
    }
    for(const neighbor of gridNeighbors(grid,cell,value=>value===0)){
      const key=cellKey(neighbor);if(parent.has(key))continue;
      parent.set(key,cell);distance[key]=distance[cellKey(cell)]+1;seen.push(neighbor);queue.push(neighbor);pending.push(neighbor);record("Discover ("+key+")");
    }
  }
  result=-1;active=null;record("Queue exhausted: no path");return frames;
}
