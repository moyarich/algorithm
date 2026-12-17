import { useMemo, useRef, useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "./render.js";
import { CartesianGraph, GraphElement, useCartesianGraph, compileGraphValue, type GraphValue, type GraphBoard , GraphPoint, GraphSidebarRow } from "../src/components/CartesianGraph/CartesianGraph.js";
import { GrowthComparison, growthValue } from "../src/components/GrowthSimulator/GrowthComparison.js";
import { GrowthSimulator } from "../src/components/GrowthSimulator/GrowthSimulator.js";
import { IceCreamCombinations } from "../src/components/GrowthSimulator/IceCreamCombinations.js";

test("growth functions toggle independently without moving the axes", async () => {
  render(<GrowthComparison />);
  const linear = page.getByRole("button", { name: "O(n)", exact: true });
  const constant = page.getByRole("button", { name: "O(1)", exact: true });
  const graph = page.getByRole("img", { name: "Interactive Cartesian graph" });
  await expect.element(graph).toBeVisible();
  await expect.element(linear).toHaveAttribute("aria-pressed", "true");
  await linear.click();
  await expect.element(linear).toHaveAttribute("aria-pressed", "false");
  await expect.element(constant).toHaveAttribute("aria-pressed", "true");
  await linear.click();
  await expect.element(linear).toHaveAttribute("aria-pressed", "true");
});

test("binary search playback reduces the remaining candidates", async () => {
  render(<GrowthSimulator kind="binary" />);
  const remaining = page.getByLabelText("Remaining candidates");
  await expect.element(remaining).toHaveTextContent("8");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect.element(remaining).toHaveTextContent("4");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect.element(remaining).toHaveTextContent("8");
});

test("changing combination size resets traversal and updates the grid", async () => {
  render(<IceCreamCombinations />);
  const table = page.getByRole("table");
  await expect.element(table.getByRole("cell")).toHaveLength(16);
  await page.getByRole("button", { name: "8 flavors" }).click();
  await expect.element(table.getByRole("cell")).toHaveLength(64);
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect.element(reset).toBeEnabled();
  await page.getByRole("button", { name: "2 flavors" }).click();
  await expect.element(table.getByRole("cell")).toHaveLength(4);
  await expect.element(reset).toBeDisabled();
});

test.each([
  ["constant", 1], ["binary", 3], ["linear", 8], ["n-log-n", 24],
  ["square", 64], ["subsets", 256], ["permutations", 40320],
] as const)("plots the mathematical %s function", (kind, expected) => {
  expect(growthValue(kind, 8)).toBe(expected);
});

test("logarithmic curves use mathematical values rather than rounded probe counts", () => {
  expect(growthValue("binary", 1)).toBe(0);
  expect(growthValue("binary", 3)).toBeCloseTo(Math.log2(3));
  expect(growthValue("n-log-n", 3)).toBeCloseTo(3 * Math.log2(3));
});


test("graph navigation preserves curve visibility and supports resetting the view", async () => {
  render(<GrowthComparison />);
  const curve = page.getByRole("button", { name: "O(n²)", exact: true });
  await curve.click();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.getByRole("button", { name: "Zoom out", exact: true }).click();
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await expect.element(curve).toHaveAttribute("aria-pressed", "false");
});

const sidebarValues: readonly GraphValue[] = [
  { id: "a", label: "Linear function", equation: "y = x", description: "Linear growth", color: "#2563eb", evaluate: x => x, domain: [1] },
  { id: "b", label: "Constant function", equation: "y = 1", color: "#16a34a", evaluate: () => 1 },
];

test("sidebar supports selected fields and rows", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{ fields: ["label", "description"], ids: ["a"], showVisibility: false, showColor: false }} />);
  const sidebar = page.getByRole("complementary", { name: "Graph expressions" });
  await expect.element(sidebar.getByText("Linear function", { exact: true })).toBeVisible();
  await expect.element(sidebar.getByText("Linear growth", { exact: true })).toBeVisible();
  await expect.element(sidebar.getByText("Constant function", { exact: true })).not.toBeInTheDocument();
  await expect.element(sidebar.getByRole("button", { name: "Linear function", exact: true })).not.toBeInTheDocument();
});

test("sidebar can be hidden without removing the graph", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={false} />);
  await expect.element(page.getByRole("complementary", { name: "Graph expressions" })).not.toBeInTheDocument();
  await expect.element(page.getByRole("img", { name: "Interactive Cartesian graph" })).toBeVisible();
});

test("sidebar divider supports keyboard resizing within configured limits", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{ initialWidth: 25 }} />);
  const divider = page.getByRole("separator", { name: "Resize graph sidebar" });
  await expect.element(divider).toHaveAttribute("aria-valuenow", "25");
  (divider.element() as HTMLElement).focus();
  await userEvent.keyboard("{End}");
  await expect.element(divider).toHaveAttribute("aria-valuenow", "60");
  await userEvent.keyboard("{Home}");
  await expect.element(divider).toHaveAttribute("aria-valuenow", "15");
});

