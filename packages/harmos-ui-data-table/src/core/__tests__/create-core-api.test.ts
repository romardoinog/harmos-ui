import { beforeAll, describe, expect, it, vi } from "vitest";

import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { ROOT_ROW_ID } from "../../features/rows/types";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";
import { type DataTableInitialState } from "../../types/state";
import createTable from "../create-table";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const ROWS = [
  { id: 1, name: "Ana", price: 1, team: "A" },
  { id: 2, name: "Ben", price: 2, team: "A" },
];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "price", type: "number" },
  { field: "team" },
];

const SAVED: DataTableInitialState = {
  columns: {
    columnVisibilityModel: { price: false },
    orderedFields: ["team", "price", "name"],
    widths: { name: 220 },
  },
  pinnedColumns: { start: ["name"] },
  sorting: { sortModel: [{ field: "name", sort: "desc" }] },
  filter: {
    filterModel: {
      items: [{ field: "name", operator: "contains", value: "n" }],
    },
  },
  pagination: { paginationModel: { page: 0, pageSize: 10 } },
  density: "compact",
};

function setup(overrides: Partial<DataTableProps> = {}) {
  const props: DataTableProps = {
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...overrides,
  };
  const controller = createTable(props);
  return { ...controller, api: controller.table.api };
}

describe("getCellValue", () => {
  it.each([0, "", false])("keeps the value %j of the row", (value) => {
    const { api } = setup({
      rows: [{ id: 1, v: value }],
      columns: [{ field: "v" }],
    });

    expect(api.getCellValue(1, "v")).toBe(value);
  });

  it.each<{ name: string; column: DataTableColumn }>([
    { name: "a field that the row lacks", column: { field: "v" } },
    {
      name: "a valueGetter without a result",
      column: { field: "v", valueGetter: () => undefined },
    },
  ])("returns null for $name", ({ column }) => {
    const { api } = setup({ columns: [column] });

    expect(api.getCellValue(1, "v")).toBeNull();
  });

  it("gives valueGetter the raw value, the row and the column", () => {
    const { api } = setup({
      columns: [
        {
          field: "price",
          valueGetter: (value, row, column) =>
            `${String(value)} ${String(Reflect.get(row, "name"))} ${column.field}`,
        },
      ],
    });

    expect(api.getCellValue(2, "price")).toBe("2 Ben price");
  });

  it("puts the result of a formula before valueGetter", () => {
    const { api } = setup({
      rows: [{ id: 1, price: 5, total: "=price*2" }],
      columns: [
        { field: "price", type: "number" },
        { field: "total", allowFormulas: true, valueGetter: () => "getter" },
      ],
    });

    expect(api.getCellValue(1, "total")).toBe(10);
  });

  it("puts the aggregation of a group row before valueGetter", () => {
    const { api, table } = setup({
      columns: [
        { field: "team" },
        {
          field: "price",
          type: "number",
          valueGetter: (value) => Number(value) * 10,
        },
      ],
      rowGroupingModel: ["team"],
      aggregationModel: { price: "sum" },
    });
    const group = [...table.selectors.rowTree().nodes.values()].find(
      (node) => node.type === "group" && node.id !== ROOT_ROW_ID,
    );
    if (group == null) throw new Error("no group row");

    expect(api.getCellValue(group.id, "price")).toBe(30);
  });
});

describe("getCellParams", () => {
  it.each([
    { name: "row", id: 9, field: "name" },
    { name: "column", id: 1, field: "nope" },
  ])("returns null for an unknown $name", ({ id, field }) => {
    expect(setup().api.getCellParams(id, field)).toBeNull();
  });

  it("describes a cell with its value and its shown text", () => {
    const { api } = setup({
      columns: [
        { field: "price", valueFormatter: (value) => `$${String(value)}` },
      ],
    });

    const params = api.getCellParams(2, "price");

    expect(params).toMatchObject({
      id: 2,
      field: "price",
      value: 2,
      formattedValue: "$2",
      cellMode: "view",
      isEditable: false,
      hasFocus: false,
    });
    expect(params?.row).toBe(ROWS[1]);
    expect(params?.rowNode.type).toBe("leaf");
    expect(params?.colDef.field).toBe("price");
  });

  it("shows the label of a singleSelect value", () => {
    const { api } = setup({
      rows: [{ id: 1, country: "ph" }],
      columns: [
        {
          field: "country",
          type: "singleSelect",
          valueOptions: [{ value: "ph", label: "Philippines" }],
        },
      ],
    });

    expect(api.getCellParams(1, "country")).toMatchObject({
      value: "ph",
      formattedValue: "Philippines",
    });
  });

  it("marks an editable cell", () => {
    const { api } = setup({ columns: [{ field: "name", editable: true }] });

    expect(api.getCellParams(1, "name")?.isEditable).toBe(true);
  });

  it("gives the tab stop only to the focused cell", () => {
    const { api } = setup();

    api.setCellFocus(2, "name");

    expect(api.getCellParams(2, "name")).toMatchObject({
      hasFocus: true,
      tabIndex: 0,
    });
    expect(api.getCellParams(1, "name")).toMatchObject({
      hasFocus: false,
      tabIndex: -1,
    });
  });
});

