import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { ROOT_ROW_ID } from "../../rows/types";
import { getSkeletonId } from "../utils/node-ids";

vi.mock("../utils/node-ids", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../utils/node-ids")>();
  return { ...actual, getSkeletonId: vi.fn(actual.getSkeletonId) };
});

const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

describe("lazy loading of a long list", () => {
  it("does not build an id again for each row that is not loaded", async () => {
    const { table, start } = createTable({
      label: "Server",
      columns: [{ field: "name" }],
      lazyLoading: true,
      dataSource: {
        getRows: ({ start: from }) =>
          Promise.resolve({
            rows: Array.from({ length: 100 }, (_, index) => ({
              id: from + index,
              name: `row ${from + index}`,
            })),
            rowCount: 10_000,
          }),
      },
      initialState: { pagination: { paginationModel: { pageSize: 100 } } },
    });
    stops.push(start());
    await vi.advanceTimersByTimeAsync(1000);
    expect(table.selectors.visibleRowIds()).toHaveLength(10_000);
    vi.mocked(getSkeletonId).mockClear();

    await table.api.dataSource.fetchRows(ROOT_ROW_ID, {
      start: 100,
      end: 199,
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(table.selectors.visibleRowIds()[100]).toBe(100);
    expect(vi.mocked(getSkeletonId).mock.calls.length).toBeLessThanOrEqual(100);
  });
});
