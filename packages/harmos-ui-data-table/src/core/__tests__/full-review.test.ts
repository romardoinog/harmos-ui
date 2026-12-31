import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type GetRowsParams,
  type GetRowsResponse,
} from "../../features/data-source/types";
import { type FilterModel } from "../../features/filtering/types";
import { type DataTableProps } from "../../types/props";
import createTable from "../create-table";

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

function setup(props: Partial<DataTableProps>) {
  const controller = createTable({
    label: "Items",
    columns: [{ field: "name" }],
    ...props,
  });
  stops.push(controller.start());
  return controller.table;
}

const FILTER: FilterModel = {
  items: [{ field: "name", operator: "contains", value: "row" }],
};

/** Starts a table whose server has 30 rows, and 100 rows with a filter. */
async function setupServer() {
  const getRows = vi.fn(
    ({ start, filterModel }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: Array.from({ length: 10 }, (_, index) => ({
          id: start + index,
          name: `row ${start + index}`,
        })),
        rowCount: filterModel.items.length === 0 ? 30 : 100,
      }),
  );
  const table = setup({ dataSource: { getRows }, pageSizeOptions: [10] });
  await settle();
  return { table, getRows };
}

describe("restoreState of a table with a data source", () => {
  it("keeps the loaded row count over an old one with the same filter", async () => {
    const { table } = await setupServer();
    const { api } = table;
    expect(api.getRowCount()).toBe(30);

    api.restoreState({
      filter: { filterModel: structuredClone(api.getFilterModel()) },
      pagination: {
        rowCount: 100,
        paginationModel: { page: 0, pageSize: 10 },
      },
    });
    await settle();

    expect(api.getRowCount()).toBe(30);
  });

  it("opens the saved page of another filter behind the pages of the current one", async () => {
    const { table, getRows } = await setupServer();
    const { api } = table;

    api.restoreState({
      filter: { filterModel: FILTER },
      pagination: {
        rowCount: 100,
        paginationModel: { page: 7, pageSize: 10 },
      },
    });
    await settle();

    expect(api.getPaginationModel()).toEqual({ page: 7, pageSize: 10 });
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 70 });
    expect(table.selectors.pageRowIds()[0]).toBe(70);
  });
});

describe("the column order after a pivot", () => {
  it("is the one from before, also if a pivot column moved", () => {
    const { api } = setup({
      columns: [
        { field: "region" },
        { field: "quarter" },
        { field: "amount", type: "number" },
        { field: "units", type: "number" },
      ],
      rows: [
        { id: 1, region: "North", quarter: "Q1", amount: 10, units: 1 },
        { id: 2, region: "North", quarter: "Q2", amount: 20, units: 2 },
      ],
      pivotModel: {
        rows: [{ field: "region" }],
        columns: [{ field: "quarter" }],
        values: [{ field: "amount", aggFunc: "sum" }],
      },
    });
    const listFields = () => api.getAllColumns().map(({ field }) => field);
    api.setColumnIndex("units", 0);
    const firstOrder = ["units", "region", "quarter", "amount"];
    expect(listFields()).toEqual(firstOrder);

    api.setPivotActive(true);
    const pivotFields = listFields();
    const lastField = pivotFields.at(-1);
    if (lastField === undefined) throw new Error("The pivot has no column.");
    const targetIndex = pivotFields.length - 2;
    api.setColumnIndex(lastField, targetIndex);
    expect(listFields().indexOf(lastField)).toBe(targetIndex);
    api.setPivotActive(false);

    expect(listFields()).toEqual(firstOrder);
  });
});

describe("subscribeEvent twice with the same handler", () => {
  it.each([
    { ended: "first", index: 0 },
    { ended: "second", index: 1 },
  ])(
    "still runs the handler once after the $ended subscription ends",
    ({ index }) => {
      const { api } = setup({ rows: [] });
      const handler = vi.fn();
      const ends = [
        api.subscribeEvent("densityChange", handler),
        api.subscribeEvent("densityChange", handler),
      ];

      ends[index]?.();
      api.setDensity("compact");

      expect(handler).toHaveBeenCalledTimes(1);
    },
  );
});
