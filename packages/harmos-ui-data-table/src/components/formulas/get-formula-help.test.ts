import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../core/create-table";
import { type FormulaFunction } from "../../features/formulas/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { type DataTableProps } from "../../types/props";
import getFormulaHelp from "./get-formula-help";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  {
    functionName: "RATE",
    minArgs: 0,
    maxArgs: null,
    description: "Returns the price of a day.",
    apply: () => 1,
  },
  {
    functionName: "TOTAL",
    minArgs: 0,
    maxArgs: null,
    signature: "TOTAL(value)",
    apply: () => 1,
  },
];

function setup(props: Partial<DataTableProps> = {}) {
  const { table, start } = createTable({
    label: "Items",
    columns: [
      { field: "name" },
      { field: "price", headerName: "Unit cost" },
      { field: "rate_base" },
      { field: "unit price" },
      { field: "menu", type: "actions" },
      { field: "total", allowFormulas: true },
    ],
    rows: [],
    formulaFunctions: FUNCTIONS,
    ...props,
  });
  start();
  return table;
}

interface HelpOptions {
  /** The end of the text by default. */
  caret?: number;
  /** Null for the formula of a computed column. */
  cellField?: string | null;
  props?: Partial<DataTableProps>;
}

function getHelp(text: string, options: HelpOptions = {}) {
  const { caret = text.length, cellField = "total", props } = options;
  return getFormulaHelp(setup(props), text, caret, cellField);
}

function getNames(text: string, options?: HelpOptions) {
  return getHelp(text, options)?.suggestions.map(({ name }) => name);
}

describe("the suggestions for a word", () => {
  it("puts the names that start with the word first", () => {
    expect(getNames("=r")).toEqual([
      "rate_base",
      "RATE",
      "REF",
      "RANGE_REF",
      "price",
      "unit price",
      "FORMATTED",
      "TRUE",
    ]);
  });

  it("finds a column by its title and a function by its description", () => {
    expect(getHelp("=cost")?.suggestions).toEqual([
      { name: "price", insert: "price", detail: "Unit cost" },
    ]);
    expect(getHelp("=1+day")?.suggestions).toEqual([
      {
        name: "RATE",
        insert: "RATE(",
        detail: "Returns the price of a day.",
      },
    ]);
  });

  it("writes FIELD around a name with a space", () => {
    expect(getHelp("=unit")?.suggestions[0]).toEqual({
      name: "unit price",
      insert: 'FIELD("unit price")',
      detail: null,
    });
  });

  it("leaves out the field of the cell itself", () => {
    expect(getNames("=tot")).toEqual(["TOTAL"]);
    expect(getNames("=tot", { cellField: null })).toEqual(["total", "TOTAL"]);
  });

  it("offers a reference to another row only for a cell", () => {
    expect(getNames("=ref")).toEqual(["REF", "RANGE_REF"]);
    expect(getNames("=ref", { cellField: null })).toEqual([]);
  });

  it("offers the letter of a column only with the A1 notation", () => {
    const props = { formulaA1Notation: true };

    expect(getHelp("=B", { props })?.suggestions).toEqual([
      { name: "B", insert: "B", detail: "Unit cost", isPart: true },
      { name: "rate_base", insert: "rate_base", detail: null },
      // The letter of `rate_base`, which holds a "b".
      { name: "C", insert: "C", detail: "rate_base", isPart: true },
    ]);
    expect(getNames("=B", { props, cellField: null })).toEqual(["rate_base"]);
    expect(getNames("=B")).toEqual(["rate_base"]);
  });

  it("lists 20 names at most", () => {
    const columns = Array.from({ length: 25 }, (_, index) => ({
      field: `item_${index}`,
    }));

    expect(getNames("=item", { props: { columns } })).toEqual(
      columns.slice(0, 20).map(({ field }) => field),
    );
  });

  it("covers the whole word around the caret", () => {
    const help = getHelp("=1+pric*2", { caret: 5 });

    expect(help).toMatchObject({ start: 3, end: 7 });
    expect(help?.suggestions.map(({ name }) => name)).toEqual([
      "price",
      "unit price",
      "RATE",
    ]);
  });

  it.each<[string, string, number | undefined]>([
    ["a complete field", "=price", undefined],
    ["a complete constant", "=TRUE", undefined],
    ["an actions column", "=menu", undefined],
    ["the inside of a text", '="pri', undefined],
    ["the exponent of a number", "=1e", undefined],
    ["the name of a call", "=RAT(1)", 4],
    ["no word", "=1+", undefined],
  ])("are none for %s", (_case, text, caret) => {
    expect(getNames(text, { caret })).toEqual([]);
  });
});

describe("the signature", () => {
  it.each<[string, string | null]>([
    ["=TOTAL(", "TOTAL(value)"],
    ["=total(1,", "TOTAL(value)"],
    ["=TOTAL(RATE(", "RATE(…)"],
    ["=TOTAL(RATE(1)", "TOTAL(value)"],
    // The bracket without a name does not end the call around it.
    ["=TOTAL((1+2)", "TOTAL(value)"],
    ["=TOTAL(1)", null],
    ["=NOPE(", null],
    ["=price", null],
  ])("for %s is %s", (text, expected) => {
    expect(getHelp(text)?.signature).toBe(expected);
  });
});

describe("a text without help", () => {
  it.each<[string, string, number]>([
    ["is no formula", "price", 5],
    ["has the caret in front of the =", "=price", 0],
  ])("%s", (_case, text, caret) => {
    expect(getHelp(text, { caret })).toBeNull();
  });
});
