import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type ColumnGroup } from "../../columns/types";
import { type PivotModel } from "../types";

type Table = ReturnType<typeof createTable>["table"];

const SALES = [
  { id: 1, region: "North", quarter: "Q1", amount: 10, units: 1 },
  { id: 2, region: "North", quarter: "Q1", amount: 5, units: 2 },
  { id: 3, region: "North", quarter: "Q2", amount: 20, units: 3 },
  { id: 4, region: "South", quarter: "Q1", amount: 7, units: 4 },
  { id: 5, region: "South", quarter: "Q2", amount: 3, units: 5 },
];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "region" },
  { field: "quarter" },
  { field: "amount", type: "number" },
  { field: "units", type: "number" },
];

const MODEL: PivotModel = {
  rows: [{ field: "region" }],
  columns: [{ field: "quarter" }],
  values: [{ field: "amount", aggFunc: "sum" }],
};

function pivotTable(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "Sales",
    rows: SALES,
    columns: COLUMNS,
    pivotModel: MODEL,
    pivotActive: true,
    ...props,
  });
}

function titleOf(group: ColumnGroup) {
  return group.headerName ?? group.groupId;
}

function childGroups(group: ColumnGroup): Array<ColumnGroup> {
  const list: Array<ColumnGroup> = [];
  for (const child of group.children) {
    if ("groupId" in child) list.push(child);
  }
  return list;
}

function leafFields(group: ColumnGroup): Array<string> {
  return group.children.flatMap((child) =>
    "groupId" in child ? leafFields(child) : [child.field],
  );
}

function groupTitled(table: Table, title: string): ColumnGroup {
  const found = table.selectors
    .columnGroups()
    .find((group) => titleOf(group) === title);
  if (found == null) throw new Error(`No column group ${title}`);
  return found;
}

function titles(table: Table) {
  return table.selectors.columnGroups().map(titleOf);
}

/** The values of each pivot row as text, under Q1 and then under Q2, smallest first. */
function pivotValues(table: Table) {
  const groups = ["Q1", "Q2"].map((title) =>
    leafFields(groupTitled(table, title)),
  );
  return table.selectors
    .visibleRowIds()
    .filter((id) => table.api.getRowNode(id)?.type !== "footer")
    .map((id) =>
      groups
        .flatMap((fields) =>
          fields
            .map((field) => Number(table.api.getCellValue(id, field)))
            .sort((a, b) => a - b),
        )
        .join("/"),
    )
    .sort();
}

