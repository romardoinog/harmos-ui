import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { addMeasuredHeights } from "../utils/measured-heights";
import selectRowPositions from "../utils/select-row-positions";

const ROWS = [
  { id: 1, name: "a" },
  { id: 2, name: "b" },
  { id: 3, name: "c" },
];

const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

describe("a row move while updates wait for throttleRowsMs", () => {
  it.each<{ method: string; move: (api: Table["api"]) => unknown }>([
    { method: "setRowIndex", move: (api) => api.setRowIndex(3, 0) },
    {
      method: "setRowPosition",
      move: (api) => api.setRowPosition(3, 1, "above"),
    },
  ])("keeps the updates with $method", async ({ move }) => {
    const { table, start } = createTable({
      label: "Items",
      rows: ROWS,
      columns: [{ field: "name" }],
      throttleRowsMs: 2000,
    });
    stops.push(start());
    // Named objects, because the type of an update does not list the fields of a row.
    const first = { id: 4, name: "d" };
    const changed = { id: 1, name: "changed" };
    const removed = { id: 2, _action: "delete" as const };
    const added = { id: 5, name: "e" };
    // The first call applies at once and starts the wait. The second one waits.
    table.api.updateRows([first]);
    table.api.updateRows([changed, removed, added]);

    await move(table.api);
    await vi.advanceTimersByTimeAsync(2000);

    expect(table.api.getAllRowIds()).toEqual([3, 1, 4, 5]);
    expect(table.api.getRow(1)).toMatchObject({ name: "changed" });
  });
});

describe("incremental row position updates after height measurements", () => {
  it("updates 8 measured rows on a settled 100,000-row page without copying the settled map or recomputing unchanged rows", () => {
    const count = 100_000;
    const rows = Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      name: `r${index + 1}`,
    }));

    // Track iterations/copies on the settled measurement map.
    let settledCopies = 0;
    const settled = new Map<RowId, number>();
    for (let i = 1; i <= 5000; i++) settled.set(i, 50);
    const trackedSettled = new Proxy(settled, {
      get(target, prop, receiver) {
        if (
          prop === Symbol.iterator ||
          prop === "entries" ||
          prop === "forEach" ||
          prop === "keys" ||
          prop === "values"
        ) {
          settledCopies++;
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });

    const controller = createTable({
      label: "BigAuto",
      rows,
      columns: [{ field: "name" }],
      pagination: false,
      getRowHeight: () => "auto",
      getEstimatedRowHeight: () => 44,
    });
    stops.push(controller.start());
    const { table } = controller;

    table.store.setState({ measuredRowHeights: trackedSettled });
    const beforePositions = selectRowPositions(table);

    // Apply a batch of 8 measurements near the end of the 100,000-row page.
    const firstChangedIndex = 99_900;
    const batch = new Map<RowId, number>();
    for (let i = 0; i < 8; i++) {
      batch.set(firstChangedIndex + 1 + i, 60 + i * 2);
    }
    settledCopies = 0;
    const patched = addMeasuredHeights(trackedSettled, batch);
    expect(settledCopies).toBe(0);

    // Count how many rows read `measuredHeights.get` during the incremental recomputation.
    let heightReads = 0;
    const spyGet = vi.spyOn(patched, "get").mockImplementation(function (
      this: ReadonlyMap<RowId, number>,
      id: RowId,
    ) {
      heightReads++;
      return Map.prototype.has.call(batch, id)
        ? batch.get(id)
        : settled.get(id);
    });

    table.store.setState({ measuredRowHeights: patched });
    const incremental = selectRowPositions(table);
    spyGet.mockRestore();

    expect(settledCopies).toBe(0);
    // At most 8 rows run `getFullHeight` (no scan of all 100,000 rows).
    expect(heightReads).toBeLessThanOrEqual(8);
    // Every top before `firstChangedIndex` is untouched.
    expect(incremental.tops[firstChangedIndex - 1]).toBe(
      beforePositions.tops[firstChangedIndex - 1],
    );
    expect(incremental.tops[firstChangedIndex]).toBe(
      beforePositions.tops[firstChangedIndex],
    );
    expect(incremental.tops[firstChangedIndex + 1]).not.toBe(
      beforePositions.tops[firstChangedIndex + 1],
    );

    // Deep-equals a full recomputation from a plain Map.
    const fullMap = new Map(settled);
    for (const [id, height] of batch) fullMap.set(id, height);
    const fresh = createTable({
      label: "BigAutoFull",
      rows,
      columns: [{ field: "name" }],
      pagination: false,
      getRowHeight: () => "auto",
      getEstimatedRowHeight: () => 44,
    });
    stops.push(fresh.start());
    fresh.table.store.setState({ measuredRowHeights: fullMap });
    const full = selectRowPositions(fresh.table);

    expect(incremental).toEqual(full);
  });

  it("matches full recomputation after page changes and detail panel changes", () => {
    const rows = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      name: `r${index + 1}`,
    }));
    const props = {
      label: "Panels",
      rows,
      columns: [{ field: "name" }],
      pageSizeOptions: [4, 12],
      initialState: { pagination: { paginationModel: { pageSize: 4 } } },
      getRowHeight: () => "auto" as const,
      getEstimatedRowHeight: () => 40,
      getDetailPanelContent: () => "detail",
      getDetailPanelHeight: () => 120,
    };
    const incrementalTable = createTable(props);
    stops.push(incrementalTable.start());
    const fullTable = createTable(props);
    stops.push(fullTable.start());

    // Measure row 2 on page 0 and open detail panel on row 1.
    const m1 = addMeasuredHeights(
      incrementalTable.table.store.getState().measuredRowHeights,
      new Map([[2, 75]]),
    );
    incrementalTable.table.store.setState({ measuredRowHeights: m1 });
    incrementalTable.table.api.setExpandedDetailPanels(new Set([1]));
    selectRowPositions(incrementalTable.table);

    fullTable.table.store.setState({ measuredRowHeights: new Map([[2, 75]]) });
    fullTable.table.api.setExpandedDetailPanels(new Set([1]));
    expect(selectRowPositions(incrementalTable.table)).toEqual(
      selectRowPositions(fullTable.table),
    );

    // Switch to page 1 and measure row 6.
    incrementalTable.table.api.setPage(1);
    const m2 = addMeasuredHeights(
      incrementalTable.table.store.getState().measuredRowHeights,
      new Map([[6, 90]]),
    );
    incrementalTable.table.store.setState({ measuredRowHeights: m2 });

    fullTable.table.api.setPage(1);
    fullTable.table.store.setState({
      measuredRowHeights: new Map([
        [2, 75],
        [6, 90],
      ]),
    });

    expect(selectRowPositions(incrementalTable.table)).toEqual(
      selectRowPositions(fullTable.table),
    );
  });
});
