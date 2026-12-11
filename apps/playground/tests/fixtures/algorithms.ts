import type { MatrixOptions } from "../../src/components/DesignSimulator/MatrixDecisions.ts";
import type { MemoOptions } from "../../src/components/DesignSimulator/MemoDecisions.ts";
import { minimumCostGrid } from "./grids.js";

export const houseValues = [2, 7, 9, 3, 1] as const;
export const houseCases = [houseValues, [2, 1, 1, 2], [], [5]] as const;
export const coinValues = [1, 3, 4] as const;
export const impossibleCoins = [2, 4] as const;
export const subsetValues = [1, 2, 3] as const;
export const knapsackItems = [{name:"A",weight:10,value:60},{name:"B",weight:20,value:100},{name:"C",weight:30,value:120}] as const;
export const matrixStrategies = ["full","rows","array"] as const;
export const matrixDefaults: MatrixOptions = {mode:"paths",strategy:"full",rows:3,columns:4,grid:minimumCostGrid,first:"abcde",second:"ace"};
export const memoDefaults: MemoOptions = {mode:"fibonacci",n:6,values:houseValues,memo:true};
