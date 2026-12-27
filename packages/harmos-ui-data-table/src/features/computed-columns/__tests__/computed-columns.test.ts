import { beforeAll, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";
import { type ComputedColumn, type ComputedColumnIssue } from "../types";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "price", type: "number" },
  { field: "qty", type: "number" },
  { field: "bonus", type: "number", allowFormulas: true },
];

const ROWS = [
  { id: 1, name: "Apple", price: 10, qty: 2, bonus: "=price+1" },
  { id: 2, name: "Banana", price: 5, qty: 4, bonus: "=revenue+1" },
  { id: 3, name: "Cherry", price: 8, qty: 1, bonus: 0 },
];

const REVENUE: ComputedColumn = {
  field: "revenue",
  headerName: "Revenue",
  formula: "=price*qty",
  type: "number",
};

function setup(
  model: ReadonlyArray<ComputedColumn> = [],
  props: Partial<DataTableProps> = {},
) {
  const base: DataTableProps = {
    label: "Items",
    columns: COLUMNS,
    rows: ROWS,
    initialState: { computedColumns: { model } },
    ...props,
  };
  const controller = createTable(base);
  return { ...controller, api: controller.table.api, props: base };
}

async function exportColumn(
  api: ReturnType<typeof setup>["api"],
  field: string,
) {
  const text = await api.getDataAsCsv({
    fields: [field],
    includeHeaders: false,
  });
  return text.split(/\r?\n/).filter((line) => line !== "");
}

describe("computed columns in the table", () => {
  it("adds a column that fills each row without writing to the row", () => {
    const { api } = setup([{ ...REVENUE, description: "Price by quantity" }]);

    expect(api.getComputedColumns()).toHaveLength(1);
    expect(api.getColumn("revenue")).toMatchObject({
      headerName: "Revenue",
      type: "number",
      description: "Price by quantity",
    });
    expect([1, 2, 3].map((id) => api.getCellValue(id, "revenue"))).toEqual([
      20, 20, 8,
    ]);
    expect(api.getRow(1)).not.toHaveProperty("revenue");
    expect(api.isCellEditable(1, "revenue")).toBe(false);
  });

  it("reads other computed columns in any order and cell formulas", () => {
    const { api } = setup([
      { ...REVENUE, field: "double", formula: "=revenue*2" },
      REVENUE,
      { ...REVENUE, field: "extra", formula: "=bonus*2" },
    ]);

    expect(api.getCellValue(1, "double")).toBe(40);
    expect(api.getCellValue(1, "extra")).toBe(22);
    expect(api.getCellValue(2, "bonus")).toBe(21);
  });

  it.each<[ComputedColumn["type"], string, unknown]>([
    ["string", "=price*qty", "20"],
    ["boolean", "=price>6", true],
  ])("gives a %s column a value of its type", (type, formula, expected) => {
    const { api } = setup([{ ...REVENUE, type, formula }]);

    expect(api.getCellValue(1, "revenue")).toBe(expected);
  });

  it("formats the value with the numberFormat", () => {
    const numberFormat = { minimumFractionDigits: 2 };
    const { api } = setup([{ ...REVENUE, numberFormat }]);

    expect(api.getCellParams(1, "revenue")?.formattedValue).toBe(
      new Intl.NumberFormat(undefined, numberFormat).format(20),
    );
  });

  it.each<[string, DataTableProps["computedColDef"]]>([
    ["an object", { width: 220, type: "string" }],
    [
      "a function",
      (definition) => ({
        width: definition.field === "revenue" ? 220 : 90,
        type: "string",
      }),
    ],
  ])(
    "takes computedColDef as %s but keeps the type",
    (_form, computedColDef) => {
      const { api } = setup([REVENUE], { computedColDef });

      expect(api.getColumn("revenue")).toMatchObject({
        width: 220,
        type: "number",
      });
    },
  );

  it("hides the columns and keeps the model with disableComputedColumns", () => {
    const { api, updateProps, props } = setup([REVENUE]);
    expect(api.getColumn("revenue")).not.toBeNull();

    updateProps({ ...props, disableComputedColumns: true });

    expect(api.getColumn("revenue")).toBeNull();
    expect(api.getComputedColumns()).toEqual([REVENUE]);
  });

  it("computes again after a row changes", () => {
    const { api } = setup([REVENUE]);
    expect(api.getCellValue(3, "revenue")).toBe(8);
    const change = { id: 3, price: 9, _action: undefined };

    api.updateRows([change]);

    expect(api.getCellValue(3, "revenue")).toBe(9);
  });

  it.each<[string, ComputedColumn["type"], string]>([
    ["=", "number", "#ERROR!"],
    ["=price+", "number", "#ERROR!"],
    ["=nope", "number", "#REF!"],
    ["=NOPE(1)", "number", "#NAME?"],
    ["=revenue", "number", "#CYCLE!"],
    ["=name", "number", "#VALUE!"],
  ])(
    "keeps the column of %s as %s and shows %s",
    async (formula, type, code) => {
      const definition = { ...REVENUE, formula, type };
      const { api } = setup([definition]);

      expect(api.getComputedColumns()).toEqual([definition]);
      expect(await exportColumn(api, "revenue")).toEqual([code, code, code]);
    },
  );

  it("shows a runtime error only in the cell that fails", async () => {
    const { api } = setup([{ ...REVENUE, formula: "=price/(qty-1)" }]);

    const cells = await exportColumn(api, "revenue");

    expect(cells[0]).toBe("10");
    expect(cells[2]).toBe("#DIV/0!");
  });

  it.each([
    ["asc", [3, 2, 1]],
    ["desc", [2, 3, 1]],
  ] as const)("sorts an error last when sorting %s", (sort, expected) => {
    const definition = { ...REVENUE, formula: "=price/(qty-2)" };
    const { api } = setup([definition], {
      initialState: {
        computedColumns: { model: [definition] },
        sorting: { sortModel: [{ field: "revenue", sort }] },
      },
    });

    expect(api.getSortedRowIds()).toEqual(expected);
  });

  it("clears the filter value of a column that changes its type", () => {
    const onFilterModelChange = vi.fn();
    const { api } = setup([], {
      onFilterModelChange,
      initialState: {
        computedColumns: { model: [REVENUE] },
        filter: {
          filterModel: {
            items: [{ field: "revenue", operator: ">", value: 5 }],
          },
        },
      },
    });

    api.updateComputedColumn("revenue", { type: "string" });

    expect(api.getFilterModel().items[0]?.value).toBeUndefined();
    expect(onFilterModelChange).toHaveBeenCalled();
  });
});