describe("events and panels", () => {
  it("runs a first subscriber before the others until it leaves", () => {
    const { api, table } = setup();
    const calls: Array<string> = [];
    api.subscribeEvent("densityChange", () => calls.push("second"));
    const stop = api.subscribeEvent(
      "densityChange",
      () => calls.push("first"),
      { isFirst: true },
    );

    table.events.publish("densityChange", "compact");
    stop();
    table.events.publish("densityChange", "standard");

    expect(calls).toEqual(["first", "second", "second"]);
  });

  it("opens and closes a panel", () => {
    const { api } = setup();

    api.showPanel("filters");
    expect(api.getState().openPanel).toBe("filters");

    api.hidePanel();
    expect(api.getState().openPanel).toBeNull();
  });

  it("reports a change of the state to the app", () => {
    const onStateChange = vi.fn();
    const { api, start } = setup({ onStateChange });
    const onEvent = vi.fn();
    api.subscribeEvent("stateChange", onEvent);
    const stop = start();

    api.showPanel("columns");

    const expected = expect.objectContaining({ openPanel: "columns" });
    expect(onStateChange.mock.lastCall?.[0]).toEqual(expected);
    expect(onEvent.mock.lastCall?.[0]).toEqual(expected);
    stop();
  });
});

describe("exported state", () => {
  it("returns the state in the shape of initialState, safe as JSON", () => {
    const { api } = setup({ initialState: SAVED });

    const exported = api.exportState();

    expect(exported).toMatchObject(SAVED);
    expect(JSON.parse(JSON.stringify(exported))).toMatchObject(SAVED);
  });

  it("returns only what changed with onlyChanges", () => {
    const { api } = setup();

    api.setColumnVisibility("price", false);
    const exported = api.exportState({ onlyChanges: true });

    expect(exported.columns?.columnVisibilityModel).toEqual({ price: false });
    expect(exported.sorting).toBeUndefined();
    expect(exported.filter).toBeUndefined();
    expect(exported.density).toBeUndefined();
  });

  it("restores a saved state", () => {
    const { api } = setup();

    api.restoreState(SAVED);

    expect(api.getAllColumns().map((column) => column.field)).toEqual([
      "team",
      "price",
      "name",
    ]);
    expect(api.getVisibleColumns().map((column) => column.field)).toEqual([
      "name",
      "team",
    ]);
    expect(api.getColumn("name")?.computedWidth).toBe(220);
    expect(api.getSortModel()).toEqual(SAVED.sorting?.sortModel);
    expect(api.getFilterModel().items).toEqual(
      SAVED.filter?.filterModel?.items,
    );
    expect(api.getPaginationModel()).toEqual({ page: 0, pageSize: 10 });
    expect(api.getDensity()).toBe("compact");
  });

  it("leaves the keys that a partial state lacks", () => {
    const { api } = setup({ initialState: SAVED });

    api.restoreState({ density: "comfortable" });

    expect(api.getDensity()).toBe("comfortable");
    expect(api.getSortModel()).toEqual(SAVED.sorting?.sortModel);
    expect(api.isColumnPinned("name")).toBe("start");
  });

  it("calls the callback of a controlled model and keeps its prop", () => {
    const onChange = vi.fn();
    const { api } = setup({
      columnVisibilityModel: {},
      onColumnVisibilityModelChange: onChange,
    });

    api.restoreState({
      columns: { columnVisibilityModel: { price: false } },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(api.getVisibleColumns()).toHaveLength(3);
  });
});