test("sidebar resizing can be disabled", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{ initialWidth: 25, resizable: false }} />);
  await expect.element(page.getByRole("separator", { name: "Resize graph sidebar" })).not.toBeInTheDocument();
});

test("sidebar defaults to concise labels and rich learning tooltips", async () => {
  render(<CartesianGraph values={sidebarValues} />);
  const sidebar = page.getByRole("complementary", { name: "Graph expressions" });
  const label = sidebar.getByText("Linear function", { exact: true });
  await expect.element(label).toBeVisible();
  await label.hover();
  const tooltip = page.getByRole("tooltip");
  await expect.element(tooltip).toHaveTextContent("Linear growth");
  await expect.element(tooltip.locator(".katex")).toHaveLength(2);
});

test("sidebar and tooltip fields can be configured independently", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{ fields: ["description"], tooltipFields: ["equation"], ids: ["a"] }} />);
  const sidebar = page.getByRole("complementary", { name: "Graph expressions" });
  await sidebar.getByText("Linear growth", { exact: true }).hover();
  const tooltip = page.getByRole("tooltip");
  await expect.element(tooltip.locator(".katex")).toHaveLength(1);
  await expect.element(tooltip).not.toHaveTextContent("Linear growth");
});

test("sidebar tooltips can be disabled", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{ tooltipFields: false }} />);
  await page.getByRole("complementary", { name: "Graph expressions" }).getByText("Linear function", { exact: true }).hover();
  await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();
});

test("math expressions compile to the correct real-valued function and LaTeX", () => {
  const curve = compileGraphValue({ id: "quadratic", label: "Quadratic", expression: "x^2", color: "#2563eb" });
  expect(curve.evaluate(4)).toBe(16);
  expect(curve.equation).toContain("y =");
  const log = compileGraphValue({ id: "log", label: "Log", expression: "log2(x)", color: "#2563eb" });
  expect(log.evaluate(8)).toBe(3);
  expect(Number.isNaN(log.evaluate(-1))).toBe(true);
});

test("Cartesian graph uses a native JSXGraph SVG board", async () => {
  render(<CartesianGraph values={sidebarValues} />);
  await expect.element(page.getByRole("img", { name: "Interactive Cartesian graph" }).locator("[data-engine=jsxgraph] > svg")).toBeVisible();
});

test("inline domain restrictions and y= expressions evaluate correctly", () => {
  const curve = compileGraphValue({ id: "restricted", label: "Restricted", color: "#2563eb", expression: "y = x^2 {x >= 1}" });
  expect(curve.evaluate(1)).toBe(1);
  expect(curve.evaluate(3)).toBe(9);
  expect(Number.isNaN(curve.evaluate(0))).toBe(true);
});

test("sidebar selection persists independently of hover and visibility", async () => {
  render(<CartesianGraph values={sidebarValues} />);
  const linear = page.getByRole("button", { name: "Select Linear function", exact: true });
  const constant = page.getByRole("button", { name: "Select Constant function", exact: true });
  await linear.click();
  await constant.hover();
  await expect.element(linear).toHaveAttribute("aria-pressed", "true");
  await expect.element(constant).toHaveAttribute("aria-pressed", "false");
  await constant.click();
  await expect.element(linear).toHaveAttribute("aria-pressed", "false");
  await expect.element(constant).toHaveAttribute("aria-pressed", "true");
  await constant.click();
  await expect.element(constant).toHaveAttribute("aria-pressed", "false");
  await linear.click();
  await page.getByRole("button", { name: "Linear function", exact: true }).click();
  await expect.element(linear).toHaveAttribute("aria-pressed", "false");
});

test("custom sidebar actions can change visibility and selection independently", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{ actions: [
    { id: "hide", label: ({value}) => `Hide ${value.label}`, visible: ({visible}) => visible, onClick: ({setVisible}) => setVisible(false) },
    { id: "restore", label: ({value}) => `Restore ${value.label}`, visible: ({visible}) => !visible, onClick: ({setVisible}) => setVisible(true) },
    { id: "select", label: ({value}) => `Pin ${value.label}`, active: ({selected}) => selected, disabled: ({visible}) => !visible, onClick: ({toggleSelection}) => toggleSelection() },
  ] }} />);
  const pin = page.getByRole("button", {name:"Pin Linear function",exact:true});
  await pin.click();
  await expect.element(pin).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Hide Linear function",exact:true}).click();
  await expect.element(pin).toBeDisabled();
  await expect.element(pin).toHaveAttribute("aria-pressed","false");
  await page.getByRole("button",{name:"Restore Linear function",exact:true}).click();
  await expect.element(pin).toBeEnabled();
  await expect.element(page.getByRole("button",{name:"Linear function",exact:true})).not.toBeInTheDocument();
});

test("sidebar actions can be empty or combine built-in and custom buttons", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{actions:[]}} />);
  await expect.element(page.getByRole("button",{name:"Linear function",exact:true})).not.toBeInTheDocument();
  await expect.element(page.getByRole("button",{name:"Select Linear function",exact:true})).toBeVisible();
});