describe("validateComputedColumn", () => {
  it("accepts a new definition and a replacement of a computed column", async () => {
    const { api } = setup([REVENUE]);
    const fresh = { ...REVENUE, field: "margin", formula: "=revenue-price" };

    expect(await api.validateComputedColumn(fresh)).toEqual({
      isValid: true,
      issues: [],
    });
    expect((await api.validateComputedColumn(REVENUE)).isValid).toBe(true);
    expect(api.getComputedColumns()).toEqual([REVENUE]);
  });

  it.each<[string, ComputedColumnIssue["code"]]>([
    ["", "#ERROR!"],
    ["=price+", "#ERROR!"],
    ["=nope", "#REF!"],
    ['=REF(COLUMN("price"),ROW(1))', "#REF!"],
    ['=SUM(COLUMN_VALUES("price"))', "#REF!"],
    ["=NOPE(1)", "#NAME?"],
    ["=ROUND()", "#VALUE!"],
    ["=margin+1", "#CYCLE!"],
    ["=IF(FALSE,margin,1)", "#CYCLE!"],
  ])("refuses the formula %s with %s", async (formula, code) => {
    const { api } = setup();

    const result = await api.validateComputedColumn({
      ...REVENUE,
      field: "margin",
      formula,
    });

    expect(result.isValid).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain(code);
  });

  it("finds a circle through another computed column", async () => {
    const first = { ...REVENUE, field: "a", formula: "=b" };
    const second = { ...REVENUE, field: "b", formula: "=a" };
    const { api } = setup([first]);

    const result = await api.validateComputedColumn(second);
    expect(result.issues.map((issue) => issue.code)).toContain("#CYCLE!");

    api.addComputedColumn(second);
    expect(await exportColumn(api, "a")).toEqual([
      "#CYCLE!",
      "#CYCLE!",
      "#CYCLE!",
    ]);
  });

  it.each<[string, boolean, boolean]>([
    ["2nd", false, false],
    ["price", false, false],
    ["q1", true, false],
    ["q1", false, true],
  ])("checks the field %s with A1 %s: valid %s", async (field, a1, isValid) => {
    const { api } = setup([], { formulaA1Notation: a1 });

    const result = await api.validateComputedColumn({
      ...REVENUE,
      field,
      formula: "=1",
    });

    expect(result.isValid).toBe(isValid);
    expect(result.issues.map((issue) => issue.code)).toEqual(
      isValid ? [] : ["field"],
    );
  });
});

