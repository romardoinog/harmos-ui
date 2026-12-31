import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type FilterModel } from "../../filtering/types";
import { type RowId } from "../../rows/types";
import {
  type DataSource,
  type DataSourceError,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";

type Table = ReturnType<typeof createTable>["table"];

const PAGE_SIZE = 10;

/** High enough for about 45 rows of 44 pixels. */
const TALL_VIEW = 2000;

const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function settle() {
  await vi.advanceTimersByTimeAsync(1000);
}

/** Starts a table with a data source. A `viewportHeight` gives it a layout for lazy loading. */
function mount(
  dataSource: DataSource,
  props: Partial<DataTableProps> = {},
  viewportHeight: number | null = null,
) {
  const base: DataTableProps = {
    label: "Server",
    columns: [{ field: "name" }, { field: "price", type: "number" }],
    dataSource,
    pageSizeOptions: [PAGE_SIZE],
    lazyLoadingRequestThrottleMs: 20,
    ...props,
  };
  const controller = createTable(base);
  const { table } = controller;
  if (viewportHeight != null) {
    const viewport = document.createElement("div");
    Object.defineProperties(viewport, {
      clientWidth: { get: () => 800 },
      clientHeight: { get: () => viewportHeight },
    });
    table.elements.viewport = viewport;
  }
  let stopTable = controller.start();
  function stop() {
    stopTable();
    stopTable = () => {};
  }
  stops.push(stop);
  return {
    table,
    api: table.api,
    stop,
    restart() {
      stopTable = controller.start();
    },
    update: (next: Partial<DataTableProps>) =>
      controller.updateProps({ ...base, ...next }),
  };
}

/** An answer that arrives when the test calls `arrive`, or fails when it calls `fail`. */
function createPending<Value>(value: Value) {
  let arrive = () => {};
  let fail = () => {};
  const promise = new Promise<Value>((resolve, reject) => {
    arrive = () => resolve(value);
    fail = () => reject(new Error("offline"));
  });
  return { promise, arrive: () => arrive(), fail: () => fail() };
}

/** Lists the numbers from `from` up to, and not with, `to`. */
function range(from: number, to: number) {
  const length = Math.max(0, to - from);
  return Array.from({ length }, (_, index) => from + index);
}

const toRow = (id: number) => ({ id, name: `row ${id}` });

/** A server with a list of rows, which tells how many there are. */
function serveList(rowCount: number) {
  let ids = range(0, rowCount);
  const getRows = vi.fn(
    ({ start, end }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: ids.slice(start, end + 1).map(toRow),
        rowCount: ids.length,
      }),
  );
  function remove(id: number) {
    ids = ids.filter((other) => other !== id);
  }
  return { getRows, remove };
}

/** The update that takes a row out of the table. */
const toDelete = (id: RowId) => ({ id, _action: "delete" as const });

const visible = (table: Table) => [...table.selectors.visibleRowIds()];

function listSkeletons(table: Table) {
  return visible(table).filter(
    (id) => table.api.getRowNode(id)?.type === "skeleton",
  );
}

/** Lets the scroll area look at the end of the rows again, as after a change of its size. */
async function lookAtEnd() {
  window.dispatchEvent(new Event("resize"));
  await settle();
}

const LEVELS = {
  getGroupKey: (row: object) => String(Reflect.get(row, "name")),
  getChildrenCount: (row: object) => Number(Reflect.get(row, "kids") ?? 0),
};

/** The answer for the top level of a tree with one group. */
const TOP_LEVEL: GetRowsResponse = {
  rows: [{ id: "ann", name: "Ann", kids: 2 }],
  rowCount: 1,
};

const toChildren = (...ids: ReadonlyArray<string>): GetRowsResponse => ({
  rows: ids.map((id) => ({ id, name: id })),
  rowCount: ids.length,
});