test("custom removal updates the controlled expression list and removes graph markers", async () => {
  let board: GraphBoard | undefined;
  function EditableGraph() {
    const [values,setValues] = useState<readonly GraphValue[]>(sidebarValues);
    return <CartesianGraph values={values} onValuesChange={setValues} onBoardReady={native => { board = native; }} sidebar={{actions:[
      "visibility",
      {id:"remove",label:({value})=>`Remove ${value.label}`,disabled:({canRemove})=>!canRemove,onClick:({remove})=>{remove();}},
    ]}} />;
  }
  render(<EditableGraph />);
  const selection = page.getByRole("button",{name:"Select Linear function",exact:true});
  await expect.poll(() => nativePoint(board,1,1)).toBeDefined();
  await selection.click();
  await expect.element(selection).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Remove Linear function",exact:true}).click();
  await expect.element(selection).not.toBeInTheDocument();
  await expect.element(page.getByRole("button",{name:"Select Constant function",exact:true})).toBeVisible();
  await expect.poll(() => nativePoint(board,1,1)).toBeUndefined();
});

test("custom removal is unavailable for a read-only expression list", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{actions:[
    {id:"remove",label:({value})=>`Remove ${value.label}`,disabled:({canRemove})=>!canRemove,onClick:({remove})=>{remove();}},
  ]}} />);
  await expect.element(page.getByRole("button",{name:"Remove Linear function",exact:true})).toBeDisabled();
});

test("empty reset options restore deleted expressions and interaction state", async () => {
  function EditableGraph() {
    const [values,setValues] = useState<readonly GraphValue[]>(sidebarValues);
    return <CartesianGraph values={values} onValuesChange={setValues} resetOptions={{}} sidebar={{actions:[
      "visibility",
      {id:"remove",label:({value})=>`Remove ${value.label}`,onClick:({remove})=>{remove();}},
    ]}} />;
  }
  render(<EditableGraph />);
  await page.getByRole("button",{name:"Remove Linear function",exact:true}).click();
  await page.getByRole("button",{name:"Constant function",exact:true}).click();
  await page.getByRole("button",{name:"Reset graph",exact:true}).click();
  await expect.element(page.getByRole("button",{name:"Select Linear function",exact:true})).toBeVisible();
  await expect.element(page.getByRole("button",{name:"Constant function",exact:true})).toHaveAttribute("aria-pressed","true");
});

