import { type KeyboardEvent } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { type FilterOperator } from "../../features/filtering/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { type RowOrderChange } from "../../features/row-layout/types";
import { ROOT_ROW_ID, type RowId } from "../../features/rows/types";
import { GROUPING_FIELD } from "../../features/tree/types";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";
import { type TableDomEvent } from "../create-events";
import createTable from "../create-table";
import { getGroupingField } from "../fields";

type Controller = ReturnType<typeof createTable>;

beforeAll(async () => {
  await loadFormulaRuntime();
});

function setup(props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "Items",
    columns: [{ field: "name" }],
    rows: [],
    ...props,
  });
  controller.start();
  return { ...controller, api: controller.table.api };
}

/** Drops the white space of a formula, which the spec writes in more than one way. */
function compact(value: unknown) {
  return String(value).replaceAll(/\s/g, "");
}

function readField(api: Controller["table"]["api"], id: RowId, field: string) {
  const row = api.getRow(id);
  if (row == null) throw new Error(`no row ${id}`);
  const value: unknown = Reflect.get(row, field);
  return value;
}

const FORMULA_COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "price", type: "number" },
  { field: "qty", type: "number" },
  { field: "total", type: "number", allowFormulas: true, editable: true },
  { field: "extra", type: "number", allowFormulas: true, editable: true },
];

function formulaTable(
  totals: ReadonlyArray<string | number> = [],
  props: Partial<DataTableProps> = {},
) {
  const base = [
    { id: 7, name: "Apple", price: 10, qty: 2 },
    { id: 8, name: "Banana", price: 5, qty: 4 },
    { id: 9, name: "Cherry", price: 8, qty: 1 },
  ];
  const rows = base.map((row, index) => ({
    ...row,
    total: totals[index] ?? 0,
    extra: 0,
  }));
  return setup({ columns: FORMULA_COLUMNS, rows, ...props });
}

const A1 = { formulaA1Notation: true };
const CELL = { id: 7, field: "total" };

function keyEvent(key: string): KeyboardEvent & TableDomEvent {
  const target = document.createElement("div");
  return {
    type: "keydown",
    target,
    currentTarget: target,
    bubbles: true,
    cancelable: true,
    defaultPrevented: false,
    eventPhase: 3,
    isTrusted: true,
    timeStamp: 0,
    detail: 1,
    view: { styleMedia: {}, document },
    preventDefault: () => {},
    isDefaultPrevented: () => false,
    stopPropagation: () => {},
    isPropagationStopped: () => false,
    persist: () => {},
    altKey: false,
    ctrlKey: true,
    metaKey: false,
    shiftKey: false,
    getModifierState: () => false,
    nativeEvent: new window.KeyboardEvent("keydown", { key, ctrlKey: true }),
    key,
    code: key,
    charCode: 0,
    keyCode: 0,
    which: 0,
    locale: "",
    location: 0,
    repeat: false,
  };
}

function pressCtrl(
  { table, api }: ReturnType<typeof setup>,
  id: RowId,
  field: string,
  key: string,
) {
  const params = api.getCellParams(id, field);
  if (params == null) throw new Error(`no cell ${id} ${field}`);
  const event = keyEvent(key);
  table.events.publish("cellKeyDown", { params, event }, event);
}

describe("formula text", () => {
  it.each(["=price*qty", "=B2", '=REF(COLUMN("price"),ROW(8))'])(
    "keeps %s in both directions without formulaA1Notation",
    (source) => {
      const { api } = formulaTable();

      expect(api.toStoredFormula(source, CELL)).toBe(source);
      expect(api.toShownFormula(source, CELL)).toBe(source);
    },
  );

  it.each<[string, string]>([
    ["=B2", '=REF(COLUMN("price"),ROW(8))'],
    ["=$B2", "=REF(COLUMN_POSITION(2),ROW(8))"],
    ["=B$2", '=REF(COLUMN("price"),ROW_POSITION(2))'],
    ["=$B$2", "=REF(COLUMN_POSITION(2),ROW_POSITION(2))"],
    ["=B:B", '=COLUMN_VALUES("price")'],
    ["=price*qty", "=price*qty"],
  ])("stores %s as %s and shows it again", (typed, stored) => {
    const { api } = formulaTable([], A1);

    const result = api.toStoredFormula(typed, CELL);

    expect(compact(result)).toBe(stored);
    expect(api.toShownFormula(result, CELL)).toBe(typed);
  });

  it.each<[string, string, string]>([
    ["=SUM(B1:C2)", "ANCHOR(", "FIXED("],
    ["=SUM($B$1:$C$2)", "FIXED(", "ANCHOR("],
  ])("stores the range of %s with %s", (typed, used, unused) => {
    const { api } = formulaTable([], A1);

    const stored = api.toStoredFormula(typed, CELL);

    expect(stored).toContain("RANGE_REF(");
    expect(stored).toContain(used);
    expect(stored).not.toContain(unused);
    expect(api.toShownFormula(stored, CELL)).toBe(typed);
  });

  it("shows the address of a stored row id in the sorted view", () => {
    const { api } = formulaTable([], A1);
    const stored = '=REF(COLUMN("price"),ROW(7))';
    expect(api.toShownFormula(stored, CELL)).toBe("=B1");

    api.setSortModel([{ field: "price", sort: "asc" }]);

    expect(api.toShownFormula(stored, CELL)).toBe("=B3");
  });
});

