import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type ColumnGroup } from "../../columns/types";
import { type PivotModel } from "../../pivoting/types";
import { ROOT_ROW_ID } from "../../rows/types";
import {
  type DataSource,
  type DataSourceCache,
  type DataSourceError,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";

type Table = ReturnType<typeof createTable>["table"];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "total", type: "number" },
];

const PAGE: GetRowsResponse = {
  rows: [
    { id: 2, name: "b", total: 2 },
    { id: 1, name: "a", total: 1 },
  ],
  rowCount: 30,
};

const PIVOT: PivotModel = {
  rows: [{ field: "name" }],
  columns: [{ field: "quarter" }],
  values: [{ field: "total", aggFunc: "sum" }],
};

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

function serve(response: GetRowsResponse = PAGE) {
  return vi.fn(
    (_params: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve(response),
  );
}

async function mount(
  dataSource: DataSource,
  props: Partial<DataTableProps> = {},
) {
  const controller = createTable({
    label: "Server",
    columns: COLUMNS,
    dataSource,
    pageSizeOptions: [10],
    initialState: { pagination: { paginationModel: { pageSize: 10 } } },
    ...props,
  });
  stops.push(controller.start());
  await settle();
  return controller;
}

function visible(table: Table) {
  return [...table.selectors.visibleRowIds()];
}

async function goToPage(table: Table, page: number) {
  table.api.setPaginationModel({ page, pageSize: 10 });
  await settle();
}

describe("data source requests", () => {
  it("asks for the first page when the table appears", async () => {
    const getRows = serve();

    await mount({ getRows });

    expect(getRows).toHaveBeenCalledTimes(1);
    expect(getRows.mock.calls[0]?.[0]).toMatchObject({
      sortModel: [],
      filterModel: { items: [] },
      paginationModel: { page: 0, pageSize: 10 },
      start: 0,
      end: 9,
      groupKeys: [],
      groupFields: [],
      aggregationModel: {},
      pivotModel: null,
    });
  });

  it("shows the rows of the server without its own sort or filter", async () => {
    const { table } = await mount(
      { getRows: serve() },
      {
        sortModel: [{ field: "name", sort: "asc" }],
        filterModel: {
          items: [{ field: "name", operator: "equals", value: "a" }],
        },
      },
    );

    expect(visible(table)).toEqual([2, 1]);
    expect(table.api.getRowCount()).toBe(30);
  });

  it.each([
    {
      name: "sort",
      run: (api: Table["api"]) =>
        api.setSortModel([{ field: "name", sort: "desc" }]),
      params: { sortModel: [{ field: "name", sort: "desc" }] },
    },
    {
      name: "filter",
      run: (api: Table["api"]) =>
        api.setFilterModel({
          items: [{ field: "name", operator: "contains", value: "a" }],
        }),
      params: {
        filterModel: {
          items: [{ field: "name", operator: "contains", value: "a" }],
        },
      },
    },
    {
      name: "page",
      run: (api: Table["api"]) =>
        api.setPaginationModel({ page: 1, pageSize: 10 }),
      params: { start: 10, end: 19 },
    },
  ])("asks again when the $name changes", async ({ run, params }) => {
    const getRows = serve();
    const { table } = await mount({ getRows });

    run(table.api);
    await settle();

    expect(getRows).toHaveBeenCalledTimes(2);
    expect(getRows.mock.lastCall?.[0]).toMatchObject(params);
  });

  it.each([
    { keep: false, ids: [] },
    { keep: true, ids: [2, 1] },
  ])(
    "handles the old rows during a request with keep $keep",
    async ({ keep, ids }) => {
      const getRows = serve();
      const { table } = await mount(
        { getRows },
        { dataSourceKeepPreviousData: keep },
      );
      getRows.mockReturnValueOnce(new Promise(() => undefined));

      await goToPage(table, 1);

      expect(table.store.getState().loadingBranches.has(ROOT_ROW_ID)).toBe(
        true,
      );
      expect(visible(table)).toEqual(ids);
    },
  );

  it("clears the old rows after a failed request", async () => {
    const getRows = serve();
    const { table } = await mount(
      { getRows },
      { dataSourceKeepPreviousData: true },
    );
    getRows.mockRejectedValueOnce(new Error("offline"));

    await goToPage(table, 1);

    expect(visible(table)).toEqual([]);
    expect(table.store.getState().loadingBranches.size).toBe(0);
  });

  it("reports a failed request, which fetchRows can repeat", async () => {
    const cause = new Error("offline");
    const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
    const getRows = serve();
    getRows.mockRejectedValueOnce(cause);
    const { table } = await mount({ getRows }, { onDataSourceError });
    const error = onDataSourceError.mock.calls[0]?.[0];
    if (error?.type !== "getRows") throw new Error("No getRows error");

    expect(error.cause).toBe(cause);
    expect(error.params).toMatchObject({ start: 0, end: 9 });

    await table.api.dataSource.fetchRows(ROOT_ROW_ID, error.params);
    await settle();

    expect(visible(table)).toEqual([2, 1]);
  });
});

describe("data source cache", () => {
  it.each([
    { name: "an answer", cache: undefined, wait: 0, calls: 2 },
    { name: "an old answer", cache: undefined, wait: 300_001, calls: 3 },
    { name: "nothing with null", cache: null, wait: 0, calls: 3 },
  ])("keeps $name", async ({ cache, wait, calls }) => {
    const getRows = serve();
    const { table } = await mount({ getRows }, { dataSourceCache: cache });
    await goToPage(table, 1);
    await vi.advanceTimersByTimeAsync(wait);

    await goToPage(table, 0);

    expect(getRows).toHaveBeenCalledTimes(calls);
  });

  it("asks a cache of the app before the server", async () => {
    const cache: DataSourceCache = {
      get: () => PAGE,
      set: () => undefined,
      clear: () => undefined,
    };
    const getRows = serve();

    const { table } = await mount({ getRows }, { dataSourceCache: cache });

    expect(getRows).not.toHaveBeenCalled();
    expect(visible(table)).toEqual([2, 1]);
  });

  it("stores an answer in a cache of the app", async () => {
    const set = vi.fn();
    const cache: DataSourceCache = { get: () => null, set, clear: vi.fn() };

    await mount({ getRows: serve() }, { dataSourceCache: cache });

    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ start: 0 }),
      expect.objectContaining({ rows: PAGE.rows }),
    );
  });

  it.each([
    {
      name: "clearCache",
      run: async (api: Table["api"]) => {
        api.dataSource.clearCache();
        await api.dataSource.fetchRows();
      },
    },
    {
      name: "skipCache",
      run: (api: Table["api"]) =>
        api.dataSource.fetchRows(ROOT_ROW_ID, { skipCache: true }),
    },
  ])("asks the server again after $name", async ({ run }) => {
    const getRows = serve();
    const { table } = await mount({ getRows });

    await run(table.api);
    await settle();

    expect(getRows).toHaveBeenCalledTimes(2);
  });

  it("asks again in the background with dataSourceRevalidateMs", async () => {
    const getRows = serve();
    const { table } = await mount(
      { getRows },
      { dataSourceRevalidateMs: 5000, dataSourceCache: null },
    );
    getRows.mockResolvedValue({ rows: [{ id: 9, name: "z" }], rowCount: 1 });

    await vi.advanceTimersByTimeAsync(5000);

    expect(visible(table)).toEqual([9]);
  });
});