test("custom reset with specific options preserves other interaction state", async () => {
  render(<CartesianGraph values={sidebarValues} sidebar={{actions:[
    "visibility",
    {id:"reset",label:({value})=>`Reset visibility from ${value.label}`,onClick:({reset})=>reset({visibility:true})},
  ]}} />);
  await page.getByRole("button",{name:"Select Linear function",exact:true}).click();
  await page.getByRole("button",{name:"Constant function",exact:true}).click();
  await page.getByRole("button",{name:"Reset visibility from Linear function",exact:true}).click();
  await expect.element(page.getByRole("button",{name:"Select Linear function",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect.element(page.getByRole("button",{name:"Constant function",exact:true})).toHaveAttribute("aria-pressed","true");
});

test("native board stays mounted across navigation and selection resets", async () => {
  let board: GraphBoard | undefined;
  let mounts = 0;
  const initial: [number, number, number, number] = [-5, 5, 5, -5];
  render(<CartesianGraph values={sidebarValues} options={{boundingbox:initial}} resetOptions={{}}
    onBoardReady={next => { board = next; mounts++; }} />);
  await expect.element(page.getByRole("img", {name:"Interactive Cartesian graph"}).locator("[data-engine=jsxgraph] > svg")).toBeVisible();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-5);
  await page.getByRole("button", {name:"Zoom in",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-4);
  await page.getByRole("button", {name:"Select Linear function",exact:true}).click();
  await page.getByRole("button", {name:"Reset graph",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-5);
  expect(mounts).toBe(1);
});

test("empty graph supports native geometry without requiring function expressions", async () => {
  render(<CartesianGraph options={{boundingbox:[-5,5,5,-5]}} onBoardReady={board => {
    const point = board.create("point", [2,3], {name:"P",size:4,fixed:false});
    return () => { board.removeObject(point); };
  }} />);
  await expect.element(page.getByRole("img",{name:"Interactive Cartesian graph"}).locator("[data-engine=jsxgraph] > svg")).toBeVisible();
  await expect.element(page.getByRole("complementary",{name:"Graph expressions"})).not.toBeInTheDocument();
});

test("custom controls use the nearest graph context", async () => {
  function Controls() {
    const { board, viewport, reset } = useCartesianGraph();
    return <div><output aria-label="Graph left bound">{viewport[0]}</output>
      <button disabled={!board} onClick={() => board?.zoomIn()}>Custom zoom</button>
      <button onClick={() => reset({view:true})}>Custom reset</button></div>;
  }
  render(<CartesianGraph options={{boundingbox:[-5,5,5,-5]}} toolbar={false}><Controls /></CartesianGraph>);
  await page.getByRole("button",{name:"Custom zoom"}).click();
  await expect.element(page.getByLabelText("Graph left bound")).toHaveTextContent("-4");
  await page.getByRole("button",{name:"Custom reset"}).click();
  await expect.element(page.getByLabelText("Graph left bound")).toHaveTextContent("-5");
  await expect.element(page.getByRole("button",{name:"Zoom in",exact:true})).not.toBeInTheDocument();
});

test("native graph elements are cleaned up when their React child is removed", async () => {
  let created = 0;
  let cleaned = 0;
  function Example() {
    const [visible,setVisible] = useState(true);
    const parents = useMemo(() => [2,3],[]);
    const attributes = useMemo(() => ({name:"P",fixed:false}),[]);
    return <CartesianGraph>{visible && <GraphElement create={board => board.create("point",parents,attributes)}
      onCreate={() => { created++; return () => { cleaned++; }; }} />}
      <button onClick={() => setVisible(false)}>Remove point</button>
    </CartesianGraph>;
  }
  render(<Example />);
  await expect.poll(() => created).toBeGreaterThan(0);
  await page.getByRole("button",{name:"Remove point"}).click();
  await expect.poll(() => cleaned).toBe(created);
});

test("multiple Cartesian graphs isolate native boards, navigation, visibility and selection", async () => {
  let first: GraphBoard | undefined;
  let second: GraphBoard | undefined;
  render(<div>
    <section aria-label="First graph"><CartesianGraph values={sidebarValues} options={{boundingbox:[-5,5,5,-5]}}
      onBoardReady={board => { first = board; }} /></section>
    <section aria-label="Second graph"><CartesianGraph values={sidebarValues} options={{boundingbox:[-10,10,10,-10]}}
      onBoardReady={board => { second = board; }} /></section>
  </div>);
  const a = page.getByRole("region", {name:"First graph"});
  const b = page.getByRole("region", {name:"Second graph"});
  await expect.poll(() => !!first && !!second).toBe(true);
  expect(first).not.toBe(second);
  expect(a.locator("[data-engine=jsxgraph]").element().id).not.toBe(b.locator("[data-engine=jsxgraph]").element().id);
  await a.getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => first?.getBoundingBox()[0]).toBeCloseTo(-4);
  expect(second?.getBoundingBox()[0]).toBeCloseTo(-10);
  await a.getByRole("button",{name:"Select Linear function",exact:true}).click();
  await expect.element(b.getByRole("button",{name:"Select Linear function",exact:true})).toHaveAttribute("aria-pressed","false");
  await a.getByRole("button",{name:"Constant function",exact:true}).click();
  await expect.element(b.getByRole("button",{name:"Constant function",exact:true})).toHaveAttribute("aria-pressed","true");
  await b.getByRole("button",{name:"Select Linear function",exact:true}).click();
  await userEvent.keyboard("{Escape}");
  await expect.element(b.getByRole("button",{name:"Select Linear function",exact:true})).toHaveAttribute("aria-pressed","false");
  await expect.element(a.getByRole("button",{name:"Select Linear function",exact:true})).toHaveAttribute("aria-pressed","true");
});

test("unmounting one Cartesian graph leaves the other board operational", async () => {
  let surviving: GraphBoard | undefined;
  let released = 0;
  function Example() {
    const [show,setShow] = useState(true);
    return <div><button onClick={() => setShow(false)}>Unmount first graph</button>
      {show && <section aria-label="Removable graph"><CartesianGraph onBoardReady={() => () => { released++; }} /></section>}
      <section aria-label="Surviving graph"><CartesianGraph options={{boundingbox:[-10,10,10,-10]}} onBoardReady={board => { surviving = board; }} /></section>
    </div>;
  }
  render(<Example />);
  await expect.poll(() => !!surviving).toBe(true);
  await expect.element(page.getByRole("region",{name:"Removable graph"}).locator("[data-engine=jsxgraph] > svg")).toBeVisible();
  const original = surviving;
  await page.getByRole("button",{name:"Unmount first graph"}).click();
  await expect.element(page.getByRole("region",{name:"Removable graph"})).not.toBeInTheDocument();
  await expect.poll(() => released).toBeGreaterThan(0);
  expect(surviving).toBe(original);
  await page.getByRole("region",{name:"Surviving graph"}).getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => surviving?.getBoundingBox()[0]).toBeCloseTo(-8);
});

test("toolbar supports selected native actions and custom graph operations", async () => {
  render(<CartesianGraph values={sidebarValues} options={{boundingbox:[-5,5,5,-5]}} toolbar={{actions:[
    "zoom-in",
    {id:"hide",label:"Hide linear",active: graph => graph.hiddenIds.includes("a"),
      onClick: graph => graph.setVisible("a", graph.hiddenIds.includes("a"))},
    {id:"restore",label:"Restore all",disabled: graph => !graph.hiddenIds.length,
      onClick: graph => graph.reset({visibility:true})},
  ]}} />);
  const toolbar = page.getByRole("group",{name:"Graph navigation"});
  await expect.element(toolbar.getByRole("button",{name:"Zoom in",exact:true})).toBeVisible();
  await expect.element(page.getByRole("button",{name:"Fullscreen",exact:true})).not.toBeInTheDocument();
  await expect.element(toolbar.getByRole("button",{name:"Reset view",exact:true})).not.toBeInTheDocument();
  await expect.element(toolbar.getByRole("button",{name:"Restore all"})).toBeDisabled();
  await toolbar.getByRole("button",{name:"Hide linear"}).click();
  await expect.element(page.getByRole("button",{name:"Linear function",exact:true})).toHaveAttribute("aria-pressed","false");
  await expect.element(toolbar.getByRole("button",{name:"Hide linear"})).toHaveAttribute("aria-pressed","true");
  await toolbar.getByRole("button",{name:"Restore all"}).click();
  await expect.element(page.getByRole("button",{name:"Linear function",exact:true})).toHaveAttribute("aria-pressed","true");
});

test("toolbar can be empty and default actions are deduplicated", async () => {
  render(<div>
    <section aria-label="Empty toolbar"><CartesianGraph toolbar={{actions:[]}} /></section>
    <section aria-label="Default toolbar"><CartesianGraph toolbar={{actions:["default","zoom-in","reset"]}} /></section>
  </div>);
  await expect.element(page.getByRole("region",{name:"Empty toolbar"}).getByRole("group",{name:"Graph navigation"})).not.toBeInTheDocument();
  await expect.element(page.getByRole("region",{name:"Default toolbar"}).getByRole("button",{name:"Zoom in",exact:true})).toHaveLength(1);
});

test("controlled viewport synchronizes two graphs through their parent", async () => {
  let first: GraphBoard | undefined;
  let second: GraphBoard | undefined;
  function Example() {
    const [viewport,setViewport] = useState<[number,number,number,number]>([-5,5,5,-5]);
    return <div>
      <section aria-label="Linked first"><CartesianGraph viewport={viewport} onViewportChange={setViewport} options={{boundingbox:[-5,5,5,-5]}} onBoardReady={board => { first = board; }} /></section>
      <section aria-label="Linked second"><CartesianGraph viewport={viewport} onViewportChange={setViewport} options={{boundingbox:[-5,5,5,-5]}} onBoardReady={board => { second = board; }} /></section>
    </div>;
  }
  render(<Example />);
  await expect.poll(() => !!first && !!second).toBe(true);
  await page.getByRole("region",{name:"Linked first"}).getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => first?.getBoundingBox()[0]).toBeCloseTo(-4);
  await expect.poll(() => second?.getBoundingBox()[0]).toBeCloseTo(-4);
  await page.getByRole("region",{name:"Linked second"}).getByRole("button",{name:"Reset view",exact:true}).click();
  await expect.poll(() => first?.getBoundingBox()[0]).toBeCloseTo(-5);
});

test("controlled visibility and selection are owned by the parent", async () => {
  function Example() {
    const [hiddenIds,setHiddenIds] = useState<string[]>([]);
    const [selectedId,setSelectedId] = useState<string|null>(null);
    return <CartesianGraph values={sidebarValues} hiddenIds={hiddenIds} onHiddenIdsChange={setHiddenIds}
      selectedId={selectedId} onSelectedIdChange={setSelectedId}>
      <output aria-label="Parent selection">{selectedId ?? "none"}</output>
    </CartesianGraph>;
  }
  render(<Example />);
  await page.getByRole("button",{name:"Select Linear function",exact:true}).click();
  await expect.element(page.getByLabelText("Parent selection")).toHaveTextContent("a");
  await page.getByRole("button",{name:"Linear function",exact:true}).click();
  await expect.element(page.getByLabelText("Parent selection")).toHaveTextContent("none");
});

test("controlled viewport remains authoritative when the parent rejects navigation", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph viewport={[-5,5,5,-5]} onBoardReady={native => { board = native; }} />);
  await expect.poll(() => !!board).toBe(true);
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-5);
});