describe("pivoting", () => {
  it("leaves the rows and columns of the app while the pivot is off", () => {
    const { table } = pivotTable({ pivotActive: false });

    expect([...table.selectors.sourceRows().keys()]).toEqual([1, 2, 3, 4, 5]);
    expect(table.selectors.sourceColumns().map(({ field }) => field)).toEqual([
      "region",
      "quarter",
      "amount",
      "units",
    ]);
    expect(table.selectors.columnGroups()).toEqual([]);
  });

  it("makes one row per value of the row field with the sums per column value", () => {
    const { table } = pivotTable();

    expect(titles(table).sort()).toEqual(["Q1", "Q2"]);
    expect(pivotValues(table)).toEqual(["15/20", "7/3"]);
  });

  it("adds each value field under every column group", () => {
    const { table } = pivotTable({
      pivotModel: {
        ...MODEL,
        values: [
          { field: "amount", aggFunc: "sum" },
          { field: "units", aggFunc: "max" },
        ],
      },
    });

    expect(leafFields(groupTitled(table, "Q1"))).toHaveLength(2);
    expect(pivotValues(table)).toEqual(["2/15/3/20", "4/7/3/5"]);
  });

  it("nests the groups of a second column field", () => {
    const { table } = pivotTable({
      pivotModel: {
        rows: [{ field: "units" }],
        columns: [{ field: "quarter" }, { field: "region" }],
        values: MODEL.values,
      },
    });

    const nested = childGroups(groupTitled(table, "Q1")).map(titleOf);

    expect(nested.sort()).toEqual(["North", "South"]);
  });

  it.each([
    { sort: "asc" as const, order: ["Q1", "Q2"] },
    { sort: "desc" as const, order: ["Q2", "Q1"] },
  ])("orders the column groups $sort", ({ sort, order }) => {
    const { table } = pivotTable({
      rows: [...SALES].reverse(),
      pivotModel: { ...MODEL, columns: [{ field: "quarter", sort }] },
    });

    expect(titles(table)).toEqual(order);
  });

  it("leaves out a hidden column field", () => {
    const { table } = pivotTable({
      pivotModel: {
        ...MODEL,
        columns: [{ field: "quarter", hidden: true }],
      },
    });

    expect(titles(table)).not.toContain("Q1");
    expect(titles(table)).not.toContain("Q2");
  });

  it("leaves out a hidden value field", () => {
    const { table } = pivotTable({
      pivotModel: {
        ...MODEL,
        values: [
          { field: "amount", aggFunc: "sum" },
          { field: "units", aggFunc: "sum", hidden: true },
        ],
      },
    });

    expect(leafFields(groupTitled(table, "Q1"))).toHaveLength(1);
  });

  it("ignores aggregationModel and columnGroupingModel while active", () => {
    const { table } = pivotTable({
      aggregationModel: { amount: "max" },
      columnGroupingModel: [
        { groupId: "own", children: [{ field: "amount" }] },
      ],
    });

    expect(titles(table)).not.toContain("own");
    expect(pivotValues(table)).toEqual(["15/20", "7/3"]);
  });

  it("restores the rows of the app after the pivot is turned off", () => {
    const { table } = pivotTable({
      pivotModel: undefined,
      pivotActive: undefined,
      initialState: { pivoting: { model: MODEL, active: true } },
    });
    expect(table.api.isPivotActive()).toBe(true);
    expect(table.api.getPivotModel()).toEqual(MODEL);

    table.api.setPivotActive(false);

    expect([...table.selectors.sourceRows().keys()]).toEqual([1, 2, 3, 4, 5]);
    expect(table.selectors.columnGroups()).toEqual([]);
  });

  it("sets the model and the mode and tells the callbacks and events", () => {
    const onPivotModelChange = vi.fn();
    const onPivotActiveChange = vi.fn();
    const modelListener = vi.fn();
    const activeListener = vi.fn();
    const { table } = pivotTable({
      pivotModel: undefined,
      pivotActive: undefined,
      onPivotModelChange,
      onPivotActiveChange,
    });
    table.events.subscribe("pivotModelChange", modelListener);
    table.events.subscribe("pivotActiveChange", activeListener);
    expect(table.api.isPivotActive()).toBe(false);

    table.api.setPivotModel(MODEL);
    table.api.setPivotActive(true);

    expect(onPivotModelChange).toHaveBeenCalledWith(MODEL);
    expect(onPivotActiveChange).toHaveBeenCalledWith(true);
    expect(modelListener.mock.calls[0]?.[0]).toEqual(MODEL);
    expect(activeListener.mock.calls[0]?.[0]).toBe(true);
    expect(pivotValues(table)).toEqual(["15/20", "7/3"]);
  });

  it("waits for the app to change a controlled model and mode", () => {
    const next: PivotModel = { ...MODEL, values: [] };
    const onPivotModelChange = vi.fn();
    const onPivotActiveChange = vi.fn();
    const { table } = pivotTable({ onPivotModelChange, onPivotActiveChange });

    table.api.setPivotModel(next);
    table.api.setPivotActive(false);

    expect(onPivotModelChange).toHaveBeenCalledWith(next);
    expect(onPivotActiveChange).toHaveBeenCalledWith(false);
    expect(table.api.getPivotModel()).toBe(MODEL);
    expect(table.api.isPivotActive()).toBe(true);
  });

  it("does not pivot with disablePivoting", () => {
    const { table } = pivotTable({ disablePivoting: true });

    expect([...table.selectors.sourceRows().keys()]).toEqual([1, 2, 3, 4, 5]);
    expect(table.selectors.columnGroups()).toEqual([]);
  });

  it("applies pivotingColDef as an object to the value columns", () => {
    const { table } = pivotTable({ pivotingColDef: { headerName: "Total" } });
    const [field] = leafFields(groupTitled(table, "Q1"));
    if (field === undefined) throw new Error("No value column");

    expect(table.api.getColumn(field)?.headerName).toBe("Total");
  });

  it("calls pivotingColDef with the original field and the group path", () => {
    const pivotingColDef = vi.fn(
      (_field: string, path: ReadonlyArray<string>) => ({
        headerName: `level ${path.length}`,
      }),
    );
    const { table } = pivotTable({ pivotingColDef });
    const [field] = leafFields(groupTitled(table, "Q1"));
    if (field === undefined) throw new Error("No value column");

    expect(table.api.getColumn(field)?.headerName).toBe("level 1");
    expect(pivotingColDef.mock.calls[0]?.[0]).toBe("amount");
  });

  it("offers the fields of getPivotDerivedColumns", () => {
    const { table } = pivotTable({
      getPivotDerivedColumns: (column) =>
        column.field === "quarter"
          ? [
              {
                field: "quarter-half",
                valueGetter: (_value, row) =>
                  `H-${String(Reflect.get(row, "quarter"))}`,
              },
            ]
          : null,
      pivotModel: { ...MODEL, columns: [{ field: "quarter-half" }] },
    });

    expect(titles(table).sort()).toEqual(["H-Q1", "H-Q2"]);
  });
});