describe("an update of a row while the server saves it", () => {
  it("keeps the newer value of another field and the saved value", async () => {
    let arrive = () => {};
    const updateRow = vi.fn(
      ({ updatedRow }: { updatedRow: object }) =>
        new Promise<object>((resolve) => {
          arrive = () => resolve(updatedRow);
        }),
    );
    const { api } = mount({
      getRows: () =>
        Promise.resolve({
          rows: [{ id: 1, name: "a", price: 10 }],
          rowCount: 1,
        }),
      updateRow,
    });
    await settle();
    const saving = api.saveCellValues(1, { name: "b" });
    await settle();
    expect(updateRow).toHaveBeenCalledTimes(1);

    const update = { id: 1, price: 12 };
    api.updateRows([update]);
    arrive();
    await saving;
    await settle();

    expect(api.getRow(1)).toEqual({ id: 1, name: "b", price: 12 });
  });
});

describe("dataSourceRevalidateMs with a slow server", () => {
  it("shows the newest answer and runs one background request at a time", async () => {
    let requestCount = 0;
    let runningCount = 0;
    let highestRunningCount = 0;
    const answers: Array<string> = [];
    async function getRows(): Promise<GetRowsResponse> {
      requestCount++;
      runningCount++;
      highestRunningCount = Math.max(highestRunningCount, runningCount);
      const name = `answer ${requestCount}`;
      await new Promise((resolve) => setTimeout(resolve, 80));
      runningCount--;
      answers.push(name);
      return { rows: [{ id: 1, name }], rowCount: 1 };
    }
    const { api } = mount({ getRows }, { dataSourceRevalidateMs: 50 });

    await vi.advanceTimersByTimeAsync(490);

    expect(answers.length).toBeGreaterThan(2);
    expect(api.getRow(1)).toMatchObject({ name: answers.at(-1) });
    expect(highestRunningCount).toBe(1);
  });

  it("loads a new page while a background request hangs", async () => {
    const { getRows } = serveList(30);
    const { table, api } = mount({ getRows }, { dataSourceRevalidateMs: 5000 });
    await settle();
    getRows.mockReturnValueOnce(new Promise(() => undefined));
    await vi.advanceTimersByTimeAsync(5000);
    expect(getRows).toHaveBeenCalledTimes(2);

    api.setPage(1);
    await settle();

    expect(visible(table)).toEqual(range(10, 20));
  });
});

describe("lazy loading with an unknown number of rows", () => {
  it("loads the second block after a filter turns 10 rows into 500", async () => {
    const getRows = vi.fn(
      ({
        start,
        end,
        filterModel,
      }: GetRowsParams): Promise<GetRowsResponse> => {
        const total = filterModel.items.length === 0 ? 10 : 500;
        const rows = range(start, Math.min(end + 1, total)).map(toRow);
        return Promise.resolve({ rows, rowCount: -1 });
      },
    );
    const { table, api } = mount({ getRows }, { lazyLoading: true }, TALL_VIEW);
    await settle();
    await lookAtEnd();
    expect(visible(table)).toEqual(range(0, 10));
    const filterModel: FilterModel = {
      items: [{ field: "name", operator: "contains", value: "row" }],
    };

    api.setFilterModel(filterModel);
    await settle();
    await lookAtEnd();

    const filteredStarts = getRows.mock.calls
      .filter(([params]) => params.filterModel.items.length > 0)
      .map(([params]) => params.start);
    expect(filteredStarts.slice(0, 2)).toEqual([0, 10]);
  });

  it("lists every row that is left after a delete during the second block", async () => {
    let ids = range(0, 35);
    let gate: Promise<void> | null = null;
    const getRows = vi.fn(
      async ({ start, end }: GetRowsParams): Promise<GetRowsResponse> => {
        await gate;
        return {
          rows: ids.slice(start, end + 1).map(toRow),
          pageInfo: { hasNextPage: end + 1 < ids.length },
        };
      },
    );
    const { table, api } = mount({ getRows }, { lazyLoading: true }, TALL_VIEW);
    await settle();
    expect(visible(table)).toHaveLength(10);
    const secondBlock = createPending(undefined);
    gate = secondBlock.promise;
    await lookAtEnd();
    expect(getRows).toHaveBeenCalledTimes(2);

    ids = ids.slice(3);
    api.updateRows([0, 1, 2].map(toDelete));
    secondBlock.arrive();
    await settle();
    for (let look = 0; look < 6; look++) await lookAtEnd();

    expect(visible(table)).toHaveLength(32);
    expect(new Set(visible(table))).toEqual(new Set(range(3, 35)));
  });
});

