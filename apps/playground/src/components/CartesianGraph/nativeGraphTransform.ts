import JXG from "jsxgraph";
import type { GraphBoard } from "./jsxGraphEngine.js";

/** Use JSXGraph's coordinate system for React overlays; no independent viewport math. */
export function nativeGraphTransform(board: GraphBoard) {
  const screen = (x: number, y: number) => new JXG.Coords(JXG.COORDS_BY_USER,[x,y],board,false).scrCoords;
  const user = (x: number, y: number) => new JXG.Coords(JXG.COORDS_BY_SCREEN,[x,y],board,false).usrCoords;
  return {
    px: (x:number) => screen(x,0)[1],
    py: (y:number) => screen(0,y)[2],
    x: (px:number) => user(px,0)[1],
    y: (py:number) => user(0,py)[2],
  };
}
