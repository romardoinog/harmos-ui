import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId, type RowNode } from "../../rows/types";

type Table = ReturnType<typeof createTable>["table"];

const SALES = [
  { id: 1, country: "PH", amount: 10, paid: true, day: new Date(2025, 4, 2) },
  { id: 2, country: "PH", amount: 20, paid: false, day: new Date(2024, 0, 9) },
  { id: 3, country: "JP", amount: 5, paid: true, day: new Date(2026, 7, 1) },
  { id: 4, country: "JP", amount: 2, paid: false, day: new Date(2025, 0, 1) },
];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "country" },
  { field: "amount", type: "number" },
  { field: "paid", type: "boolean" },
  { field: "day", type: "date" },
];

function salesTable(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "Sales",
    rows: SALES,
    columns: COLUMNS,
    ...props,
  });
}

function resultOf(table: Table, field = "amount", id: RowId = ROOT_ROW_ID) {
  return table.selectors.aggregation().get(id)?.[field];
}

function nodeOf(table: Table, id: RowId): RowNode {
  const node = table.api.getRowNode(id);
  if (node == null) throw new Error(`No row node ${id}`);
  return node;
}

function footerIds(table: Table) {
  return table.selectors
    .visibleRowIds()
    .filter((id) => nodeOf(table, id).type === "footer");
}

function groupOf(table: Table, key: string): RowNode {
  for (const id of nodeOf(table, ROOT_ROW_ID).children ?? []) {
    const node = nodeOf(table, id);
    if (node.groupingKey === key) return node;
  }
  throw new Error(`No group ${key}`);
}

