import type { MatrixOptions } from "../../../src/components/DesignSimulator/MatrixDecisions.ts";
import type { MemoOptions } from "../../../src/components/DesignSimulator/MemoDecisions.ts";
import { minimumCostGrid } from "../../trees-and-graphs/grids/fixtures.js";

export const houseValues = [2, 7, 9, 3, 1] as const;
export const houseCases = [houseValues, [2, 1, 1, 2], [], [5]] as const;
export const coinValues = [1, 3, 4] as const;
export const impossibleCoins = [2, 4] as const;
export const matrixStrategies = ["full","rows","array"] as const;
export const matrixDefaults: MatrixOptions = {mode:"paths",strategy:"full",rows:3,columns:4,grid:minimumCostGrid,first:"abcde",second:"ace"};
export const memoDefaults: MemoOptions = {mode:"fibonacci",n:6,values:houseValues,memo:true};
