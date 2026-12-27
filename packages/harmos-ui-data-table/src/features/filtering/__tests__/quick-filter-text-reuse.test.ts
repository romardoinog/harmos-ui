import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";

describe("reusing formatted cell text across quick filter words", () => {
  it("evaluates each default valueFormatter at most once per row and column across three words on 50,000 rows", () => {
    const rowCount = 50_000;
    const colCount = 10;
    let formatterCalls = 0;

    const columns: Array<DataTableColumn> = Array.from(
      { length: colCount },
      (_, colIndex) => ({
        field: `c${colIndex}`,
        valueFormatter: (value: unknown) => {
          formatterCalls++;
          return String(value ?? "");
        },
      }),
    );

    const rows = Array.from({ length: rowCount }, (_, rowIndex) => {
      const row: Record<string, unknown> = { id: rowIndex + 1 };
      for (let col = 0; col < colCount - 1; col++) {
        row[`c${col}`] = `v${col}`;
      }
      row[`c${colCount - 1}`] =
        rowIndex % 100 === 0 ? "alpha beta gamma" : "alpha beta";
      return row;
    });

    const { table, start } = createTable({
      label: "LargeQuick",
      rows,
      columns,
    });
    const stop = start();
    try {
      formatterCalls = 0;
      table.api.setFilterModel({
        items: [],
        quickFilterValues: ["alpha", "beta", "gamma"],
        quickFilterLogicOperator: "and",
      });
      const visible = table.selectors.visibleRowIds();

      expect(visible.length).toBe(rowCount / 100);
      expect(visible[0]).toBe(1);
      expect(visible.at(-1)).toBe(rowCount - 99);
      expect(formatterCalls).toBeLessThanOrEqual(rowCount * colCount);
    } finally {
      stop();
    }
  });

  it("matches the same row IDs for default, OR, diacritics, number, hidden, and custom quick filter cases", () => {
    const customSpy = vi.fn(
      (search: unknown) => (cellValue: unknown) =>
        String(cellValue).toLowerCase() ===
        `tag:${String(search).toLowerCase()}`,
    );
    const columns: ReadonlyArray<DataTableColumn> = [
      { field: "name" },
      { field: "secret" },
      { field: "amount", type: "number" },
      { field: "tag", getApplyQuickFilterFn: customSpy },
    ];
    const rows = [
      { id: 1, name: "José", secret: "hidden-hit", amount: 42, tag: "tag:vip" },
      { id: 2, name: "Ana", secret: "none", amount: 420, tag: "tag:std" },
    ];
    const { table, start } = createTable({
      label: "Cases",
      rows,
      columns,
      ignoreDiacritics: true,
      initialState: { columns: { columnVisibilityModel: { secret: false } } },
    });
    const stop = start();
    try {
      // Diacritics + whole number + custom matcher with AND.
      table.api.setFilterModel({
        items: [],
        quickFilterValues: ["jose", "42", "vip"],
        quickFilterLogicOperator: "and",
      });
      expect(table.selectors.visibleRowIds()).toEqual([1]);

      // Hidden column excluded by default.
      table.api.setFilterModel({
        items: [],
        quickFilterValues: ["hidden-hit"],
      });
      expect(table.selectors.visibleRowIds()).toEqual([]);

      // Hidden column included when quickFilterExcludeHiddenColumns is false.
      table.api.setFilterModel({
        items: [],
        quickFilterValues: ["hidden-hit"],
        quickFilterExcludeHiddenColumns: false,
      });
      expect(table.selectors.visibleRowIds()).toEqual([1]);

      // OR logic matches either row.
      table.api.setFilterModel({
        items: [],
        quickFilterValues: ["jose", "420"],
        quickFilterLogicOperator: "or",
      });
      expect(table.selectors.visibleRowIds()).toEqual([1, 2]);
    } finally {
      stop();
    }
  });
});