describe("data source row update", () => {
  const params = {
    rowId: 1,
    updatedRow: { id: 1, name: "new" },
    previousRow: { id: 1, name: "a" },
  };

  it("merges the saved row and clears the cache", async () => {
    const getRows = serve();
    const updateRow = vi.fn(() => Promise.resolve({ id: 1, name: "new" }));
    const { table } = await mount({ getRows, updateRow });
    await goToPage(table, 1);
    await goToPage(table, 0);

    await table.api.dataSource.editRow(params);

    expect(updateRow).toHaveBeenCalledWith(params);
    expect(table.api.getRow(1)).toEqual({ id: 1, name: "new", total: 1 });

    await goToPage(table, 1);

    expect(getRows).toHaveBeenCalledTimes(3);
  });

  it("stores the object itself for a replacement", async () => {
    const row = { id: 1, name: "new" };
    const { table } = await mount({
      getRows: serve(),
      updateRow: () => Promise.resolve({ _action: "replace" as const, row }),
    });

    await table.api.dataSource.editRow(params);

    expect(table.api.getRow(1)).toBe(row);
  });

  it("returns null without updateRow", async () => {
    const { table } = await mount({ getRows: serve() });

    await expect(table.api.dataSource.editRow(params)).resolves.toBeNull();
  });

  it("reports a failed save", async () => {
    const cause = new Error("offline");
    const onDataSourceError = vi.fn();
    const { table } = await mount(
      { getRows: serve(), updateRow: () => Promise.reject(cause) },
      { onDataSourceError },
    );

    await table.api.dataSource.editRow(params).catch(() => null);

    expect(onDataSourceError).toHaveBeenCalledWith({
      type: "updateRow",
      rowId: 1,
      cause,
    });
  });
});