describe("a changed row while the next page of an unknown number of rows loads", () => {
  /** The first answer for page 2 still holds the rows from before the change. */
  const OLD_ANSWER: GetRowsResponse = {
    rows: range(50, 75).map(toRow),
    rowCount: -1,
  };

  it.each<{
    change: string;
    run: (api: Table["api"], remove: (id: number) => void) => unknown;
    ids: ReadonlyArray<number>;
  }>([
    {
      change: "a delete by updateRows",
      run(api, remove) {
        remove(30);
        api.updateRows([toDelete(30)]);
      },
      // Each later row moved up by one place on the server.
      ids: range(51, 76),
    },
    {
      change: "an edit by dataSource.editRow",
      run: (api) =>
        api.dataSource.editRow({
          rowId: 30,
          updatedRow: { id: 30, name: "new" },
          previousRow: toRow(30),
        }),
      ids: range(50, 75),
    },
  ])("asks for the same page again after $change", async ({ run, ids }) => {
    const server = serveList(100);
    const getRows = vi.fn(
      async (params: GetRowsParams): Promise<GetRowsResponse> => {
        const { rows } = await server.getRows(params);
        return { rows, rowCount: -1 };
      },
    );
    const { table, api } = mount(
      {
        getRows,
        updateRow: ({ updatedRow }) => Promise.resolve(updatedRow),
      },
      { pageSizeOptions: [25], dataSourceKeepPreviousData: true },
    );
    await settle();
    api.setPage(1);
    await settle();
    expect(visible(table)).toEqual(range(25, 50));
    const oldAnswer = createPending(OLD_ANSWER);
    getRows.mockReturnValueOnce(oldAnswer.promise);
    const pageParams = {
      start: 50,
      end: 74,
      paginationModel: { page: 2, pageSize: 25 },
    };
    api.setPage(2);
    await settle();
    expect(getRows).toHaveBeenCalledTimes(3);
    expect(getRows.mock.lastCall?.[0]).toMatchObject(pageParams);

    await run(api, server.remove);
    await settle();
    oldAnswer.arrive();
    await settle();

    expect(getRows).toHaveBeenCalledTimes(4);
    expect(getRows.mock.lastCall?.[0]).toMatchObject(pageParams);
    expect(visible(table)).toEqual(ids);
  });
});

describe("a lazy table that ends during a request", () => {
  it("sends no other request after the answer", async () => {
    const first = createPending<GetRowsResponse>({
      rows: range(0, 10).map(toRow),
      rowCount: 100,
    });
    const { getRows } = serveList(100);
    getRows.mockReturnValueOnce(first.promise);
    const { stop } = mount({ getRows }, { lazyLoading: true }, TALL_VIEW);
    await settle();

    stop();
    first.arrive();
    await settle();

    expect(getRows).toHaveBeenCalledTimes(1);
  });
});

