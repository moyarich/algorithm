export class BinaryHeap<T> {
  readonly values:T[]=[];
  constructor(private readonly compare:(a:T,b:T)=>number,initial:readonly T[]=[]){
    for(const value of initial)this.values.push(value);
    for(let i=Math.floor(this.values.length/2)-1;i>=0;i--)this.down(i);
  }
  get size(){return this.values.length;}
  snapshot():T[]{return [...this.values];}
  peek():T|undefined{return this.values[0];}
  push(value:T){
    const a=this.values;a.push(value);
    let i=a.length-1;
    while(i>0){
      const p=Math.floor((i-1)/2);
      if(this.compare(a[p],a[i])<=0)break;
      [a[p],a[i]]=[a[i],a[p]];i=p;
    }
  }
  pop():T|undefined{
    const a=this.values;
    if(!a.length)return undefined;
    const root=a[0],last=a.pop()!;
    if(a.length){a[0]=last;this.down(0);}
    return root;
  }
  private down(start:number){
    const a=this.values;let i=start;
    while(true){
      let best=i;
      for(const child of [2*i+1,2*i+2])if(child<a.length&&this.compare(a[child],a[best])<0)best=child;
      if(best===i)return;
      [a[i],a[best]]=[a[best],a[i]];i=best;
    }
  }
}