describe("computed columns methods", () => {
  it("adds at a column index and tells the callback and the event", () => {
    const onChange = vi.fn();
    const onEvent = vi.fn();
    const { api } = setup([], { onComputedColumnsChange: onChange });
    api.subscribeEvent("computedColumnsChange", onEvent);

    api.addComputedColumn(REVENUE, { columnIndex: 1 });

    expect(api.getComputedColumns()).toEqual([REVENUE]);
    expect(api.getColumnIndex("revenue")).toBe(1);
    expect(onChange.mock.calls[0]?.[0]).toEqual([REVENUE]);
    expect(onEvent.mock.calls[0]?.[0]).toEqual([REVENUE]);
  });

  it("does not add a column over a data column", () => {
    const { api } = setup();

    api.addComputedColumn({ ...REVENUE, field: "price", formula: "=1" });

    expect(api.getColumn("price")?.headerName).toBe("price");
    expect(api.getCellValue(1, "price")).toBe(10);
  });

  it("changes, replaces and removes, also a locked column", () => {
    const locked = { ...REVENUE, editable: false };
    const { api } = setup([locked]);

    api.updateComputedColumn("revenue", { formula: "=price+qty" });
    expect(api.getCellValue(1, "revenue")).toBe(12);

    api.removeComputedColumn("revenue");
    expect(api.getComputedColumns()).toEqual([]);
    expect(api.getColumn("revenue")).toBeNull();

    api.setComputedColumns([REVENUE]);
    expect(api.getCellValue(1, "revenue")).toBe(20);
  });

  it("waits for the app with a controlled model", () => {
    const onChange = vi.fn();
    const { api, updateProps, props } = setup([], {
      computedColumns: [],
      onComputedColumnsChange: onChange,
    });

    api.addComputedColumn(REVENUE);
    expect(onChange.mock.calls[0]?.[0]).toEqual([REVENUE]);
    expect(api.getColumn("revenue")).toBeNull();

    updateProps({ ...props, computedColumns: [REVENUE] });
    expect(api.getCellValue(1, "revenue")).toBe(20);
  });

  it.each([undefined, false])(
    "leaves a change with undoable %s out of the history",
    (undoable) => {
      const { api } = setup();

      api.addComputedColumn(REVENUE, { undoable });

      expect(api.history.canUndo()).toBe(false);
    },
  );

  it("takes back and repeats an undoable change", async () => {
    const { api } = setup();
    api.addComputedColumn(REVENUE, { undoable: true });

    await api.history.undo();
    expect(api.getComputedColumns()).toEqual([]);

    await api.history.redo();
    expect(api.getComputedColumns()).toEqual([REVENUE]);
  });

  it.each<[string | undefined, number | undefined]>([
    [undefined, undefined],
    ["revenue", undefined],
    [undefined, 2],
  ])("opens the editor for field %s at index %s", (field, columnIndex) => {
    const { api } = setup([REVENUE]);

    api.showComputedColumnEditor(field, columnIndex);
    expect(api.getState().computedColumnEditor).toEqual({
      field: field ?? null,
      columnIndex: columnIndex ?? null,
    });

    api.hideComputedColumnEditor();
    expect(api.getState().computedColumnEditor).toBeNull();
  });
});
