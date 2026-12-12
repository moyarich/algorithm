import { expect, test } from "vitest";
import { remarkMermaid } from "../../../src/components/MermaidDiagram/remarkMermaid.js";

test("Mermaid fences become MDX diagram elements without altering ordinary code",()=>{
  const source='flowchart LR\nA["{value}"] --> B';
  const ordinary={type:"code",lang:"python",value:"print(1)"};
  const tree={type:"root",children:[{type:"code",lang:"mermaid",value:source},ordinary]};
  remarkMermaid()(tree);
  expect(tree.children[0]).toMatchObject({type:"mdxJsxFlowElement",name:"MermaidDiagram",attributes:[{type:"mdxJsxAttribute",name:"source",value:source}]});
  expect(tree.children[1]).toBe(ordinary);
});
test("nested Mermaid fences are transformed recursively",()=>{
  const tree={type:"root",children:[{type:"blockquote",children:[{type:"code",lang:"mermaid",value:"graph TD; A-->B"}]}]};
  remarkMermaid()(tree);
  expect(tree.children[0].children[0]).toMatchObject({name:"MermaidDiagram"});
});