describe("shiftFormula", () => {
  const down = { id: 8, field: "total" };
  const right = { id: 7, field: "extra" };

  it.each<[string, typeof down, string]>([
    ['=REF(COLUMN("price"),ROW(7))', down, '=REF(COLUMN("price"),ROW(8))'],
    ['=REF(COLUMN("price"),ROW(7))', right, '=REF(COLUMN("qty"),ROW(7))'],
    ["=price*2", right, "=qty*2"],
    ["=price*2", down, "=price*2"],
    [
      "=REF(COLUMN_POSITION(2),ROW_POSITION(1))",
      down,
      "=REF(COLUMN_POSITION(2),ROW_POSITION(1))",
    ],
  ])("moves %s to %o as %s", (source, to, expected) => {
    const { api } = formulaTable();

    expect(compact(api.shiftFormula(source, CELL, to))).toBe(expected);
  });

  it("counts the distance in the sorted view", () => {
    const { api } = formulaTable();
    api.setSortModel([{ field: "price", sort: "asc" }]);

    const moved = api.shiftFormula(
      '=REF(COLUMN("price"),ROW(9))',
      { id: 8, field: "total" },
      { id: 9, field: "total" },
    );

    expect(compact(moved)).toBe('=REF(COLUMN("price"),ROW(7))');
  });

  it("gives #REF! past the last row and keeps the target before the first", () => {
    const { api } = formulaTable();

    const past = api.shiftFormula('=REF(COLUMN("price"),ROW(9))', CELL, down);
    const before = api.shiftFormula('=REF(COLUMN("price"),ROW(7))', down, CELL);

    expect(past).toContain("#REF!");
    expect(compact(before)).toBe('=REF(COLUMN("price"),ROW(7))');
  });

  it.each<[string, string]>([
    ["=B2", "=B3"],
    ["=$B2", "=$B3"],
    ["=B$2", "=B$2"],
    ["=$B$2", "=$B$2"],
  ])("moves the A1 formula %s one row down to %s", (typed, expected) => {
    const { api } = formulaTable([], A1);
    const stored = api.toStoredFormula(typed, CELL);

    const moved = api.shiftFormula(stored, CELL, down);

    expect(api.toShownFormula(moved, down)).toBe(expected);
  });
});

