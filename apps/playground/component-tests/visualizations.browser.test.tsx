import { expect, test } from "vitest";
import { render } from "./render.js";
import { AnimatedSequence } from "../src/components/TracePlayer/AnimatedSequence.js";
import { TraceFlowDiagram, traceEdge, type TraceFlowNode } from "../src/components/TracePlayer/TraceFlowDiagram.js";
import { StateTable } from "../src/components/DesignSimulator/StateTable.js";

test("sequence highlights follow the current frame", () => {
  const container = render(<AnimatedSequence values={[2,7,9]} active={0}/>);
  expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(1);
  render(<AnimatedSequence values={[2,7,9]} highlighted={[1,2]}/>);
  expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(2);
  expect(container.querySelector('[data-active="true"]')?.textContent).toContain("7");
});
test("DP tables distinguish current and dependency cells", () => {
  const container=render(<StateTable rows={[[1,1,2]]} active={[0,2]} dependencies={[[0,0],[0,1]]}/>);
  expect(container.querySelectorAll('[data-current="true"]')).toHaveLength(1);
  expect(container.querySelectorAll('[data-dependency="true"]')).toHaveLength(2);
  expect(container.querySelector('[data-current="true"]')?.textContent).toBe("2");
});
test("React Flow renders nodes and directed edges from supplied state", async () => {
  const nodes:TraceFlowNode[]=[
    {id:"a",type:"trace",position:{x:0,y:0},data:{label:"A",active:true}},
    {id:"b",type:"trace",position:{x:0,y:100},data:{label:"B"}},
  ];
  const container=render(<TraceFlowDiagram nodes={nodes} edges={[traceEdge("a","b",true)]} label="Test tree"/>);
  await expect.poll(()=>container.querySelectorAll(".react-flow__node").length).toBe(2);
  await expect.poll(()=>container.querySelectorAll(".react-flow__edge").length).toBe(1);
  expect(container.querySelector('[data-active="true"]')?.textContent).toBe("A");
});
