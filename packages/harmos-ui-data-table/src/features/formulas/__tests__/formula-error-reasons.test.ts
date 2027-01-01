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

/** The columns of `setup` and an empty column `note`. */
const WITH_NOTE: Partial<DataTableProps> = {
  columns: [
    { field: "name" },
    { field: "note" },
    { field: "result", allowFormulas: true },
  ],
};

const WITH_A1: Partial<DataTableProps> = { formulaA1Notation: true };

/** Properties that replace the functions of the table with one function `OWN`. */
function withOwn(apply: FormulaFunction["apply"]): Partial<DataTableProps> {
  const own: FormulaFunction = {
    functionName: "OWN",
    minArgs: 0,
    maxArgs: 0,
    apply,
  };
  return { formulaFunctions: [own] };
}

interface CellCase {
  title: string;
  formula: string;
  props?: Partial<DataTableProps>;
  code: FormulaErrorCode;
  message: string;
  reason: FormulaErrorReason;
}

const CELL_CASES: ReadonlyArray<CellCase> = [
  {
    title: "a column position outside of the table",
    formula: "=SUM(Z:Z)",
    props: WITH_A1,
    code: "#REF!",
    message: "There is no column at this position.",
    reason: { name: "noColumnAt" },
  },
  {
    title: "a missing row",
    formula: '=REF(COLUMN("name"),ROW(99))',
    code: "#REF!",
    message: "There is no row 99.",
    reason: { name: "noRow", id: 99 },
  },
  {
    title: "its own cell",
    formula: "=result",
    code: "#CYCLE!",
    message: "The formula reads its own cell.",
    reason: { name: "ownCell" },
  },
  {
    title: "a lost reference",
    formula: "=#REF!",
    code: "#REF!",
    message: "The formula lost a reference.",
    reason: { name: "lostReference" },
  },
  {
    title: "a text without a closing quote",
    formula: '="a',
    code: "#ERROR!",
    message: "A text has no closing quote.",
    reason: { name: "openQuote" },
  },
  {
    title: "a range of two whole columns",
    formula: "=SUM(B:C)",
    props: WITH_A1,
    code: "#ERROR!",
    message: "B:C covers more than one column.",
    reason: { name: "manyColumns", text: "B:C" },
  },
  {
    title: "an unknown character",
    formula: "=§",
    code: "#ERROR!",
    message: 'The formula does not know "§".',
    reason: { name: "unknownCharacter", character: "§" },
  },
  {
    title: "an end after an operator",
    formula: "=1+",
    code: "#ERROR!",
    message: "The formula is not complete.",
    reason: { name: "incomplete" },
  },
  {
    title: "a second value without an operator",
    formula: "=1 2",
    code: "#ERROR!",
    message: "The formula has a mistake at character 4.",
    reason: { name: "mistakeAt", position: 4 },
  },
  {
    title: "FORMATTED of a column",
    formula: '=FORMATTED(COLUMN_VALUES("name"))',
    code: "#ERROR!",
    message: "FORMATTED needs a reference to one cell.",
    reason: { name: "formattedNeedsCell" },
  },
  {
    title: "too many levels",
    formula: `=${"-".repeat(300)}1`,
    code: "#ERROR!",
    message: "The formula has too many levels.",
    reason: { name: "tooManyLevels" },
  },
  {
    title: "a wrong number of arguments",
    formula: "=ROUND()",
    code: "#VALUE!",
    message: "ROUND has a wrong number of arguments.",
    reason: { name: "wrongArgumentCount", functionName: "ROUND" },
  },
  {
    title: "a range as a value",
    formula: '=COLUMN_VALUES("name")',
    code: "#VALUE!",
    message: "A range only fits in a function that takes one, for example SUM.",
    reason: { name: "rangeAsValue" },
  },
  {
    title: "a text as TRUE or FALSE",
    formula: '=NOT("abc")',
    code: "#VALUE!",
    message: '"abc" is not TRUE or FALSE.',
    reason: { name: "notBoolean", value: "abc" },
  },
  {
    title: "a result that is no number",
    formula: "=OWN()",
    props: withOwn(() => Number.NaN),
    code: "#VALUE!",
    message: "The result is not a number.",
    reason: { name: "resultNotNumber" },
  },
  {
    title: "a MOD by 0",
    formula: "=MOD(1,0)",
    code: "#DIV/0!",
    message: "The formula divides by 0.",
    reason: { name: "divideByZero" },
  },
  {
    title: "an average without a number",
    formula: "=AVERAGE(note)",
    props: WITH_NOTE,
    code: "#DIV/0!",
    message: "There is no number to average.",
    reason: { name: "noNumbers" },
  },
  {
    title: "a negative power of 0",
    formula: "=0^-1",
    code: "#DIV/0!",
    message: "0 has no negative power.",
    reason: { name: "zeroNegativePower" },
  },
  {
    title: "a negative count",
    formula: '=LEFT("abc",-1)',
    code: "#VALUE!",
    message: "The count is less than 0.",
    reason: { name: "negativeCount" },
  },
  {
    title: "a text that is too long",
    formula: '=OWN()&"a"',
    props: withOwn(() => "x".repeat(32_767)),
    code: "#VALUE!",
    message: "The text is longer than 32767 characters.",
    reason: { name: "textTooLong", max: 32767 },
  },
];