describe("formulas in edit, fill and paste", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("shows the typed form in the draft and saves the stored form", async () => {
    const processRowUpdate = vi.fn((newRow: object) => newRow);
    const { api } = formulaTable(['=REF(COLUMN("price"),ROW(8))'], {
      ...A1,
      processRowUpdate,
    });

    api.startCellEditMode(CELL);
    expect(api.getState().editRows[7]?.total?.value).toBe("=B2");

    await api.setEditCellValue({ ...CELL, value: "=B3" });
    expect(api.getState().editRows[7]?.total?.value).toBe("=B3");
    api.stopCellEditMode(CELL);

    await vi.waitFor(() =>
      expect(compact(readField(api, 7, "total"))).toBe(
        '=REF(COLUMN("price"),ROW(9))',
      ),
    );
    expect(api.getCellValue(7, "total")).toBe(8);
    const saved: unknown = Reflect.get(
      processRowUpdate.mock.calls[0]?.[0] ?? {},
      "total",
    );
    expect(compact(saved)).toBe('=REF(COLUMN("price"),ROW(9))');
  });

  it("moves the row of a reference with a fill down", async () => {
    const controller = formulaTable(['=REF(COLUMN("price"),ROW(7))'], {
      cellSelection: true,
    });
    const { api } = controller;
    api.selectCellRange(CELL, { id: 9, field: "total" });

    pressCtrl(controller, 7, "total", "d");

    await vi.waitFor(() =>
      expect(compact(readField(api, 9, "total"))).toBe(
        '=REF(COLUMN("price"),ROW(9))',
      ),
    );
    expect(compact(readField(api, 8, "total"))).toBe(
      '=REF(COLUMN("price"),ROW(8))',
    );
  });

  it("moves a same-row field reference with a fill to the right", async () => {
    const controller = formulaTable(["=price*2"], { cellSelection: true });
    const { api } = controller;
    api.selectCellRange(CELL, CELL);

    pressCtrl(controller, 7, "total", "r");

    await vi.waitFor(() =>
      expect(compact(readField(api, 7, "extra"))).toBe("=qty*2"),
    );
  });

  it("shifts a pasted A1 formula from the first cell of the paste", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: () => Promise.resolve("=B1") },
    });
    const controller = formulaTable([], { ...A1, cellSelection: true });
    const { api } = controller;
    api.selectCellRange(CELL, { id: 9, field: "total" });

    pressCtrl(controller, 7, "total", "v");

    await vi.waitFor(() =>
      expect([7, 8, 9].map((id) => api.getCellValue(id, "total"))).toEqual([
        10, 5, 8,
      ]),
    );
    const shown = [7, 8, 9].map((id) =>
      api.toShownFormula(String(readField(api, id, "total")), {
        id,
        field: "total",
      }),
    );
    expect(shown).toEqual(["=B1", "=B2", "=B3"]);
  });
});

describe("getPivotFields", () => {
  const columns: ReadonlyArray<DataTableColumn> = [
    { field: "name" },
    { field: "day", type: "date", headerName: "Day" },
    { field: "secret", pivotable: false },
    { field: "closed", type: "date", pivotable: false },
    { field: "amount", type: "number" },
  ];
  const rows = [{ id: 1, name: "Ana", day: new Date(2026, 0, 15), amount: 3 }];

  it.each([false, true])(
    "lists the usable columns of the app with their derived fields, pivot active %s",
    (active) => {
      const { api } = setup({
        columns,
        rows,
        checkboxSelection: true,
        initialState: {
          pivoting: {
            active,
            model: {
              rows: [{ field: "name" }],
              columns: [],
              values: [{ field: "amount", aggFunc: "sum" }],
            },
          },
        },
      });

      const fields = api.getPivotFields();

      expect(fields.map(({ field }) => field)).toEqual([
        "name",
        "day",
        "day-year",
        expect.any(String),
        "amount",
      ]);
      expect(fields[2]?.headerName).toContain("(Year)");
      expect(fields[3]?.headerName).toContain("(Quarter)");
      expect(fields[0]).toMatchObject({ headerName: "name", type: "string" });
    },
  );

  it("leaves out a derived field with pivotable false", () => {
    const { api } = setup({
      columns,
      rows,
      getPivotDerivedColumns: ({ field }) =>
        field === "day"
          ? [{ field: "day-month" }, { field: "day-no", pivotable: false }]
          : null,
    });

    expect(api.getPivotFields().map(({ field }) => field)).toEqual([
      "name",
      "day",
      "day-month",
      "amount",
    ]);
  });
});

describe("getFilterOperators", () => {
  const own: FilterOperator = {
    value: "startsUpper",
    getApplyFilterFn: () => null,
  };
  const columns: ReadonlyArray<DataTableColumn> = [
    { field: "untyped" },
    { field: "number", type: "number" },
    { field: "date", type: "date" },
    { field: "dateTime", type: "dateTime" },
    { field: "boolean", type: "boolean" },
    { field: "singleSelect", type: "singleSelect", valueOptions: ["a"] },
    { field: "own", type: "number", filterOperators: [own] },
  ];
  const text = [
    "contains",
    "doesNotContain",
    "equals",
    "doesNotEqual",
    "startsWith",
    "endsWith",
    "isEmpty",
    "isNotEmpty",
    "isAnyOf",
  ];
  const dates = [
    "is",
    "not",
    "after",
    "onOrAfter",
    "before",
    "onOrBefore",
    "isEmpty",
    "isNotEmpty",
  ];

  it.each<[string, ReadonlyArray<string>]>([
    ["untyped", text],
    [
      "number",
      ["=", "!=", ">", ">=", "<", "<=", "isEmpty", "isNotEmpty", "isAnyOf"],
    ],
    ["date", dates],
    ["dateTime", dates],
    ["boolean", ["is"]],
    ["singleSelect", ["is", "not", "isAnyOf"]],
    ["own", ["startsUpper"]],
    ["missing", []],
  ])("returns the operators of the %s column", (field, expected) => {
    const { api } = setup({ columns });

    const values = api.getFilterOperators(field).map(({ value }) => value);

    expect(values).toHaveLength(expected.length);
    expect(values).toEqual(expect.arrayContaining([...expected]));
  });
});

