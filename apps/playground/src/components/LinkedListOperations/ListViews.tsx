import { inspectChain, type Link, type ListNode } from "./ListModel.js";

export function ListNodeTable({ nodes, doubly = false }: { nodes: readonly ListNode[]; doubly?: boolean }) {
  return <table aria-label="Node objects and references"><thead><tr><th>Identity</th><th>Value</th>{doubly&&<th>Prev</th>}<th>Next</th></tr></thead><tbody>{nodes.map((node,i)=><tr key={i}><td>#{i}</td><td>{node.value}</td>{doubly&&<td>{node.prev??"None"}</td>}<td>{node.next??"None"}</td></tr>)}</tbody></table>;
}

export function ListChain({ nodes, head }: { nodes: readonly ListNode[]; head: Link }) {
  const { ids, cycle } = inspectChain(nodes, head);
  return <p>Reachable chain: {[...ids.map(id=>nodes[id].value+" (#"+id+")"),cycle===null?"None":"Cycle to #"+cycle].join(" → ")}</p>;
}