test("native point retains its identity and moved coordinates when styling changes", async () => {
  let created = 0;
  let readX: (() => number) | undefined;
  function Example() {
    const [color,setColor] = useState("#2563eb");
    return <CartesianGraph>
      <GraphElement create={board => board.create("point",[2,3],{name:"P",strokeColor:color,fixed:false})}
        update={point => point.setAttribute({strokeColor:color})}
        onCreate={(element) => {
          created++;
          if (!Array.isArray(element) && "X" in element && typeof element.X === "function" && "moveTo" in element && typeof element.moveTo === "function") {
            element.moveTo([4,3]);
            readX = () => Number((element.X as () => number)());
          }
        }} />
      <button onClick={() => setColor("#16a34a")}>Change point color</button>
    </CartesianGraph>;
  }
  render(<Example />);
  await expect.poll(() => readX?.()).toBeCloseTo(4);
  const count = created;
  await page.getByRole("button",{name:"Change point color"}).click();
  expect(created).toBe(count);
  expect(readX?.()).toBeCloseTo(4);
});

test("native attribute updates preserve omitted properties and point identity", async () => {
  let created = 0;
  let readColor: (() => unknown) | undefined;
  function Example() {
    const [custom,setCustom] = useState(true);
    return <CartesianGraph>
      <GraphElement create={board => board.create("point",[2,3],{strokeColor:"#123456"})}
        update={point => point.setAttribute(custom ? {strokeColor:"#123456"} : {size:6})}
        onCreate={element => {
          created++;
          if (!Array.isArray(element) && "getAttribute" in element && typeof element.getAttribute === "function") readColor = () => (element as {getAttribute:(key:string)=>unknown}).getAttribute("strokecolor");
        }} />
      <button onClick={() => setCustom(false)}>Change point size</button>
    </CartesianGraph>;
  }
  render(<Example />);
  await expect.poll(() => readColor?.()).toBe("#123456");
  const count = created;
  await page.getByRole("button",{name:"Change point size"}).click();
  expect(readColor?.()).toBe("#123456");
  expect(created).toBe(count);
});