function serveLevels() {
  return vi.fn(
    (params: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows:
          params.groupKeys.length === 0
            ? [{ id: "ann", name: "Ann", kids: 1 }]
            : [{ id: "bea", name: "Bea", kids: 0 }],
        rowCount: 1,
      }),
  );
}

const LEVELS = {
  getGroupKey: (row: object) => String(Reflect.get(row, "name")),
  getChildrenCount: (row: object) => Number(Reflect.get(row, "kids")),
};

describe("server-side tree and groups", () => {
  it.each([1, -1])("marks a row with %i children as a group", async (kids) => {
    const getRows = serve({ rows: [{ id: "ann", name: "Ann", kids }] });

    const { table } = await mount({ getRows, ...LEVELS }, { treeData: true });

    expect(table.api.getRowNode("ann")).toMatchObject({
      type: "group",
      serverChildrenCount: kids,
    });
    expect(getRows).toHaveBeenCalledTimes(1);
  });

  it("loads the children with the group keys and keeps them on a refetch", async () => {
    const getRows = serveLevels();
    const { table } = await mount({ getRows, ...LEVELS }, { treeData: true });

    await table.api.dataSource.fetchRows("ann");
    await settle();

    expect(getRows.mock.lastCall?.[0].groupKeys).toEqual(["Ann"]);
    expect(table.api.getRowNode("bea")?.parentId).toBe("ann");
    expect(table.store.getState().serverGroupKeys.get("ann")).toBe("Ann");

    await table.api.dataSource.fetchRows(ROOT_ROW_ID, { skipCache: true });
    await settle();

    expect(table.api.getRowNode("bea")?.parentId).toBe("ann");
  });

  it("loads the groups that start open", async () => {
    const getRows = serveLevels();

    const { table } = await mount(
      { getRows, ...LEVELS },
      { treeData: true, defaultGroupingExpansionDepth: -1 },
    );

    expect(visible(table)).toEqual(["ann", "bea"]);
  });

  it("reports the failed request of a group", async () => {
    const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
    const getRows = serveLevels();
    const { table } = await mount(
      { getRows, ...LEVELS },
      { treeData: true, onDataSourceError },
    );
    getRows.mockRejectedValueOnce(new Error("offline"));

    await table.api.dataSource.fetchRows("ann").catch(() => undefined);
    await settle();
    const error = onDataSourceError.mock.calls[0]?.[0];
    if (error?.type !== "getRows") throw new Error("No getRows error");

    expect(error.params.groupKeys).toEqual(["Ann"]);
    expect(table.store.getState().branchErrors.has("ann")).toBe(true);
  });

  it("sends the fields of the row grouping", async () => {
    const getRows = serveLevels();

    await mount({ getRows, ...LEVELS }, { rowGroupingModel: ["name"] });

    expect(getRows.mock.calls[0]?.[0]).toMatchObject({
      groupFields: ["name"],
      groupKeys: [],
    });
  });
});

