import { beforeAll, describe, expect, it } from "vitest";

import previewFormula from "../../../components/formulas/preview-formula";
import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type ComputedColumn } from "../../computed-columns/types";
import {
  type FormulaErrorCode,
  type FormulaErrorReason,
  type FormulaFunction,
} from "../types";
import loadFormulaRuntime from "../utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** A table of one row without a column `price`. */
function setup(formula: string, props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "Items",
    columns: [{ field: "name" }, { field: "result", allowFormulas: true }],
    rows: [{ id: 1, name: "Apple", result: formula }],
    ...props,
  });
  return { ...controller, api: controller.table.api };
}

/** Returns the result of a formula in the cell `result`. */
function evaluate(formula: string, props?: Partial<DataTableProps>) {
  return setup(formula, props).api.getFormulaResult(1, "result")?.value;
}

/** Returns the preview of a draft for the cell `result`. */
function preview(text: string) {
  const { table, start } = setup("");
  start();
  return previewFormula(table, text, { id: 1, field: "result" });
}

/** Returns the issues of a computed column `margin`, or of another field. */
async function validate(definition: Partial<ComputedColumn>) {
  const { api } = setup("");
  const { issues } = await api.validateComputedColumn({
    field: "margin",
    headerName: "Margin",
    formula: "=1",
    type: "number",
    ...definition,
  });
  return issues;
}

/** An error with this code, and a reason with one of these names. */
function errorNamed(code: FormulaErrorCode, name: RegExp) {
  return expect.objectContaining({
    code,
    reason: expect.objectContaining({ name: expect.stringMatching(name) }),
  });
}

const ANY_NAME = /.+/;
const CYCLE_NAME = /^(ownCell|readsItself)$/;

describe("the reason of a built-in error in a cell", () => {
  it.each<[string, FormulaErrorCode, FormulaErrorReason]>([
    ["=1/0", "#DIV/0!", { name: "divideByZero" }],
    ["=NOPE(1)", "#NAME?", { name: "noFunction", functionName: "NOPE" }],
    ['="a"+1', "#VALUE!", { name: "notNumber", value: "a" }],
    ["=price", "#REF!", { name: "noColumn", field: "price" }],
  ])("tells why %s gives %s", (formula, code, reason) => {
    expect(evaluate(formula)).toEqual(
      expect.objectContaining({ kind: "error", code, reason }),
    );
  });

  it("names the syntax mistake of =(1", () => {
    expect(evaluate("=(1")).toEqual(errorNamed("#ERROR!", ANY_NAME));
  });

  it("names the cycle of a formula that reads its own cell", () => {
    expect(evaluate("=result")).toEqual(errorNamed("#CYCLE!", CYCLE_NAME));
  });
});

describe("the reason of a built-in error in a draft", () => {
  it("holds the field of a missing column", () => {
    expect(preview("=price")).toEqual(
      expect.objectContaining({
        code: "#REF!",
        reason: { name: "noColumn", field: "price" },
      }),
    );
  });

  it("names the cycle of a draft that reads its own cell", () => {
    expect(preview("=result")).toEqual(errorNamed("#CYCLE!", CYCLE_NAME));
  });
});

describe("the reason of a computed column issue", () => {
  it.each<[string, FormulaErrorCode, FormulaErrorReason]>([
    ["=NOPE(1)", "#NAME?", { name: "noFunction", functionName: "NOPE" }],
    ["=price", "#REF!", { name: "noColumn", field: "price" }],
  ])("tells why %s gives %s", async (formula, code, reason) => {
    expect(await validate({ formula })).toContainEqual(
      expect.objectContaining({ code, reason }),
    );
  });

  it("names the cycle of a column that reads itself", async () => {
    const issues = await validate({ formula: "=margin" });
    const cycles = issues.filter((issue) => issue.code === "#CYCLE!");

    expect(cycles).not.toHaveLength(0);
    for (const issue of cycles) {
      expect(issue).toEqual(errorNamed("#CYCLE!", CYCLE_NAME));
    }
  });

  it("holds the field that a column of the app has", async () => {
    expect(await validate({ field: "name" })).toContainEqual(
      expect.objectContaining({
        code: "field",
        reason: { name: "fieldTaken", field: "name" },
      }),
    );
  });
});

describe("the error of a function of the app", () => {
  it("keeps the text of the app and gets no reason", () => {
    const rate: FormulaFunction = {
      functionName: "RATE",
      minArgs: 0,
      maxArgs: 0,
      apply: () => {
        throw new Error("No rate");
      },
    };

    // `toEqual` fails if `reason` has a value.
    expect(evaluate("=RATE()", { formulaFunctions: [rate] })).toEqual({
      kind: "error",
      code: "#ERROR!",
      message: "No rate",
    });
  });
});