describe("a row that updateRows deletes from a server list", () => {
  it.each<{
    name: string;
    rowCount: number;
    props: Partial<DataTableProps>;
  }>([
    { name: "pages", rowCount: 30, props: {} },
    { name: "lazy loading", rowCount: 10, props: { lazyLoading: true } },
    {
      name: "pages and throttleRowsMs",
      rowCount: 30,
      props: { throttleRowsMs: 60 },
    },
    {
      name: "lazy loading and throttleRowsMs",
      rowCount: 10,
      props: { lazyLoading: true, throttleRowsMs: 60 },
    },
  ])(
    "leaves no skeleton and lowers the row count with $name",
    async ({ rowCount, props }) => {
      const { getRows } = serveList(rowCount);
      const { table, api } = mount({ getRows }, props, TALL_VIEW);
      await settle();
      expect(api.getRowCount()).toBe(rowCount);
      // With `throttleRowsMs`, only an update after another one waits.
      const update = { id: 5, name: "new" };
      api.updateRows([update]);

      api.updateRows([toDelete(3)]);
      await settle();

      expect(listSkeletons(table)).toEqual([]);
      expect(new Set(visible(table))).toEqual(
        new Set([0, 1, 2, 4, 5, 6, 7, 8, 9]),
      );
      expect(api.getRowCount()).toBe(rowCount - 1);
    },
  );

  it("leaves no skeleton and lowers the row count of its group", async () => {
    const { table, api } = mount(
      {
        ...LEVELS,
        getRows: ({ groupKeys }) =>
          Promise.resolve(
            groupKeys.length === 0 ? TOP_LEVEL : toChildren("bea", "cal"),
          ),
      },
      { treeData: true, defaultGroupingExpansionDepth: -1 },
    );
    await settle();
    const countChildren = () =>
      api.getState().serverBranches?.get("ann")?.rowCount;
    expect(visible(table)).toEqual(["ann", "bea", "cal"]);
    expect(countChildren()).toBe(2);

    api.updateRows([toDelete("bea")]);
    await settle();

    expect(listSkeletons(table)).toEqual([]);
    expect(visible(table)).toEqual(["ann", "cal"]);
    expect(countChildren()).toBe(1);
  });

  it("stays away when its page opens again", async () => {
    const { getRows, remove } = serveList(30);
    const { table, api } = mount({ getRows });
    await settle();
    remove(3);
    api.updateRows([toDelete(3)]);
    await settle();

    api.setPage(1);
    await settle();
    api.setPage(0);
    await settle();

    expect(listSkeletons(table)).toEqual([]);
    expect(visible(table)).toEqual([0, 1, 2, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe("an answer that the table cannot show as it is", () => {
  it("reports a row without an id once, and shows the next good answer", async () => {
    const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
    const { getRows } = serveList(2);
    getRows.mockResolvedValueOnce({ rows: [{ name: "no id" }], rowCount: 1 });
    const { table, api } = mount({ getRows }, { onDataSourceError });
    await settle();

    expect(onDataSourceError).toHaveBeenCalledTimes(1);
    expect(api.getState().loadingBranches.size).toBe(0);

    await api.dataSource.fetchRows();
    await settle();

    expect(visible(table)).toEqual([0, 1]);
    expect(onDataSourceError).toHaveBeenCalledTimes(1);
  });

  it("shows a row once that the server sends twice", async () => {
    const { table } = mount({
      getRows: () => Promise.resolve({ rows: [1, 1, 2].map(toRow) }),
    });

    await settle();

    expect(visible(table)).toEqual([1, 2]);
  });
});

describe("a new data source while a later page is open", () => {
  it("asks for the first page and reports it", async () => {
    const onPaginationModelChange = vi.fn();
    const props = { onPaginationModelChange };
    const { api, update } = mount({ getRows: serveList(100).getRows }, props);
    await settle();
    api.setPage(3);
    await settle();
    onPaginationModelChange.mockClear();
    const { getRows } = serveList(100);

    update({ dataSource: { getRows } });
    await settle();

    expect(getRows.mock.calls[0]?.[0]).toMatchObject({ start: 0 });
    expect(onPaginationModelChange.mock.lastCall?.[0]).toEqual({
      page: 0,
      pageSize: 10,
    });
    expect(api.getPaginationModel().page).toBe(0);
  });

  it("keeps another page that comes with the same props", async () => {
    const onPaginationModelChange = vi.fn();
    const { table, api, update } = mount(
      { getRows: serveList(100).getRows },
      { onPaginationModelChange, paginationModel: { page: 3, pageSize: 10 } },
    );
    await settle();
    const { getRows } = serveList(100);

    update({
      dataSource: { getRows },
      paginationModel: { page: 1, pageSize: 10 },
    });
    await settle();

    expect(getRows.mock.calls[0]?.[0]).toMatchObject({ start: 10 });
    expect(api.getPaginationModel().page).toBe(1);
    expect(visible(table)).toEqual(range(10, 20));
    expect(onPaginationModelChange).not.toHaveBeenCalled();
  });
});

describe("a group whose rows are still on their way", () => {
  it("shows its new rows if fetchRows closed it and a person opens it again", async () => {
    const slow = createPending(toChildren("old"));
    const childAnswers = [slow.promise, Promise.resolve(toChildren("new"))];
    const { table, api } = mount(
      {
        ...LEVELS,
        getRows: ({ groupKeys }) =>
          groupKeys.length === 0
            ? Promise.resolve(TOP_LEVEL)
            : (childAnswers.shift() ?? Promise.reject(new Error("one more"))),
      },
      { treeData: true },
    );
    await settle();
    api.setRowChildrenExpansion("ann", true);
    await settle();

    await api.dataSource.fetchRows(undefined, { keepChildrenExpanded: false });
    await settle();
    expect(visible(table)).toEqual(["ann"]);
    api.setRowChildrenExpansion("ann", true);
    await settle();

    expect(visible(table)).toEqual(["ann", "new"]);

    slow.arrive();
    await settle();

    expect(visible(table)).toEqual(["ann", "new"]);
  });
});

describe("a table with open groups that ends during its first request", () => {
  function mountOpenGroups() {
    const first = createPending(TOP_LEVEL);
    const getRows = vi.fn(
      ({ groupKeys }: GetRowsParams): Promise<GetRowsResponse> =>
        groupKeys.length === 0
          ? first.promise
          : Promise.resolve(toChildren("bea", "cal")),
    );
    const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
    const mounted = mount(
      { ...LEVELS, getRows },
      {
        treeData: true,
        defaultGroupingExpansionDepth: -1,
        onDataSourceError,
      },
    );
    return { ...mounted, first, getRows, onDataSourceError };
  }

  it("asks for no group until it starts again", async () => {
    const { table, stop, restart, first, getRows, onDataSourceError } =
      mountOpenGroups();
    await settle();

    stop();
    first.arrive();
    await settle();

    expect(getRows).toHaveBeenCalledTimes(1);
    expect(onDataSourceError).not.toHaveBeenCalled();

    restart();
    await settle();

    expect(getRows.mock.lastCall?.[0].groupKeys).toEqual(["Ann"]);
    expect(visible(table)).toEqual(["ann", "bea", "cal"]);
  });

  it("does not report that the request failed later", async () => {
    const { stop, first, getRows, onDataSourceError } = mountOpenGroups();
    await settle();

    stop();
    first.fail();
    await settle();

    expect(getRows).toHaveBeenCalledTimes(1);
    expect(onDataSourceError).not.toHaveBeenCalled();
  });
});

describe("a new empty rows prop next to a data source", () => {
  it("keeps the loaded rows", async () => {
    const { getRows } = serveList(3);
    const { table, update } = mount({ getRows }, { rows: [] });
    await settle();
    expect(visible(table)).toEqual([0, 1, 2]);

    update({ rows: [] });
    await settle();

    expect(visible(table)).toEqual([0, 1, 2]);
  });
});

describe("errors of a data source in the console", () => {
  const cause = new Error("offline");

  const spyOnConsole = () =>
    vi.spyOn(console, "error").mockImplementation(() => undefined);

  const WAYS: ReadonlyArray<{
    way: string;
    save: (api: Table["api"]) => Promise<unknown>;
  }> = [
    {
      way: "saveCellValues",
      save: (api) => api.saveCellValues(0, { name: "new" }),
    },
    {
      way: "dataSource.editRow",
      save: (api) =>
        api.dataSource.editRow({
          rowId: 0,
          updatedRow: { id: 0, name: "new" },
          previousRow: toRow(0),
        }),
    },
  ];

  it.each(WAYS)(
    "logs a failed save of $way once without onDataSourceError",
    async ({ save }) => {
      const log = spyOnConsole();
      const { getRows } = serveList(1);
      const updateRow = () => Promise.reject(cause);
      const { api } = mount({ getRows, updateRow });
      await settle();

      await expect(save(api)).rejects.toBe(cause);

      expect(log).toHaveBeenCalledTimes(1);
    },
  );

  it.each(WAYS)(
    "gives a failed save of $way only to onDataSourceError",
    async ({ save }) => {
      const log = spyOnConsole();
      const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
      const { getRows } = serveList(1);
      const updateRow = () => Promise.reject(cause);
      const { api } = mount({ getRows, updateRow }, { onDataSourceError });
      await settle();

      await expect(save(api)).rejects.toBe(cause);

      expect(onDataSourceError).toHaveBeenCalledTimes(1);
      expect(log).not.toHaveBeenCalled();
    },
  );

  it("logs nothing for a failed first load", async () => {
    const log = spyOnConsole();
    const getRows = vi.fn(() => Promise.reject(cause));
    mount({ getRows });

    await settle();

    expect(getRows).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });
});
