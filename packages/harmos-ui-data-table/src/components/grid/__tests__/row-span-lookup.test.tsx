import { createRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { TableContext } from "../../../core/table-context";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import ShellProvider from "../../shell/ShellProvider";
import GridCell from "../GridCell";
import selectPageRowIndexes from "../select-page-row-indexes";
import useShownRows from "../use-shown-rows";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const LARGE_COUNT = 100_000;

function makeLargeRows() {
  return Array.from({ length: LARGE_COUNT }, (_, index) => ({
    id: index + 1,
    // One continuous span from row 1 through row 95,000.
    group: index < 95_000 ? "G" : `tail-${index}`,
    label: `Row ${index + 1}`,
  }));
}

describe("row span origin and height index lookups", () => {
  it("performs 1 pageRowIds read in addSpanOrigins and 0 in getSpanHeight on a warmed 18-row window of 100,000 rows", () => {
    const { table, start } = createTable({
      label: "LargeSpans",
      rows: makeLargeRows(),
      columns: [{ field: "group" }, { field: "label" }],
      rowSpanning: true,
      pagination: false,
    });
    const stop = start();
    try {
      // Position the render range to an 18-row window near row 90,000.
      const windowStart = 90_000;
      const windowEnd = 90_018;
      const rawIds = table.selectors.pageRowIds();
      let indexReads = 0;
      const proxiedIds = new Proxy(rawIds, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) {
            indexReads++;
          }
          return Reflect.get(target, prop, receiver);
        },
      });
      vi.spyOn(table.selectors, "pageRowIds").mockReturnValue(proxiedIds);
      vi.spyOn(table.selectors, "renderRange").mockReturnValue({
        firstRowIndex: windowStart,
        lastRowIndex: windowEnd,
        firstColumnIndex: 0,
        lastColumnIndex: 2,
      });

      // Warm the span lookup, row positions, and the page-row-index map once.
      const span = table.selectors.spans().getSpan(1, "group");
      expect(span?.rows).toBe(95_000);
      expect(selectPageRowIndexes(table).get(1)).toBe(0);
      expect(table.selectors.rowPositions().heights.length).toBe(LARGE_COUNT);

      let shown: ReadonlyArray<number> = [];
      function ShownProbe() {
        shown = useShownRows();
        return null;
      }
      function CellProbe() {
        return (
          <GridCell
            id={1}
            field="group"
            index={0}
            width={120}
            side={null}
            inset={0}
            colSpan={1}
            rowSpan={span?.rows ?? 1}
            isCard={false}
          />
        );
      }

      // First render warms component-level selectors (e.g. tab stop).
      const { rerender } = render(
        <TableContext.Provider value={table}>
          <ShellProvider>
            <ShownProbe />
            <CellProbe />
          </ShellProvider>
        </TableContext.Provider>,
      );

      // Origin row 0 is included alongside the 18-row window [90000..90017].
      expect(shown[0]).toBe(0);
      expect(shown.length).toBe(19);

      // On the warmed window: addSpanOrigins performs 1 pageRowIds read.
      indexReads = 0;
      rerender(
        <TableContext.Provider value={table}>
          <ShellProvider>
            <ShownProbe />
          </ShellProvider>
        </TableContext.Provider>,
      );
      expect(shown[0]).toBe(0);
      expect(shown.length).toBe(19);
      expect(indexReads).toBe(1);

      // On the warmed window: getSpanHeight in GridCell performs 0 pageRowIds reads.
      indexReads = 0;
      rerender(
        <TableContext.Provider value={table}>
          <ShellProvider>
            <CellProbe />
          </ShellProvider>
        </TableContext.Provider>,
      );
      expect(indexReads).toBe(0);
    } finally {
      stop();
    }
  });

  it("retains accurate span origins and heights after sorting, filtering, and paging", () => {
    const rows = [
      { id: 1, group: "A", score: 3 },
      { id: 2, group: "A", score: 1 },
      { id: 3, group: "B", score: 2 },
      { id: 4, group: "B", score: 4 },
    ];
    const columns = [
      { field: "group", headerName: "Group" },
      { field: "score", headerName: "Score", type: "number" as const },
    ];
    const apiRef = createRef<DataTableApi>();

    render(
      <DataTable
        label="Spanned"
        rows={rows}
        columns={columns}
        rowSpanning
        pageSizeOptions={[2, 4]}
        initialState={{ pagination: { paginationModel: { pageSize: 4 } } }}
        apiRef={apiRef}
      />,
    );
    const api = () => {
      if (apiRef.current == null) throw new Error("no api");
      return apiRef.current;
    };

    // Initial order: [1(A), 2(A), 3(B), 4(B)] -> row 1 spans 2 rows (88px).
    expect(api().getCellElement(1, "group")?.style.height).toBe("88px");
    expect(api().getCellElement(3, "group")?.style.height).toBe("88px");

    // Sort by score asc -> order [2(A), 3(B), 1(A), 4(B)] -> no adjacent duplicates.
    act(() => api().setSortModel([{ field: "score", sort: "asc" }]));
    expect(api().getCellElement(2, "group")?.style.height).toBe("");
    expect(api().getCellElement(1, "group")?.style.height).toBe("");

    // Filter to group B -> [3(B), 4(B)] -> row 3 spans 2 rows (88px).
    act(() =>
      api().setFilterModel({
        items: [{ field: "group", operator: "equals", value: "B" }],
      }),
    );
    expect(api().getCellElement(3, "group")?.style.height).toBe("88px");

    // Clear filter and sort, page size 2 -> page 0 has [1(A), 2(A)] (span 2), page 1 has [3(B), 4(B)] (span 2).
    act(() => {
      api().setFilterModel({ items: [] });
      api().setSortModel([]);
      api().setPaginationModel({ page: 1, pageSize: 2 });
    });
    expect(api().getCellElement(3, "group")?.style.height).toBe("88px");
  });
});
