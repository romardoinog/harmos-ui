import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { selectSelectAllState } from "../utils/select-all-rows";
import selectSelectedCount from "../utils/select-selected-count";

const LARGE_COUNT = 100_000;
const LARGE_ROWS = Array.from({ length: LARGE_COUNT }, (_, index) => ({
  id: index + 1,
  name: `Row ${index + 1}`,
}));

describe("selection summary performance without full scans", () => {
  it("calls isRowSelectable at most twice in the header per selection change with 100,000 rows", () => {
    const isRowSelectable = vi.fn(() => true);
    const { table, start } = createTable({
      label: "Large",
      rows: LARGE_ROWS,
      columns: [{ field: "name" }],
      checkboxSelection: true,
      isRowSelectable,
    });
    const stop = start();
    try {
      expect(selectSelectAllState(table)).toBe("none");

      table.api.selectRow(1, true);
      isRowSelectable.mockClear();
      expect(selectSelectAllState(table)).toBe("some");
      expect(isRowSelectable.mock.calls.length).toBeLessThanOrEqual(2);

      table.api.selectRow(2, true);
      isRowSelectable.mockClear();
      expect(selectSelectAllState(table)).toBe("some");
      expect(isRowSelectable.mock.calls.length).toBeLessThanOrEqual(2);
    } finally {
      stop();
    }
  });

  it("computes the footer count for a select-all exclude model with zero getRow calls", () => {
    const { table, start } = createTable({
      label: "Large",
      rows: LARGE_ROWS,
      columns: [{ field: "name" }],
      checkboxSelection: true,
    });
    const stop = start();
    try {
      const getRowSpy = vi.spyOn(table.api, "getRow");
      table.api.setRowSelectionModel({ type: "exclude", ids: new Set() });

      expect(selectSelectedCount(table)).toBe(LARGE_COUNT);
      expect(getRowSpy).toHaveBeenCalledTimes(0);

      table.api.setRowSelectionModel({
        type: "exclude",
        ids: new Set([1, 2, 3]),
      });
      expect(selectSelectedCount(table)).toBe(LARGE_COUNT - 3);
      expect(getRowSpy).toHaveBeenCalledTimes(0);
    } finally {
      stop();
    }
  });

  it("keeps header states and footer counts accurate for include, exclude, filtered, and page-only selection", () => {
    const rows = [
      { id: 1, team: "a", allow: true },
      { id: 2, team: "a", allow: false },
      { id: 3, team: "b", allow: true },
      { id: 4, team: "b", allow: true },
    ];
    const { table, start } = createTable({
      label: "Small",
      rows,
      columns: [{ field: "team" }],
      checkboxSelection: true,
      pageSizeOptions: [2, 10],
      initialState: { pagination: { paginationModel: { pageSize: 2 } } },
      isRowSelectable: ({ row }) => (row as (typeof rows)[number]).allow,
    });
    const stop = start();
    try {
      // Include model: none -> some -> all selectable rows.
      expect(selectSelectAllState(table)).toBe("none");
      expect(selectSelectedCount(table)).toBe(0);

      table.api.selectRow(1, true);
      expect(selectSelectAllState(table)).toBe("some");
      expect(selectSelectedCount(table)).toBe(1);

      table.api.setRowSelectionModel({
        type: "include",
        ids: new Set([1, 3, 4]),
      });
      expect(selectSelectAllState(table)).toBe("all");
      expect(selectSelectedCount(table)).toBe(3);

      // Exclude model: excludes row 1 -> 2 selectable rows left (3 and 4).
      table.api.setRowSelectionModel({ type: "exclude", ids: new Set([1]) });
      expect(selectSelectAllState(table)).toBe("some");
      expect(selectSelectedCount(table)).toBe(2);

      // Filtered to team "b" (rows 3 and 4, both selected under exclude [1]).
      table.api.setFilterModel({
        items: [{ field: "team", operator: "equals", value: "b" }],
      });
      expect(selectSelectAllState(table)).toBe("all");
      expect(selectSelectedCount(table)).toBe(2);
    } finally {
      stop();
    }

    // Page-only selection (checkboxSelectionVisibleOnly).
    const pageOnly = createTable({
      label: "PageOnly",
      rows,
      columns: [{ field: "team" }],
      checkboxSelection: true,
      checkboxSelectionVisibleOnly: true,
      pageSizeOptions: [2, 10],
      initialState: { pagination: { paginationModel: { pageSize: 2 } } },
      isRowSelectable: ({ row }) => (row as (typeof rows)[number]).allow,
    });
    const stopPage = pageOnly.start();
    try {
      // Page 0 has rows 1 (selectable) and 2 (not selectable).
      pageOnly.table.api.selectRow(1, true);
      expect(selectSelectAllState(pageOnly.table)).toBe("all");
      expect(selectSelectedCount(pageOnly.table)).toBe(1);

      pageOnly.table.api.setPage(1);
      expect(selectSelectAllState(pageOnly.table)).toBe("none");
    } finally {
      stopPage();
    }
  });
});