describe("aggregation", () => {
  it.each([
    { field: "amount", name: "sum", value: 37 },
    { field: "amount", name: "avg", value: 9.25 },
    { field: "amount", name: "min", value: 2 },
    { field: "amount", name: "max", value: 20 },
    { field: "amount", name: "size", value: 4 },
    { field: "paid", name: "size(true)", value: 2 },
    { field: "paid", name: "size(false)", value: 2 },
    { field: "day", name: "min", value: new Date(2024, 0, 9) },
    { field: "day", name: "max", value: new Date(2026, 7, 1) },
  ])("computes $name of $field", ({ field, name, value }) => {
    const { table } = salesTable({ aggregationModel: { [field]: name } });

    expect(resultOf(table, field)).toMatchObject({
      value,
      functionName: name,
    });
  });

  it.each([
    { name: "sum", hasCellUnit: true },
    { name: "size", hasCellUnit: false },
  ])("marks $name with hasCellUnit $hasCellUnit", ({ name, hasCellUnit }) => {
    const { table } = salesTable({ aggregationModel: { amount: name } });

    expect(resultOf(table)?.hasCellUnit).toBe(hasCellUnit);
  });

  it("shows the result of the table in a footer row at the end", () => {
    const { table } = salesTable({ aggregationModel: { amount: "sum" } });
    const last = table.selectors.visibleRowIds().at(-1);
    if (last === undefined) throw new Error("No row");

    expect(nodeOf(table, last).type).toBe("footer");
    expect(table.api.getCellValue(last, "amount")).toBe(37);
  });

  it("adds no footer row without a model", () => {
    const { table } = salesTable();

    expect(footerIds(table)).toEqual([]);
    expect(resultOf(table)).toBeUndefined();
  });

  it("sets the model and tells the callback and the event", () => {
    const onChange = vi.fn();
    const listener = vi.fn();
    const { table } = salesTable({ onAggregationModelChange: onChange });
    table.events.subscribe("aggregationModelChange", listener);

    table.api.setAggregationModel({ amount: "max" });

    expect(table.api.getAggregationModel()).toEqual({ amount: "max" });
    expect(onChange).toHaveBeenCalledWith({ amount: "max" });
    expect(listener.mock.calls[0]?.[0]).toEqual({ amount: "max" });
    expect(resultOf(table)?.value).toBe(20);
  });

  it("waits for the app to change a controlled model", () => {
    const onChange = vi.fn();
    const controller = salesTable({
      aggregationModel: { amount: "sum" },
      onAggregationModelChange: onChange,
    });
    const { table } = controller;

    table.api.setAggregationModel({ amount: "max" });

    expect(onChange).toHaveBeenCalledWith({ amount: "max" });
    expect(resultOf(table)?.value).toBe(37);

    controller.updateProps({
      ...table.store.getProps(),
      aggregationModel: { amount: "max" },
    });

    expect(resultOf(table)?.value).toBe(20);
  });

  it("starts from initialState.aggregation.model, also with aggregable false", () => {
    const { table } = salesTable({
      columns: [{ field: "amount", type: "number", aggregable: false }],
      initialState: { aggregation: { model: { amount: "sum" } } },
    });

    expect(table.api.getAggregationModel()).toEqual({ amount: "sum" });
    expect(resultOf(table)?.value).toBe(37);
  });

  it.each([
    { scope: undefined, value: 30 },
    { scope: "filtered" as const, value: 30 },
    { scope: "all" as const, value: 37 },
  ])("reads the rows of the scope $scope", ({ scope, value }) => {
    const { table } = salesTable({
      aggregationModel: { amount: "sum" },
      aggregationRowsScope: scope,
      filterModel: {
        items: [{ field: "amount", operator: ">", value: 8 }],
      },
    });

    expect(resultOf(table)?.value).toBe(value);
  });

  it("replaces the built-in functions with aggregationFunctions", () => {
    const { table } = salesTable({
      aggregationModel: { amount: "sum", paid: "count" },
      aggregationFunctions: {
        count: { apply: ({ values }) => values.length },
      },
    });

    expect(resultOf(table, "amount")).toBeUndefined();
    expect(resultOf(table, "paid")?.value).toBe(4);
  });

  it("passes the values of getCellValue and leaves out undefined", () => {
    const apply = vi.fn(
      (_params: {
        values: ReadonlyArray<unknown>;
        field: string;
        groupId: RowId;
      }) => 0,
    );
    const { table } = salesTable({
      aggregationModel: { amount: "spy" },
      aggregationFunctions: {
        spy: {
          apply,
          getCellValue: ({ row }) => {
            const paid: unknown = Reflect.get(row, "paid");
            const amount: unknown = Reflect.get(row, "amount");
            return paid === true ? amount : undefined;
          },
        },
      },
    });

    resultOf(table);

    const params = apply.mock.lastCall?.[0];
    expect(params).toMatchObject({ field: "amount", groupId: ROOT_ROW_ID });
    expect([...(params?.values ?? [])].sort()).toEqual([10, 5]);
  });

  it("passes the values in the order of the sort with applySorting", () => {
    const { table } = salesTable({
      sortModel: [{ field: "amount", sort: "asc" }],
      aggregationModel: { amount: "list" },
      aggregationFunctions: {
        list: {
          apply: ({ values }) => values.join(","),
          applySorting: true,
        },
      },
    });

    expect(resultOf(table)?.value).toBe("2,5,10,20");
  });

  it.each([
    {
      name: "of the function",
      own: (value: unknown) => `fn ${String(value)}`,
      text: "fn 37",
    },
    { name: "of the column", own: undefined, text: "col 37" },
  ])("formats a result with the formatter $name", ({ own, text }) => {
    const { table } = salesTable({
      columns: [
        {
          field: "amount",
          type: "number",
          valueFormatter: (value) => `col ${String(value)}`,
        },
      ],
      aggregationModel: { amount: "total" },
      aggregationFunctions: {
        total: { apply: () => 37, valueFormatter: own },
      },
    });

    expect(resultOf(table)?.formattedValue).toBe(text);
  });

  it("shows the result of each group in its row and of the table in the footer", () => {
    const { table } = salesTable({
      rowGroupingModel: ["country"],
      aggregationModel: { amount: "sum" },
    });
    const group = groupOf(table, "PH");

    expect(resultOf(table, "amount", group.id)?.value).toBe(30);
    expect(table.api.getCellValue(group.id, "amount")).toBe(30);
    expect(resultOf(table)?.value).toBe(37);
    expect(footerIds(table)).toHaveLength(1);
  });

  it("asks getAggregationPosition with null for the table", () => {
    const getPosition = vi.fn((_node: RowNode | null) => null);
    const { table } = salesTable({
      aggregationModel: { amount: "sum" },
      getAggregationPosition: getPosition,
    });

    expect(footerIds(table)).toEqual([]);
    expect(resultOf(table)).toBeUndefined();
    expect(getPosition).toHaveBeenCalledWith(null);
  });

  it("adds a footer inside a group with the position footer", () => {
    const { table } = salesTable({
      rowGroupingModel: ["country"],
      defaultGroupingExpansionDepth: -1,
      aggregationModel: { amount: "sum" },
      getAggregationPosition: () => "footer",
    });
    const group = groupOf(table, "PH");

    const parents = footerIds(table).map((id) => nodeOf(table, id).parentId);

    expect(parents).toHaveLength(3);
    expect(parents).toContain(group.id);
    expect(resultOf(table, "amount", group.id)?.value).toBe(30);
  });

  it("skips the groups with the position null", () => {
    const { table } = salesTable({
      rowGroupingModel: ["country"],
      aggregationModel: { amount: "sum" },
      getAggregationPosition: (node) =>
        node == null || node.depth === -1 ? "footer" : null,
    });

    expect(resultOf(table, "amount", groupOf(table, "PH").id)).toBeUndefined();
    expect(resultOf(table)?.value).toBe(37);
  });

  it("replaces the value of a parent row in tree data", () => {
    const { table } = createTable({
      label: "Staff",
      treeData: true,
      getTreeDataPath: (row) => {
        const path: unknown = Reflect.get(row, "path");
        return Array.isArray(path) ? path.map(String) : [];
      },
      rows: [
        { id: 1, path: ["Ann"], age: 50 },
        { id: 2, path: ["Ann", "Bea"], age: 30 },
        { id: 3, path: ["Ann", "Dan"], age: 40 },
      ],
      columns: [{ field: "age", type: "number" }],
      aggregationModel: { age: "sum" },
    });

    expect(resultOf(table, "age", 1)?.value).toBe(70);
    expect(table.api.getCellValue(1, "age")).toBe(70);
  });

  it("computes nothing with disableAggregation", () => {
    const { table } = salesTable({
      aggregationModel: { amount: "sum" },
      disableAggregation: true,
    });

    expect(resultOf(table)).toBeUndefined();
    expect(footerIds(table)).toEqual([]);
  });
});