describe("server-side aggregation and pivoting", () => {
  const response: GetRowsResponse = {
    ...PAGE,
    aggregateRow: { sumOfTotal: 99 },
  };

  it.each([
    { name: "with functions", functions: { sum: {} }, value: 99 },
    { name: "without functions", functions: undefined, value: undefined },
  ])("reads the aggregate row $name", async ({ functions, value }) => {
    const getRows = serve(response);
    const { table } = await mount(
      {
        getRows,
        getAggregatedValue: (row) => Reflect.get(row, "sumOfTotal"),
      },
      {
        aggregationModel: { total: "sum" },
        aggregationFunctions: functions,
      },
    );

    expect(getRows.mock.calls[0]?.[0].aggregationModel).toEqual({
      total: "sum",
    });
    expect(table.selectors.aggregation().get(ROOT_ROW_ID)?.total?.value).toBe(
      value,
    );
  });

  it("shows the pivot columns in the order of the server", async () => {
    const getRows = serve({
      rows: [{ id: 1, name: "a", "Q2|total": 20, "Q1|total": 10 }],
      rowCount: 1,
      pivotColumns: [
        { group: "Q2", key: "Q2" },
        { group: "Q1", key: "Q1" },
      ],
    });

    const { table } = await mount(
      { getRows },
      {
        pivotModel: PIVOT,
        pivotActive: true,
        aggregationFunctions: { sum: {} },
        pivotingColDef: (field, path) => ({
          field: [...path, field].join("|"),
        }),
      },
    );

    const titles = table.selectors
      .columnGroups()
      .map((group: ColumnGroup) => group.headerName ?? group.groupId);
    expect(getRows.mock.calls[0]?.[0].pivotModel).toEqual(PIVOT);
    expect(titles).toEqual(["Q2", "Q1"]);
    expect(table.api.getColumn("Q1|total")).not.toBeNull();
  });
});

function serveSlices(rowCount: number) {
  return vi.fn(
    ({ start }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: Array.from({ length: 10 }, (_, index) => ({
          id: start + index,
          name: `row ${start + index}`,
        })),
        rowCount,
      }),
  );
}

describe("lazy loading", () => {
  it("lists every row of a known count in one list", async () => {
    const { table } = await mount(
      { getRows: serveSlices(30) },
      { lazyLoading: true },
    );

    expect(visible(table)).toHaveLength(30);
    expect(table.api.getRow(0)).not.toBeNull();
  });

  it("loads the next rows at the end while the count is unknown", async () => {
    const getRows = serveSlices(-1);
    const { table } = await mount({ getRows }, { lazyLoading: true });

    table.events.publish("rowsScrollEnd", { visibleRowsCount: 10 });
    await settle();

    expect(getRows.mock.lastCall?.[0].start).toBe(10);
    expect(visible(table)).toHaveLength(20);
  });

  it("stops after an answer without rows", async () => {
    const getRows = serveSlices(-1);
    const { table } = await mount({ getRows }, { lazyLoading: true });
    getRows.mockResolvedValue({ rows: [], rowCount: -1 });
    table.events.publish("rowsScrollEnd", { visibleRowsCount: 10 });
    await settle();

    table.events.publish("rowsScrollEnd", { visibleRowsCount: 10 });
    await settle();

    expect(getRows).toHaveBeenCalledTimes(2);
  });
});
