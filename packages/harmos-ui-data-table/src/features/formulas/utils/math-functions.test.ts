import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type FormulaErrorCode, type FormulaScalar } from "../types";
import loadFormulaRuntime from "./load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const EARLY = new Date(2026, 0, 15);
const LATE = new Date(2026, 5, 1);

/** `mixed` holds the numbers 5 and 3 next to a text with digits, a boolean and an empty cell. */
const ROWS = [
  { id: 1, amount: 4, mixed: 5, words: "x", due: LATE },
  { id: 2, amount: -2, mixed: "4", words: "y", due: EARLY },
  { id: 3, amount: 10, mixed: true, words: "z", due: null },
  { id: 4, amount: 0, mixed: null, words: "", due: null },
  { id: 5, amount: 3, mixed: 3, words: null, due: null },
];

/** Returns the result of a formula in the last row, whose `words` and `due` are empty. */
function evaluate(formula: string) {
  const { table } = createTable({
    label: "Items",
    columns: [
      { field: "amount", type: "number" },
      { field: "mixed" },
      { field: "words" },
      { field: "due", type: "date" },
      { field: "result", allowFormulas: true },
    ],
    rows: ROWS.map((row) => (row.id === 5 ? { ...row, result: formula } : row)),
  });
  return table.api.getFormulaResult(5, "result")?.value;
}

function error(code: FormulaErrorCode) {
  return { kind: "error", code };
}

describe("a function over a range", () => {
  it.each<[string, FormulaScalar]>([
    ["SUM", 8],
    ["AVERAGE", 4],
    ["MIN", 3],
    ["MAX", 5],
    ["COUNT", 2],
    ["COUNTA", 4],
  ])("%s leaves out what is no number", (functionName, expected) => {
    expect(evaluate(`=${functionName}(COLUMN_VALUES("mixed"))`)).toBe(expected);
  });

  it.each<[string, FormulaScalar]>([
    ["SUM", 0],
    ["MIN", 0],
    ["MAX", 0],
    ["COUNT", 0],
  ])("%s is %i without a number", (functionName, expected) => {
    expect(evaluate(`=${functionName}(COLUMN_VALUES("words"))`)).toBe(expected);
  });

  it("AVERAGE fails without a number", () => {
    expect(evaluate('=AVERAGE(COLUMN_VALUES("words"))')).toMatchObject(
      error("#DIV/0!"),
    );
  });

  it.each<[string, FormulaScalar]>([
    ['=MIN(COLUMN_VALUES("due"))', EARLY],
    ['=MAX(COLUMN_VALUES("due"))', LATE],
    ['=COUNT(COLUMN_VALUES("due"))', 2],
  ])("reads dates in %s", (formula, expected) => {
    expect(evaluate(formula)).toEqual(expected);
  });

  it("keeps the results of several functions over the same range apart", () => {
    const column = 'COLUMN_VALUES("amount")';

    expect(
      evaluate(`=SUM(${column})&"|"&MAX(${column})&"|"&MIN(${column})`),
    ).toBe("15|10|-2");
  });

  it("joins a range with other arguments", () => {
    expect(evaluate('=SUM(COLUMN_VALUES("amount"),100,amount)')).toBe(118);
  });
});

describe("a function over single values", () => {
  it.each<[string, number]>([
    ['=SUM("5",TRUE,2)', 8],
    ['=MAX("10",9)', 10],
    ["=MIN(4,TRUE)", 1],
    // An empty cell is no number here, so it does not change the average.
    ["=AVERAGE(due,4)", 4],
    ["=MIN(due,4)", 4],
    ["=COUNT(due,4)", 1],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it.each<[string, FormulaErrorCode]>([
    ['=SUM(1,"x")', "#VALUE!"],
    ['=AVERAGE("x")', "#VALUE!"],
    ['=MAX(1,"x")', "#VALUE!"],
    ["=AVERAGE(due)", "#DIV/0!"],
  ])("fails for %s with %s", (formula, code) => {
    expect(evaluate(formula)).toMatchObject(error(code));
  });
});

describe("a function of numbers", () => {
  it.each<[string, number]>([
    ["=ROUND(-2.5)", -3],
    ["=ROUND(1250,-2)", 1300],
    ["=ROUND(1234,-5)", 0],
    // A plain multiplication by 100 would give 1.
    ["=ROUND(1.005,2)", 1.01],
    ["=ROUND(2.55,1.9)", 2.6],
    ["=ROUND(due)", 0],
    ["=MOD(5.5,2)", 1.5],
    ["=MOD(-6,3)", 0],
    ['=ABS("-3")', 3],
    ["=POWER(2,-1)", 0.5],
    ["=POWER(9,0.5)", 3],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it.each<[string, FormulaErrorCode]>([
    ["=MOD(5,0)", "#DIV/0!"],
    ["=MOD(5,due)", "#DIV/0!"],
    ["=POWER(0,-1)", "#DIV/0!"],
    ['=ROUND("x",1)', "#VALUE!"],
    ['=ROUND(1,"x")', "#VALUE!"],
    ["=MOD(5)", "#VALUE!"],
    ["=ABS(1,2)", "#VALUE!"],
    ['=ABS(COLUMN_VALUES("amount"))', "#VALUE!"],
  ])("fails for %s with %s", (formula, code) => {
    expect(evaluate(formula)).toMatchObject(error(code));
  });
});