describe("getPaginationMeta", () => {
  it.each<[string, Partial<DataTableProps>]>([
    ["the prop", { paginationMeta: { hasNextPage: false } }],
    [
      "the initial state",
      { initialState: { pagination: { meta: { hasNextPage: false } } } },
    ],
  ])("returns the meta of %s", (_case, props) => {
    const { api } = setup(props);

    expect(api.getPaginationMeta()).toEqual({ hasNextPage: false });
  });

  it("returns the meta of setPaginationMeta", () => {
    const { api } = setup();

    api.setPaginationMeta({ hasNextPage: true });

    expect(api.getPaginationMeta()).toEqual({ hasNextPage: true });
  });

  it("keeps the prop after setPaginationMeta until the app changes it", () => {
    const onPaginationMetaChange = vi.fn();
    const props = {
      label: "Items",
      columns: [{ field: "name" }],
      paginationMeta: { hasNextPage: true },
      onPaginationMetaChange,
    };
    const { api, updateProps } = setup(props);

    api.setPaginationMeta({ hasNextPage: false });
    expect(api.getPaginationMeta()).toEqual({ hasNextPage: true });
    expect(onPaginationMetaChange).toHaveBeenCalledWith({
      hasNextPage: false,
    });

    updateProps({ ...props, paginationMeta: { hasNextPage: false } });
    expect(api.getPaginationMeta()).toEqual({ hasNextPage: false });
  });
});

const SALES_COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "country" },
  { field: "city" },
  { field: "amount", type: "number" },
];

const SALES = [
  { id: 1, country: "PH", city: "Cebu", amount: 10 },
  { id: 2, country: "JP", city: "Osaka", amount: 5 },
];

describe("grouping column state", () => {
  it("has the settings of groupingColDef", () => {
    const settings = {
      leafField: "city",
      mainGroupingCriteria: "country",
      hideDescendantCount: true,
    };
    const { api } = setup({
      columns: SALES_COLUMNS,
      rows: SALES,
      rowGroupingModel: ["country"],
      groupingColDef: settings,
    });

    expect(api.getColumn(GROUPING_FIELD)).toMatchObject(settings);
    expect(api.getColumn("amount")?.leafField).toBeUndefined();
  });

  it("has the settings of its own level with one column per level", () => {
    const { api } = setup({
      columns: SALES_COLUMNS,
      rows: SALES,
      rowGroupingModel: ["country", "city"],
      rowGroupingColumnMode: "multiple",
      groupingColDef: ({ fields }) =>
        fields.includes("city")
          ? { leafField: "amount", hideDescendantCount: true }
          : { mainGroupingCriteria: "country", hideDescendantCount: false },
    });

    expect(api.getColumn(getGroupingField("country"))).toMatchObject({
      mainGroupingCriteria: "country",
      hideDescendantCount: false,
    });
    expect(api.getColumn(getGroupingField("city"))).toMatchObject({
      leafField: "amount",
      hideDescendantCount: true,
    });
  });
});

function getTreeDataPath(row: object): ReadonlyArray<string> {
  const path: unknown = Reflect.get(row, "path");
  return Array.isArray(path) ? path.map(String) : [];
}

const PLACES = [
  { id: 1, path: ["Asia", "PH"], amount: 10 },
  { id: 2, path: ["Europe", "FR"], amount: 20 },
];