test("composed sidebar rows inherit configuration and control the shared graph", async () => {
  render(<CartesianGraph values={sidebarValues}
    sidebar={{header:"Custom functions",actions:[],footer:graph => <output aria-label="Selected expression">{graph.selectedId ?? "none"}</output>}}
    renderSidebar={() => <><GraphSidebarRow id="b" /><GraphSidebarRow id="a" /></>} />);
  await expect.element(page.getByText("Custom functions",{exact:true})).toBeVisible();
  await expect.element(page.getByRole("button",{name:"Linear function",exact:true})).not.toBeInTheDocument();
  await page.getByRole("button",{name:"Select Linear function",exact:true}).click();
  await expect.element(page.getByLabelText("Selected expression")).toHaveTextContent("a");
});

test("controlled point coordinates update without replacing the native point", async () => {
  let created = 0;
  let read: (() => number[]) | undefined;
  function Example() {
    const [position,setPosition] = useState<[number,number]>([2,3]);
    return <CartesianGraph options={{boundingbox:[-5,5,5,-5]}}>
      <GraphPoint position={position} onPositionChange={setPosition} onCreate={point => { created++; read = () => [point.X(),point.Y()]; }} />
      <button onClick={() => setPosition([-2,1])}>Move point</button>
    </CartesianGraph>;
  }
  render(<Example />);
  await expect.poll(() => read?.()).toEqual([2,3]);
  const count = created;
  await page.getByRole("button",{name:"Move point"}).click();
  await expect.poll(() => read?.()).toEqual([-2,1]);
  expect(created).toBe(count);
});

test("native event subscriptions use React state and clean up on removal", async () => {
  const calls: number[] = [];
  let emit: (() => void) | undefined;
  let cleaned = false;
  function Example() {
    const [version,setVersion] = useState(1);
    const latest = useRef(version);
    latest.current = version;
    return <CartesianGraph>
      {version !== 0 && <GraphElement create={board => board.create("point",[2,3])}
        onCreate={point => {
          let colorIndex = 0;
          const handler = () => calls.push(latest.current);
          point.on("attribute:strokecolor",handler);
          emit = () => point.setAttribute({strokeColor:"#"+(++colorIndex).toString(16).padStart(6,"0")});
          return () => { point.off("attribute:strokecolor",handler); cleaned = true; };
        }} />}
      <button onClick={() => setVersion(2)}>Replace handler</button>
      <button onClick={() => setVersion(0)}>Remove handler</button>
    </CartesianGraph>;
  }
  render(<Example />);
  await expect.poll(() => !!emit).toBe(true);
  emit?.();
  expect(calls).toEqual([1]);
  await page.getByRole("button",{name:"Replace handler"}).click();
  emit?.();
  expect(calls).toEqual([1,2]);
  await page.getByRole("button",{name:"Remove handler"}).click();
  await expect.poll(() => cleaned).toBe(true);
});

test("native board options create and configure axes without wrapper aliases", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph options={{boundingbox:[-3,4,7,-2],axis:false,grid:false,pan:{enabled:false},zoom:{wheel:false}}}
    onBoardReady={native => { board = native; }} />);
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-3);
  expect(board?.attr.pan.enabled).toBe(false);
  expect(board?.grids.length).toBe(0);
});

test("toolbar zoom delegates to native configured zoom factors", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph options={{boundingbox:[-6,6,6,-6],zoom:{factorX:2,factorY:3}}}
    onBoardReady={native => { board = native; }} />);
  await expect.poll(() => !!board).toBe(true);
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-3);
  expect(board?.getBoundingBox()[1]).toBeCloseTo(2);
  await page.getByRole("button",{name:"Zoom out",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-6);
});

function nativePoint(board: GraphBoard | undefined,x:number,y:number) {
  return board?.objectsList.find(object => object.elType === "point" &&
    "X" in object && typeof object.X === "function" && object.X() === x &&
    "Y" in object && typeof object.Y === "function" && object.Y() === y);
}

