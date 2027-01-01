import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import {
  type FormulaErrorCode,
  type FormulaFunction,
  type FormulaScalar,
} from "../types";
import { FORMULA_FUNCTIONS } from "./get-function-map";
import loadFormulaRuntime from "./load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

type OwnFunction = Pick<FormulaFunction, "apply"> & Partial<FormulaFunction>;

/** Returns the result of a formula that can call the function `OWN` of the app. */
function evaluate(formula: string, own: OwnFunction = { apply: () => null }) {
  const definition: FormulaFunction = {
    functionName: "OWN",
    minArgs: 0,
    maxArgs: 1,
    ...own,
  };
  const { table } = createTable({
    label: "Items",
    columns: [
      { field: "name" },
      { field: "amount", type: "number" },
      { field: "share", allowFormulas: true },
      { field: "result", allowFormulas: true },
    ],
    rows: [
      { id: 1, name: "Ana", amount: 3, share: "=1/0", result: formula },
      { id: 2, name: "Ben", amount: 4, share: "=1/2" },
    ],
    formulaFunctions: [...FORMULA_FUNCTIONS, definition],
  });
  return table.api.getFormulaResult(1, "result")?.value;
}

function error(code: FormulaErrorCode, message?: string) {
  return message == null
    ? { kind: "error", code }
    : { kind: "error", code, message };
}

/** Counts the errors of its range, and gives 0 if it gets none. */
const countErrors: FormulaFunction["apply"] = ([range]) => {
  if (range === null || typeof range !== "object") return 0;
  if (!("kind" in range) || range.kind !== "range") return 0;
  return range.values.filter(
    (value) => value !== null && typeof value === "object" && "kind" in value,
  ).length;
};

describe("a function of the app", () => {
  it.each<[string, unknown]>([
    ["an error", new Error("The rate is missing.")],
    ["a text", "The rate is missing."],
  ])("gives #ERROR! with the reason if it throws %s", (_kind, thrown) => {
    const own = {
      apply: () => {
        throw thrown;
      },
    };

    expect(evaluate("=OWN()+1", own)).toEqual(
      error("#ERROR!", "The rate is missing."),
    );
  });

  it("gives #VALUE! if its result is no finite number", () => {
    expect(evaluate("=OWN()", { apply: () => Number.NaN })).toMatchObject(
      error("#VALUE!"),
    );
  });

  it("gets no range without `acceptsRanges`", () => {
    expect(
      evaluate('=OWN(COLUMN_VALUES("amount"))', { apply: () => 1 }),
    ).toEqual({
      ...error("#VALUE!", "OWN does not take a range."),
      reason: { name: "noRangeArgument", functionName: "OWN" },
    });
  });

  it.each<[boolean, unknown]>([
    [true, 1],
    [false, expect.objectContaining(error("#DIV/0!"))],
  ])(
    "gets a range with an error only with `acceptsErrors` %s",
    (acceptsErrors, expected) => {
      const own = { apply: countErrors, acceptsRanges: true, acceptsErrors };

      expect(evaluate('=OWN(COLUMN_VALUES("share"))', own)).toEqual(expected);
    },
  );
});

describe("a sign in front of a value", () => {
  it.each<[string, FormulaScalar]>([
    ["=-amount", -3],
    ["=--amount", 3],
    ["=-TRUE", -1],
    ['=-"2"', -2],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it("is 0 and not -0 for an empty value", () => {
    // `toBe` tells 0 from -0.
    expect(evaluate("=-OWN()")).toBe(0);
  });

  it.each<[string, FormulaErrorCode]>([
    ["=-name", "#VALUE!"],
    ["=-share", "#DIV/0!"],
  ])("fails for %s with %s", (formula, code) => {
    expect(evaluate(formula)).toMatchObject(error(code));
  });
});

describe("an error inside of a formula", () => {
  it.each<[string, FormulaErrorCode]>([
    ["=1+share", "#DIV/0!"],
    ['=share+"x"*1', "#DIV/0!"],
    ['="x"*1+share', "#VALUE!"],
    ["=ABS(share)", "#DIV/0!"],
    ["=IF(share,1,2)", "#DIV/0!"],
    ['=COLUMN_VALUES("amount")+1', "#VALUE!"],
  ])("ends the calculation: %s gives %s", (formula, code) => {
    expect(evaluate(formula)).toMatchObject(error(code));
  });

  it("does not count in a branch that IF leaves out", () => {
    expect(evaluate("=IF(amount>2,amount,share)")).toBe(3);
  });

  it("lets an inner IFERROR replace the error of a fallback", () => {
    expect(evaluate("=IFERROR(-name,IFERROR(share,7))")).toBe(7);
  });
});

describe("a long formula", () => {
  it("adds up thousands of parts", () => {
    expect(evaluate(`=1${"+1".repeat(9_999)}`)).toBe(10_000);
  });
});
