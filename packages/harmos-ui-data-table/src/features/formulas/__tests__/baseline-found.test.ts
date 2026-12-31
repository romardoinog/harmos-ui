import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import loadFormulaRuntime from "../utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** Computes a formula in a row whose `due` is 31 January 2026. */
function evaluate(formula: string) {
  const { table } = createTable({
    label: "Tasks",
    columns: [
      { field: "due", type: "date" },
      { field: "result", type: "date", allowFormulas: true },
    ],
    rows: [{ id: 1, due: new Date(2026, 0, 31), result: formula }],
  });
  return table.api.getFormulaResult(1, "result")?.value;
}

describe("a date plus a number of days", () => {
  it("is #VALUE! if no date is that far away", () => {
    expect(evaluate("=due+1000000000")).toMatchObject({
      kind: "error",
      code: "#VALUE!",
    });
  });

  it("is a later date", () => {
    expect(evaluate("=due+1")).toEqual(new Date(2026, 1, 1));
  });
});