test("expression endpoints and integer samples are native JSXGraph points", async () => {
  let board: GraphBoard | undefined;
  const values: GraphValue[] = [
    {id:"open",label:"Open",color:"#2563eb",expression:"x",domain:[1,3],openStart:true},
    {id:"integer",label:"Integer",color:"#16a34a",expression:"x^2",domain:[1,2],integerOnly:true},
  ];
  render(<CartesianGraph values={values} options={{boundingbox:[0,6,6,0]}} onBoardReady={native => { board = native; }} />);
  await expect.poll(() => nativePoint(board,1,1)).toBeDefined();
  await expect.poll(() => nativePoint(board,2,4)).toBeDefined();
  await page.getByRole("button",{name:"Integer",exact:true}).click();
  await expect.poll(() => nativePoint(board,2,4)).toBeUndefined();
  expect(nativePoint(board,1,1)).toBeDefined();
});

test("native factory infers the JSXGraph element and preserves it across controlled updates", async () => {
  let created = 0;
  let read: (() => number) | undefined;
  function Example() {
    const [radius,setRadius] = useState(2);
    return <CartesianGraph>
      <GraphElement create={board => board.create("circle",[[0,0],2],{strokeColor:"#2563eb"})}
        onCreate={circle => { created++; read = () => circle.Radius(); }}
        update={circle => { circle.setRadius(radius); }} />
      <button onClick={() => setRadius(4)}>Change radius</button>
    </CartesianGraph>;
  }
  render(<Example />);
  await expect.poll(() => read?.()).toBeCloseTo(2);
  const count = created;
  await page.getByRole("button",{name:"Change radius"}).click();
  await expect.poll(() => read?.()).toBeCloseTo(4);
  expect(created).toBe(count);
});

test("native functiongraph receives its mathematical domain, independent of the viewport", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph values={[{id:"bounded",label:"Bounded",color:"#2563eb",expression:"x",domain:[2,4]}]}
    options={{boundingbox:[-5,5,5,-5]}} onBoardReady={native => { board = native; }} />);
  const curve = () => (board?.objectsList as {elType?:string;minX?:()=>number;maxX?:()=>number}[] | undefined)?.find(object => object.elType === "curve" && object.minX?.() === 2);
  await expect.poll(() => curve()?.minX?.()).toBe(2);
  expect(curve()?.maxX?.()).toBe(4);
  board?.setBoundingBox([10,5,20,-5]);
  expect(curve()?.minX?.()).toBe(2);
  expect(curve()?.maxX?.()).toBe(4);
});

test("native container resize preserves the navigated viewport", async () => {
  let board: GraphBoard | undefined;
  function Example() {
    const [width,setWidth] = useState(700);
    return <div style={{width}}>
      <CartesianGraph options={{boundingbox:[-5,5,5,-5]}} onBoardReady={native => { board = native; }} />
      <button onClick={() => setWidth(560)}>Resize graph</button>
    </div>;
  }
  render(<Example />);
  await expect.poll(() => !!board).toBe(true);
  board?.setBoundingBox([1,7,9,-1]);
  const before = board?.canvasWidth ?? 0;
  await page.getByRole("button",{name:"Resize graph"}).click();
  await expect.poll(() => board?.canvasWidth).not.toBe(before);
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(1);
  expect(board?.getBoundingBox()[2]).toBeCloseTo(9);
});

test("optional toolbar navigation delegates to native board operations", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph options={{boundingbox:[-5,5,5,-5]}} onBoardReady={native => {board=native;}}
    toolbar={{actions:["pan-left","pan-right","pan-up","pan-down","zoom-100","fit-points","clear-traces","screenshot"]}} />);
  await expect.poll(() => !!board).toBe(true);
  await page.getByRole("button",{name:"Pan left",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-6);
  await page.getByRole("button",{name:"Pan right",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-5);
  await page.getByRole("button",{name:"Pan up",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[1]).toBeCloseTo(6);
  await page.getByRole("button",{name:"Pan down",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[1]).toBeCloseTo(5);
  await page.getByRole("button",{name:"Zoom to 100%",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-5);
  await expect.element(page.getByRole("button",{name:"Fit visible points",exact:true})).toBeEnabled();
  await expect.element(page.getByRole("button",{name:"Clear traces",exact:true})).toBeEnabled();
  await expect.element(page.getByRole("button",{name:"Screenshot",exact:true})).toBeEnabled();
});

test("toolbar can move, minimize and restore its actions", async () => {
  render(<CartesianGraph toolbar={{position:"top-left",actions:["zoom-in","zoom-out"]}} />);
  const toolbar = page.getByRole("group",{name:"Graph navigation"});
  const move = toolbar.getByRole("button",{name:"Move toolbar"});
  await expect.element(toolbar.getByRole("button",{name:"Zoom in"})).toBeVisible();
  await move.click();
  await userEvent.keyboard("{ArrowRight}{ArrowDown}");
  await expect.element(toolbar).toHaveAttribute("style",expect.stringContaining("--_cg-controls-x: 0.1"));
  await toolbar.getByRole("button",{name:"Minimize toolbar"}).click();
  await expect.element(toolbar.getByRole("button",{name:"Zoom in"})).not.toBeInTheDocument();
  await toolbar.getByRole("button",{name:"Show toolbar"}).click();
  await expect.element(toolbar.getByRole("button",{name:"Zoom in"})).toBeVisible();
  await expect.element(toolbar).toHaveAttribute("style",expect.stringContaining("--_cg-controls-x: 0.1"));
});

test("toolbar preserves native zoom configuration changed by consumers", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph options={{boundingbox:[-5,5,5,-5]}} onBoardReady={native => {
    board=native;
    native.setAttribute({zoom:{factorX:2,factorY:1.5}});
  }} />);
  await expect.poll(() => !!board).toBe(true);
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-2.5);
  await expect.poll(() => board?.getBoundingBox()[1]).toBeCloseTo(5/1.5);
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-1.25);
  await expect.poll(() => board?.getBoundingBox()[1]).toBeCloseTo(5/1.5/1.5);
});

