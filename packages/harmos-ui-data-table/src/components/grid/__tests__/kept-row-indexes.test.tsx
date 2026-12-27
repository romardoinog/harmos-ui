import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { TableContext } from "../../../core/table-context";
import selectPageRowIndexes from "../select-page-row-indexes";
import useShownRows from "../use-shown-rows";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("looking up kept row indexes on focus and edit changes", () => {
  it("reads 0 page row IDs on repeated focus changes over a stable 5,000-row page once the lookup exists", () => {
    const count = 5000;
    const rows = Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      name: `Row ${index + 1}`,
    }));
    const { table, start } = createTable({
      label: "ManyRows",
      rows,
      columns: [{ field: "name", editable: true }],
      pagination: false,
    });
    const stop = start();
    try {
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
        firstRowIndex: 0,
        lastRowIndex: 20,
        firstColumnIndex: 0,
        lastColumnIndex: 1,
      });

      // Warm the lookup once.
      expect(selectPageRowIndexes(table).get(1)).toBe(0);

      let shown: ReadonlyArray<number> = [];
      function Probe() {
        shown = useShownRows();
        return null;
      }

      // Repeated focus changes on a stable page perform 0 page row ID reads in selectKeptIndexes.
      // Update focus before mounting/rendering Probe so focus-repair subscribers do not pollute the count.
      table.store.setState({
        focused: { kind: "cell", id: 4500, field: "name" },
      });
      indexReads = 0;
      const firstView = render(
        <TableContext.Provider value={table}>
          <Probe />
        </TableContext.Provider>,
      );
      expect(shown).toContain(4499);
      expect(indexReads).toBe(0);
      firstView.unmount();

      table.store.setState({
        focused: { kind: "cell", id: 3000, field: "name" },
      });
      indexReads = 0;
      const secondView = render(
        <TableContext.Provider value={table}>
          <Probe />
        </TableContext.Provider>,
      );
      expect(shown).toContain(2999);
      expect(indexReads).toBe(0);

      // An edited row also remains rendered off screen alongside a different focused row.
      act(() => {
        table.api.startCellEditMode({ id: 4000, field: "name" });
        table.store.setState({
          focused: { kind: "cell", id: 3000, field: "name" },
        });
      });
      expect(shown).toContain(3999);
      expect(shown).toContain(2999);
      secondView.unmount();
    } finally {
      stop();
    }
  });

  it("updates kept focused and edited row indexes after reordering and paging", () => {
    const rows = Array.from({ length: 10 }, (_, index) => ({
      id: index + 1,
      name: `Row ${String(index + 1).padStart(2, "0")}`,
    }));
    const { table, start } = createTable({
      label: "Reordered",
      rows,
      columns: [{ field: "name", editable: true }],
      pageSizeOptions: [5, 10],
      initialState: { pagination: { paginationModel: { pageSize: 10 } } },
    });
    const stop = start();
    try {
      vi.spyOn(table.selectors, "renderRange").mockReturnValue({
        firstRowIndex: 0,
        lastRowIndex: 2,
        firstColumnIndex: 0,
        lastColumnIndex: 1,
      });

      let shown: ReadonlyArray<number> = [];
      function Probe() {
        shown = useShownRows();
        return null;
      }

      render(
        <TableContext.Provider value={table}>
          <Probe />
        </TableContext.Provider>,
      );

      act(() => {
        table.api.startCellEditMode({ id: 9, field: "name" });
        table.store.setState({
          focused: { kind: "cell", id: 8, field: "name" },
        });
      });
      // Initial order [1..10]: id 8 is index 7, id 9 is index 8.
      expect(shown).toEqual([0, 1, 7, 8]);

      // Sort descending [10..1]: id 9 is index 1, id 8 is index 2.
      act(() => table.api.setSortModel([{ field: "name", sort: "desc" }]));
      expect(shown).toEqual([0, 1, 2]);

      // Switch to page size 5, page 1 -> ids [5, 4, 3, 2, 1]; focus id 1 (index 4).
      act(() => {
        table.api.setPaginationModel({ page: 1, pageSize: 5 });
        table.store.setState({
          focused: { kind: "cell", id: 1, field: "name" },
        });
      });
      expect(shown).toEqual([0, 1, 4]);
    } finally {
      stop();
    }
  });
});