describe("the reason of each other built-in error", () => {
  it.each(CELL_CASES)(
    "is $reason.name for $title",
    ({ formula, props, code, message, reason }) => {
      expect(evaluate(formula, props)).toEqual({
        kind: "error",
        code,
        message,
        reason,
      });
    },
  );

  it("is readsItself for a valueGetter that asks for the cell that waits", () => {
    const asked: Array<unknown> = [];
    const { api } = setup("=loop", {
      columns: [
        { field: "name" },
        { field: "result", allowFormulas: true },
        {
          field: "loop",
          valueGetter: () => {
            const result = api.getFormulaResult(1, "result")?.value;
            asked.push(result);
            return 0;
          },
        },
      ],
    });

    api.getFormulaResult(1, "result");

    expect(asked).toContainEqual({
      kind: "error",
      code: "#CYCLE!",
      message: "The formula reads itself.",
      reason: { name: "readsItself" },
    });
  });

  it("is noRow for a draft that reads a missing row", () => {
    expect(preview('=REF(COLUMN("name"),ROW(99))')).toEqual(
      expect.objectContaining({
        code: "#REF!",
        reason: { name: "noRow", id: 99 },
      }),
    );
  });

  it.each<[string, Partial<ComputedColumn>, FormulaErrorReason]>([
    ["a formula without =", { formula: "1+1" }, { name: "noEqualsSign" }],
    [
      "a formula that reads another row",
      { formula: '=REF(COLUMN("name"),ROW(1))' },
      { name: "otherRow" },
    ],
    [
      "a formula that reads its column",
      { formula: "=margin" },
      {
        name: "readsItself",
      },
    ],
    [
      "a field that starts with a digit",
      { field: "1a" },
      {
        name: "fieldShape",
      },
    ],
  ])("tells the issue of %s", async (_case, definition, reason) => {
    expect(await validate(definition)).toContainEqual(
      expect.objectContaining({ reason }),
    );
  });

  it("is fieldIsCell for a field that names a cell in the A1 notation", async () => {
    const { api } = setup("", WITH_A1);

    const { issues } = await api.validateComputedColumn({
      field: "a1",
      headerName: "Margin",
      formula: "=1",
      type: "number",
    });

    expect(issues).toContainEqual(
      expect.objectContaining({
        code: "field",
        reason: { name: "fieldIsCell", field: "a1" },
      }),
    );
  });

  it.each<
    [string, Pick<ComputedColumn, "formula" | "type">, CellCase["reason"]]
  >([
    [
      "a result with another type than the column",
      { formula: "=1", type: "boolean" },
      { name: "resultNotType", type: "boolean" },
    ],
    [
      "a computed column that reads itself",
      { formula: "=margin", type: "number" },
      { name: "ownCell" },
    ],
  ])("is in the cell of %s", (_case, definition, reason) => {
    const margin = { field: "margin", headerName: "Margin", ...definition };
    const { api } = setup("", {
      initialState: { computedColumns: { model: [margin] } },
    });

    expect(api.getCellValue(1, "margin")).toEqual(
      expect.objectContaining({ kind: "error", reason }),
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
