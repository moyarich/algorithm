type HeapTreeProps = { values: readonly (number|string|null)[]; active?: readonly number[]; indexed?: boolean; label?: string };

export function HeapTree({values,active=[],indexed=false,label="Binary tree"}:HeapTreeProps){
  const depth=Math.floor(Math.log2(Math.max(1,values.length)))+1;
  const width=Math.max(360,2**(depth-1)*54),height=depth*64+12;
  const position=(i:number):[number,number]=>{const d=Math.floor(Math.log2(i+1));return [(i+1-2**d+0.5)*width/2**d,30+d*64];};
  return <svg viewBox={"0 0 "+width+" "+height} role="img" aria-label={label} style={{width:"100%",maxWidth:640}}>
    {values.map((value,i)=>{if(!i||value===null)return null;const parent=Math.floor((i-1)/2);if(values[parent]===null)return null;const [x,y]=position(i),[px,py]=position(parent);return <line key={i} x1={px} y1={py} x2={x} y2={y} stroke="currentColor"/>;})}
    {values.map((value,i)=>{const [x,y]=position(i);return <g key={i}><circle cx={x} cy={y} r={20} fill={active.includes(i)?"var(--mf-accent,#667eea)":"var(--mf-bg,white)"} stroke="currentColor" strokeDasharray={value===null?"4 3":undefined} strokeWidth={active.includes(i)?3:1}/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={12} fill="currentColor">{value??"gap"}</text>{indexed&&<text x={x} y={y+30} textAnchor="middle" fontSize={10} fill="currentColor">i={i}</text>}</g>;})}
  </svg>;
}

export function HeapArray({values,active=[]}:{values:readonly (string|number|null)[];active?:readonly number[]}){
  return <div aria-label="Level-order array" style={{display:"flex",flexWrap:"wrap",gap:6}}>{values.map((value,i)=><code key={i} style={{border:active.includes(i)?"2px solid currentColor":"1px solid currentColor",padding:8,fontWeight:active.includes(i)?700:400}}>{i}: {value??"—"}</code>)}</div>;
}
