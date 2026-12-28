import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type FormulaErrorCode, type FormulaScalar } from "../types";
import loadFormulaRuntime from "./load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** Returns the result of a formula next to a cell with this value of the app. */
function evaluate(formula: string, value: unknown = null) {
  const { table } = createTable({
    label: "Items",
    columns: [
      { field: "cell", valueGetter: () => value },
      { field: "result", allowFormulas: true },
    ],
    rows: [{ id: 1, result: formula }],
  });
  return table.api.getFormulaResult(1, "result")?.value;
}

function error(code: FormulaErrorCode) {
  return { kind: "error", code };
}

describe("a value as a condition", () => {
  it.each<[unknown, boolean]>([
    [true, true],
    [false, false],
    [null, false],
    [0, false],
    [-0.5, true],
    ["true", true],
    [" False ", false],
  ])("reads %j as %s", (value, expected) => {
    expect(evaluate("=IF(cell,TRUE,FALSE)", value)).toBe(expected);
    expect(evaluate("=NOT(cell)", value)).toBe(!expected);
  });

  it.each(["yes", "1", ""])("does not read the text %j", (value) => {
    expect(evaluate("=IF(cell,1,2)", value)).toMatchObject({
      ...error("#VALUE!"),
      message: `"${value}" is not TRUE or FALSE.`,
    });
  });
});

describe("a value of the app in a formula", () => {
  it.each<[string, unknown, FormulaScalar]>([
    ["undefined", undefined, null],
    ["a bigint", 5n, 5],
    ["an array", [1, 2], "1,2"],
    ["an object", { toString: () => "Ana" }, "Ana"],
  ])("changes %s to a value that a formula knows", (_kind, value, expected) => {
    expect(evaluate("=cell", value)).toBe(expected);
  });

  it.each<[string, unknown, boolean]>([
    ["null", null, true],
    ["undefined", undefined, true],
    ["an empty text", "", true],
    ["a space", " ", false],
    ["0", 0, false],
    ["false", false, false],
  ])("ISBLANK of %s", (_kind, value, expected) => {
    expect(evaluate("=ISBLANK(cell)", value)).toBe(expected);
  });

  it.each<[string, string, unknown]>([
    ["=cell", "NaN", Number.NaN],
    ["=SUM(cell,1)", "Infinity", Number.POSITIVE_INFINITY],
    ["=cell*1", "an invalid date", new Date(Number.NaN)],
    ["=cell*1", "an empty text", ""],
  ])("gives #VALUE! for %s with %s", (formula, _kind, value) => {
    expect(evaluate(formula, value)).toMatchObject(error("#VALUE!"));
  });
});
