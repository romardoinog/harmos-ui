import { afterEach, beforeEach, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type GetRowsParams, type GetRowsResponse } from "../types";

const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

async function settle() {
  await vi.advanceTimersByTimeAsync(1000);
}

it("loads a lazy list again if the app sets a lower row count than it has rows", async () => {
  let ids = Array.from({ length: 10 }, (_, index) => index);
  const getRows = vi.fn(
    ({ start, end }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: ids
          .slice(start, end + 1)
          .map((id) => ({ id, name: `row ${id}` })),
        rowCount: ids.length,
      }),
  );
  const { table, start } = createTable({
    label: "Server",
    columns: [{ field: "name" }],
    dataSource: { getRows },
    lazyLoading: true,
    lazyLoadingRequestThrottleMs: 20,
    pageSizeOptions: [10],
  });
  // Lazy loading asks for nothing in a table without a height.
  const viewport = document.createElement("div");
  Object.defineProperties(viewport, {
    clientWidth: { get: () => 800 },
    clientHeight: { get: () => 2000 },
  });
  table.elements.viewport = viewport;
  stops.push(start());
  await settle();
  expect(table.selectors.visibleRowIds()).toEqual(ids);
  expect(table.api.getRowCount()).toBe(10);
  getRows.mockClear();

  ids = ids.slice(0, 4);
  table.api.setRowCount(4);
  await settle();

  expect(getRows).toHaveBeenCalled();
  expect(table.selectors.visibleRowIds()).toEqual([0, 1, 2, 3]);
  expect(table.api.getRowCount()).toBe(4);
});