describe("moving a generated group", () => {
  it.each<[string, Partial<DataTableProps>]>([
    [
      "row grouping",
      { columns: SALES_COLUMNS, rows: SALES, rowGroupingModel: ["country"] },
    ],
    ["tree data", { rows: PLACES, treeData: true, getTreeDataPath }],
  ])("reports a null row with %s", (_case, props) => {
    const onRowOrderChange = vi.fn<(change: RowOrderChange) => void>();
    const { table, api } = setup({ ...props, onRowOrderChange });
    const published: Array<RowOrderChange> = [];
    table.events.subscribe("rowOrderChange", (change) => {
      published.push(change);
    });
    const [first] = api.getRowNode(ROOT_ROW_ID)?.children ?? [];
    if (first === undefined) throw new Error("no group");

    api.setRowIndex(first, 1);

    const expected = { row: null, oldIndex: 0, targetIndex: 1 };
    expect(onRowOrderChange).toHaveBeenCalledTimes(1);
    expect(onRowOrderChange.mock.calls[0]?.[0]).toMatchObject(expected);
    expect(published).toEqual([expect.objectContaining(expected)]);
  });
});

describe("filtering a tree with an aggregation", () => {
  type Read = (table: Controller["table"]) => unknown;

  const readers: Record<string, Read> = {
    nothing: () => null,
    "the cell of the parent": (table) => table.api.getCellValue(1, "amount"),
    "the aggregation": (table) => table.selectors.aggregation(),
    "the visible rows": (table) => table.selectors.visibleRowIds(),
  };

  it.each(
    Object.keys(readers).flatMap(
      (first): Array<[string, number, boolean]> => [
        [first, 100, true],
        [first, 3, false],
      ],
    ),
  )(
    "reads the own value of a parent after %s was read: = %i keeps it %s",
    (first, value, isKept) => {
      // Without `start`, which reads the rows itself, so the reader of the case runs first.
      const { table } = createTable({
        label: "Items",
        columns: [{ field: "amount", type: "number" }],
        rows: [
          { id: 1, path: ["A"], amount: 100 },
          { id: 2, path: ["A", "x"], amount: 1 },
          { id: 3, path: ["A", "y"], amount: 2 },
        ],
        treeData: true,
        getTreeDataPath,
        initialState: {
          aggregation: { model: { amount: "sum" } },
          filter: {
            filterModel: {
              items: [{ field: "amount", operator: "=", value }],
            },
          },
        },
      });
      readers[first]?.(table);

      const ids = table.selectors.filteredRowIds();

      expect(ids).not.toBeNull();
      expect(ids?.has(1)).toBe(isKept);
      expect(ids?.has(2)).toBe(false);
    },
  );
});

describe("updateRows on a pinned row", () => {
  it.each(["top", "bottom"] as const)(
    "changes the row pinned at the %s and adds no normal row",
    (side) => {
      const { api } = setup({
        columns: [{ field: "name" }, { field: "amount", type: "number" }],
        rows: [{ id: 1, name: "Ana", amount: 5 }],
        pinnedRows: { [side]: [{ id: 9, name: "Total", amount: 1 }] },
      });
      const change: { id: number; amount: number; _action?: undefined } = {
        id: 9,
        amount: 50,
      };

      api.updateRows([change]);

      expect(api.getRow(9)).toMatchObject({ name: "Total", amount: 50 });
      expect(api.getCellValue(9, "amount")).toBe(50);
      expect(api.getAllRowIds()).toEqual([1]);
      expect(api.getRowsCount()).toBe(1);
    },
  );
});

function readText(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

async function csvLines(api: Controller["table"]["api"]) {
  const text = await api.getDataAsCsv();
  return text.split("\r\n").map((line) => line.split(","));
}

describe("export of a grouping column", () => {
  const tree: Partial<DataTableProps> = {
    columns: [{ field: "amount", type: "number" }],
    rows: PLACES,
    treeData: true,
    getTreeDataPath,
    groupingColDef: { headerName: "Region" },
  };

  it("writes the names of generated parents to the CSV of tree data", async () => {
    const { api } = setup(tree);

    const [header = [], ...lines] = await csvLines(api);

    const column = header.indexOf("Region");
    expect(column).toBeGreaterThanOrEqual(0);
    const names = lines.map((line) => line[column]);
    expect(names).toEqual(expect.arrayContaining(["Asia", "Europe"]));
  });

  it("writes the names of generated parents to the Excel of tree data", async () => {
    const { api } = setup(tree);

    const file = await readText(await api.getDataAsExcel());

    expect(file).toContain(">Region<");
    expect(file).toContain(">Asia<");
    expect(file).toContain(">Europe<");
  });

  it("leaves the grouping column out with row grouping", async () => {
    const { api } = setup({
      columns: SALES_COLUMNS,
      rows: SALES,
      rowGroupingModel: ["country"],
      groupingColDef: { headerName: "Region" },
    });

    const [header] = await csvLines(api);

    expect(header).toEqual(["country", "city", "amount"]);
  });
});
