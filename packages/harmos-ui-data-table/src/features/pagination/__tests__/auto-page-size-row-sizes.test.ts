import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type DataSource, type GetRowsParams } from "../../data-source/types";
import { addMeasuredHeights } from "../../row-layout/utils/measured-heights";

const ROWS = Array.from({ length: 100 }, (_, index) => ({
  id: index + 1,
  name: `Row ${index + 1}`,
}));

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
  vi.useRealTimers();
});

function mountWithViewport(
  viewportHeight: number,
  props: Partial<DataTableProps>,
) {
  let height = viewportHeight;
  const base: DataTableProps = {
    label: "Sized",
    rows: ROWS,
    columns: [{ field: "name" }],
    showToolbar: true,
    autoPageSize: true,
    ...props,
  };
  const controller = createTable(base);
  const viewport = document.createElement("div");
  Object.defineProperties(viewport, {
    clientHeight: { get: () => height },
    clientWidth: { get: () => 800 },
  });
  controller.table.elements.viewport = viewport;
  cleanUps.push(controller.start());
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...base, ...next });
  const resize = (nextHeight: number) => {
    height = nextHeight;
    controller.table.store.setState({ viewportHeight: nextHeight });
  };
  return { table: controller.table, update, resize };
}

describe("autoPageSize with row heights and spacing", () => {
  it("fits 6 rows for a 484px viewport, 44px header, 64px rows, and 8px spacing, and retains at least 1 row when taller than viewport", () => {
    const onPaginationModelChange = vi.fn();
    const { table, update } = mountWithViewport(484, {
      getRowHeight: () => 64,
      getRowSpacing: () => ({ top: 4, bottom: 4 }),
      onPaginationModelChange,
    });

    // 484 - 44 header = 440px free; each row is 64 + 8 = 72px -> 6 rows (432px <= 440px).
    expect(table.api.getPaginationModel().pageSize).toBe(6);

    onPaginationModelChange.mockClear();
    // Changing numeric row height adjusts page size with at most 1 paginationModelChange.
    const nextHeight = () => 100;
    const sameSpacing = () => ({ top: 4, bottom: 4 });
    update({
      getRowHeight: nextHeight,
      getRowSpacing: sameSpacing,
      onPaginationModelChange,
    });
    expect(table.api.getPaginationModel().pageSize).toBe(4);
    expect(onPaginationModelChange).toHaveBeenCalledTimes(1);

    // Repeating the same props emits 0 additional paginationModelChange events.
    onPaginationModelChange.mockClear();
    update({
      getRowHeight: nextHeight,
      getRowSpacing: sameSpacing,
      onPaginationModelChange,
    });
    expect(onPaginationModelChange).toHaveBeenCalledTimes(0);

    // A row taller than the available viewport retains at least 1 row.
    update({
      getRowHeight: () => 600,
      getRowSpacing: undefined,
      onPaginationModelChange,
    });
    expect(table.api.getPaginationModel().pageSize).toBe(1);
  });

  it("emits at most 1 change per resize, 0 for the same size, and at most 2 for a sort or filter", () => {
    const onPaginationModelChange = vi.fn();
    const { table, resize } = mountWithViewport(484, {
      getRowHeight: ({ id }) => (Number(id) <= 5 ? 88 : 44),
      onPaginationModelChange,
    });
    expect(table.api.getPaginationModel().pageSize).toBe(5);

    onPaginationModelChange.mockClear();
    resize(440);
    expect(onPaginationModelChange.mock.calls.length).toBeLessThanOrEqual(1);

    onPaginationModelChange.mockClear();
    resize(440);
    expect(onPaginationModelChange).toHaveBeenCalledTimes(0);

    onPaginationModelChange.mockClear();
    table.api.setSortModel([{ field: "name", sort: "desc" }]);
    expect(onPaginationModelChange.mock.calls.length).toBeLessThanOrEqual(2);

    onPaginationModelChange.mockClear();
    table.api.setFilterModel({
      items: [{ field: "name", operator: "contains", value: "1" }],
    });
    expect(onPaginationModelChange.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it("does not oscillate on a dataSource when the 10th row is 200px tall in 440px free space", async () => {
    vi.useFakeTimers();
    const serverRows = Array.from({ length: 20 }, (_, index) => ({
      id: index + 1,
      name: `Row ${index + 1}`,
      tall: index === 9,
    }));
    const requestedSizes: Array<number> = [];
    const getRows = vi.fn((params: GetRowsParams) => {
      const size = params.paginationModel?.pageSize ?? 0;
      requestedSizes.push(size);
      return Promise.resolve({
        rows: serverRows.slice(params.start, params.end + 1),
        rowCount: serverRows.length,
      });
    });
    const dataSource: DataSource = { getRows };

    const { table } = mountWithViewport(484, {
      rows: undefined,
      dataSource,
      getRowHeight: ({ row }) =>
        (row as (typeof serverRows)[number]).tall ? 200 : 44,
    });

    await vi.advanceTimersByTimeAsync(500);

    // First request asks for 10 rows (440/44), 10th row is 200px so it settles at 9 without returning to 10.
    expect(getRows).toHaveBeenCalledTimes(2);
    expect(requestedSizes).toEqual([10, 9]);
    expect(table.api.getPaginationModel().pageSize).toBe(9);
  });

  it("calls getRowHeight at most fittingRows + 1 times per measurement batch", () => {
    const getRowHeight = vi.fn(() => "auto" as const);
    const { table } = mountWithViewport(484, {
      getRowHeight,
      getEstimatedRowHeight: () => 44,
    });
    expect(table.api.getPaginationModel().pageSize).toBe(10);

    getRowHeight.mockClear();
    // Measure first 6 rows as 70px each -> 6 * 70 = 420 <= 440, 7th row (44px) -> 464 > 440 -> fits 6 rows.
    const batch = new Map<number, number>();
    for (let id = 1; id <= 6; id++) batch.set(id, 70);
    const next = addMeasuredHeights(
      table.store.getState().measuredRowHeights,
      batch,
    );
    table.store.setState({ measuredRowHeights: next });

    const pageSize = table.api.getPaginationModel().pageSize;
    expect(pageSize).toBe(6);

    // On a measurement batch where pageSize stays 6 (no page-layout recompute), only the fit runs:
    // at most fittingRows + 1 calls (7, not 100).
    getRowHeight.mockClear();
    const secondBatch = new Map<number, number>([[2, 72]]);
    table.store.setState({
      measuredRowHeights: addMeasuredHeights(
        table.store.getState().measuredRowHeights,
        secondBatch,
      ),
    });
    expect(table.api.getPaginationModel().pageSize).toBe(6);
    expect(getRowHeight.mock.calls.length).toBeLessThanOrEqual(pageSize + 1);
  });
});
