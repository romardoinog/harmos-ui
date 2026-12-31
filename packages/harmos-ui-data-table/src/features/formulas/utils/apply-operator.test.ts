import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type FormulaErrorCode } from "../types";
import loadFormulaRuntime from "./load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const ROW = {
  id: 1,
  name: "Apple",
  digits: "7",
  yes: true,
  no: false,
  none: null,
  amount: 2.5,
  due: new Date(2026, 0, 15),
  noon: new Date(2026, 0, 15, 12, 0),
  early: new Date(2026, 0, 5, 9, 5),
};

/** Returns the result of a formula in a row that holds one value of each kind. */
function evaluate(formula: string) {
  const fields = Object.keys(ROW).filter((field) => field !== "id");
  const { table } = createTable({
    label: "Items",
    columns: [
      ...fields.map((field) => ({ field })),
      { field: "result", allowFormulas: true },
    ],
    rows: [{ ...ROW, result: formula }],
  });
  return table.api.getFormulaResult(1, "result")?.value;
}

function error(code: FormulaErrorCode) {
  return { kind: "error", code };
}

describe("the & operator", () => {
  it.each<[string, string]>([
    ['=yes&"/"&no', "TRUE/FALSE"],
    ['=none&"x"', "x"],
    ['=amount&"x"', "2.5x"],
    ['=due&""', "2026-01-15"],
    ['=early&""', "2026-01-05 09:05"],
  ])("joins the text of each kind of value in %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });
});

describe("a comparison", () => {
  it.each<[string, boolean]>([
    ["=1<2", true],
    ["=2<2", false],
    ["=3<=2", false],
    ["=2>1", true],
    ["=2>2", false],
    ["=2>=2", true],
    ["=1>=2", false],
    ["=1<>2", true],
    ["=2<>2", false],
  ])("evaluates %s to %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it.each<[string, boolean]>([
    ['=name="APPLE"', true],
    ['="a"<"B"', true],
    ["=due<noon", true],
    ["=due=46037", true],
    ["=yes>no", true],
    // Numbers come first, then texts, then booleans. No kind equals another one.
    ["=1000<name", true],
    ["=name<no", true],
    ["=digits=7", false],
    ["=yes=1", false],
    // An empty cell equals 0, an empty text and FALSE.
    ["=none=0", true],
    ['=none=""', true],
    ["=no=none", true],
    ["=none=none", true],
    ["=none<name", true],
  ])("orders the kinds of values in %s: %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });
});

describe("a calculation", () => {
  it.each<[string, number]>([
    ["=yes+1", 2],
    ["=no+1", 1],
    ["=none+1", 1],
    ["=digits*2", 14],
    ["=5/amount", 2],
    ["=noon-due", 0.5],
    ["=due*1", 46037],
  ])("reads each kind of value as a number in %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it.each<[string, Date]>([
    ["=due+1", new Date(2026, 0, 16)],
    ["=20+due", new Date(2026, 1, 4)],
    ["=due-15", new Date(2025, 11, 31)],
    ["=due+0.5", new Date(2026, 0, 15, 12)],
    ["=due-1.5", new Date(2026, 0, 13, 12)],
  ])("keeps the date in %s", (formula, expected) => {
    expect(evaluate(formula)).toEqual(expected);
  });

  it.each<[string, FormulaErrorCode]>([
    ["=name+1", "#VALUE!"],
    ["=1+name", "#VALUE!"],
    ["=due+name", "#VALUE!"],
    ["=1/none", "#DIV/0!"],
    ["=0^-1", "#DIV/0!"],
  ])("fails for %s with %s", (formula, code) => {
    expect(evaluate(formula)).toMatchObject(error(code));
  });
});