test("toolbar width can be resized and restored after minimizing", async () => {
  render(<CartesianGraph toolbar={{defaultWidth:220}} />);
  const toolbar = page.getByRole("group",{name:"Graph navigation"});
  await expect.element(toolbar).toHaveAttribute("style",expect.stringContaining("width: 220px"));
  await toolbar.getByRole("button",{name:"Resize toolbar"}).click();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(toolbar).toHaveAttribute("style",expect.stringContaining("width: 196px"));
  await toolbar.getByRole("button",{name:"Minimize toolbar"}).click();
  await toolbar.getByRole("button",{name:"Show toolbar"}).click();
  await expect.element(toolbar).toHaveAttribute("style",expect.stringContaining("width: 196px"));
  await toolbar.getByRole("button",{name:"Resize toolbar"}).click();
  await userEvent.keyboard("{Home}");
  await expect.element(toolbar).toHaveAttribute("style",expect.stringContaining("width: 220px"));
});

test("narrow toolbar wraps actions without clipping or scrolling", async () => {
  render(<CartesianGraph toolbar={{defaultWidth:190}} />);
  const toolbar = page.getByRole("group",{name:"Graph navigation"});
  await expect.element(toolbar.getByRole("button",{name:"Reset view",exact:true})).toBeVisible();
  const group = toolbar.element();
  const actions = group.querySelector(".cartesian-graph-controls-actions")!;
  const buttons = Array.from(actions.querySelectorAll("button"));
  expect(buttons).toHaveLength(11);
  expect(actions.scrollWidth).toBeLessThanOrEqual(actions.clientWidth);
  expect(new Set(buttons.map(button => Math.round(button.getBoundingClientRect().top))).size).toBeGreaterThan(1);
  const bounds = group.getBoundingClientRect();
  for (const button of buttons) {
    const rect = button.getBoundingClientRect();
    expect(rect.left).toBeGreaterThanOrEqual(bounds.left);
    expect(rect.right).toBeLessThanOrEqual(bounds.right);
    expect(rect.bottom).toBeLessThanOrEqual(bounds.bottom);
  }
});

test("native options retain consumer-owned axis styling", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph toolbar={false} options={{axis:true,grid:false,boundingbox:[-3,4,7,-2],showNavigation:false,resize:{enabled:false,throttle:0},defaultAxes:{x:{strokeColor:"#123456"}}}}
    onBoardReady={native => {board=native;}} />);
  await expect.poll(() => board?.getBoundingBox()[0]).toBeCloseTo(-3);
  expect(board?.grids.length).toBe(0);
  const axis = (board?.defaultAxes as unknown as {x?: {getAttribute:(name:string)=>unknown;setAttribute:(attributes:object)=>void}}).x;
  expect(axis?.getAttribute("strokeColor")).toBe("#123456");
  axis?.setAttribute({strokeColor:"#654321"});
  expect(axis?.getAttribute("strokeColor")).toBe("#654321");
});

test("native options disable CartesianGraph axes and grid defaults", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph toolbar={false} options={{showNavigation:false,axis:false,grid:false}}
    onBoardReady={native => {board=native;}} />);
  await expect.poll(() => !!board).toBe(true);
  expect(board?.grids.length).toBe(0);
  expect((board?.defaultAxes as unknown as {x?:unknown} | undefined)?.x).toBeUndefined();
});

test("native theme and zoom settings can be supplied without a separate mode", async () => {
  let board: GraphBoard | undefined;
  render(<CartesianGraph options={{theme:"default",axis:false,grid:false,zoom:{factorX:2,factorY:1.5},boundingbox:[-6,6,6,-6]}}
    onBoardReady={native => {board=native;}} />);
  await expect.poll(() => !!board).toBe(true);
  board?.zoomIn();
  await expect.poll(() => board?.getBoundingBox()[2]).toBeCloseTo(3);
  expect(board?.getBoundingBox()[1]).toBeCloseTo(4);
});
