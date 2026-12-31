import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import {
  type DataSource,
  type DataSourceError,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";

type Table = ReturnType<typeof createTable>["table"];

/** High enough for about 45 rows of 44 pixels. */
const TALL_VIEW = 2000;

/** Lower than the 10 rows of one request. */
const LOW_VIEW = 100;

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

function mount(
  dataSource: DataSource,
  props: Partial<DataTableProps> = {},
  viewportHeight: number | null = null,
) {
  const base: DataTableProps = {
    label: "Server",
    columns: [{ field: "name" }],
    dataSource,
    pageSizeOptions: [10],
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
  stops.push(controller.start());
  return {
    table,
    api: table.api,
    update: (next: Partial<DataTableProps>) =>
      controller.updateProps({ ...base, ...next }),
  };
}

/** An answer that arrives when the test calls `arrive`. */
function createPending<Value>(value: Value) {
  let arrive = () => {};
  const promise = new Promise<Value>((resolve) => {
    arrive = () => resolve(value);
  });
  return { promise, arrive: () => arrive() };
}

/** Lists the numbers from `from` up to, and not with, `to`. */
function range(from: number, to: number) {
  const length = Math.max(0, to - from);
  return Array.from({ length }, (_, index) => from + index);
}

const toRow = (id: number) => ({ id, name: `row ${id}` });

/** A server whose number of rows can change. `isCounting` says if its answers tell the number. */
function serveList(startCount: number, { isCounting = true } = {}) {
  let count = startCount;
  const getRows = vi.fn(
    ({ start, end }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: range(start, Math.min(end + 1, count)).map(toRow),
        rowCount: isCounting ? count : -1,
      }),
  );
  return {
    getRows,
    resize(next: number) {
      count = next;
    },
  };
}

/** Lists the first and the last place of each request. */
function askedRanges(getRows: ReturnType<typeof serveList>["getRows"]) {
  return getRows.mock.calls.map(([{ start, end }]) => [start, end]);
}

/** Lists the shown rows, with null for a place whose row is not loaded. */
function shown(table: Table) {
  return table.selectors
    .visibleRowIds()
    .map((id) => (table.api.getRowNode(id)?.type === "skeleton" ? null : id));
}

const skeletons = (count: number) => range(0, count).map(() => null);

describe("a row count that the app changes in a list with lazy loading", () => {
  it("loads the new places that are in view if the count grows", async () => {
    const { getRows, resize } = serveList(5);
    const { table, api } = mount({ getRows }, { lazyLoading: true }, TALL_VIEW);
    await settle();
    expect(shown(table)).toEqual(range(0, 5));

    resize(8);
    api.setRowCount(8);
    await settle();

    expect(askedRanges(getRows)).toEqual([
      [0, 9],
      [0, 7],
    ]);
    expect(shown(table)).toEqual(range(0, 8));
  });

  it("asks for no row out of view if the count grows", async () => {
    const { getRows, resize } = serveList(10);
    const { table, api } = mount({ getRows }, { lazyLoading: true }, LOW_VIEW);
    await settle();

    resize(30);
    api.setRowCount(30);
    await settle();

    expect(shown(table)).toEqual([...range(0, 10), ...skeletons(20)]);
    expect(getRows).toHaveBeenCalledTimes(1);
  });

  it("keeps the loaded rows if the count shrinks to more than their number", async () => {
    const { getRows, resize } = serveList(30);
    const { table, api } = mount({ getRows }, { lazyLoading: true }, LOW_VIEW);
    await settle();
    expect(shown(table)).toEqual([...range(0, 10), ...skeletons(20)]);

    resize(12);
    api.setRowCount(12);
    await settle();

    expect(shown(table)).toEqual([...range(0, 10), ...skeletons(2)]);
    expect(getRows).toHaveBeenCalledTimes(1);
  });

  it("loads the list again if the count shrinks to less than the loaded rows", async () => {
    const { getRows, resize } = serveList(10);
    const { table, api } = mount(
      { getRows },
      { lazyLoading: true, dataSourceCache: null },
      LOW_VIEW,
    );
    await settle();

    resize(4);
    api.setRowCount(4);
    await settle();

    expect(askedRanges(getRows)).toEqual([
      [0, 9],
      [0, 9],
    ]);
    expect(shown(table)).toEqual(range(0, 4));
    expect(api.getRowCount()).toBe(4);
  });

  it("shows no more rows than the rowCount prop", async () => {
    const { getRows } = serveList(10);
    const { table, api, update } = mount(
      { getRows },
      { lazyLoading: true },
      LOW_VIEW,
    );
    await settle();

    update({ rowCount: 4 });
    await settle();

    expect(shown(table)).toEqual(range(0, 4));
    expect(api.getRowCount()).toBe(4);
  });

  it("loads the rest in view after the app tells an unknown count", async () => {
    const { getRows } = serveList(25, { isCounting: false });
    const { table, update } = mount(
      { getRows },
      { lazyLoading: true },
      TALL_VIEW,
    );
    await settle();
    expect(shown(table)).toEqual(range(0, 10));

    update({ rowCount: 25 });
    await settle();

    expect(askedRanges(getRows)).toEqual([
      [0, 9],
      [10, 24],
    ]);
    expect(shown(table)).toEqual(range(0, 25));
  });
});

describe("a row count that the server changes in a later answer", () => {
  it.each([
    {
      change: "grows",
      count: 35,
      asked: [
        [0, 9],
        [10, 29],
        [30, 34],
      ],
    },
    {
      change: "shrinks",
      count: 25,
      asked: [
        [0, 9],
        [10, 29],
      ],
    },
  ])("follows a count that $change", async ({ count, asked }) => {
    const { getRows, resize } = serveList(30);
    getRows.mockImplementationOnce(() => {
      resize(count);
      return Promise.resolve({ rows: range(0, 10).map(toRow), rowCount: 30 });
    });
    const { table, api } = mount({ getRows }, { lazyLoading: true }, TALL_VIEW);

    await settle();

    expect(askedRanges(getRows)).toEqual(asked);
    expect(shown(table)).toEqual(range(0, count));
    expect(api.getRowCount()).toBe(count);
  });
});

describe("the end of a list with an unknown number of rows", () => {
  function mountOpenList() {
    const server = serveList(100, { isCounting: false });
    const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
    const mounted = mount(
      { getRows: server.getRows },
      { lazyLoading: true, onDataSourceError },
      LOW_VIEW,
    );
    async function reachEnd(visibleRowsCount: number) {
      mounted.table.events.publish("rowsScrollEnd", { visibleRowsCount });
      await settle();
    }
    return { ...mounted, getRows: server.getRows, onDataSourceError, reachEnd };
  }

  it("asks once for the next rows while they load", async () => {
    const { table, getRows, reachEnd } = mountOpenList();
    await settle();
    const next = createPending<GetRowsResponse>({
      rows: range(10, 20).map(toRow),
      rowCount: -1,
    });
    getRows.mockReturnValueOnce(next.promise);

    await reachEnd(10);
    await reachEnd(10);
    next.arrive();
    await settle();

    expect(askedRanges(getRows)).toEqual([
      [0, 9],
      [10, 19],
    ]);
    expect(shown(table)).toEqual(range(0, 20));
  });

  it("keeps the rows after a failed request, and asks for the same rows at the next end", async () => {
    const cause = new Error("offline");
    const { table, api, getRows, onDataSourceError, reachEnd } =
      mountOpenList();
    await settle();
    getRows.mockRejectedValueOnce(cause);

    await reachEnd(10);

    expect(shown(table)).toEqual(range(0, 10));
    expect(api.getState().loadingBranches.size).toBe(0);
    expect(onDataSourceError.mock.calls).toEqual([
      [
        {
          type: "getRows",
          params: expect.objectContaining({ start: 10, end: 19 }),
          cause,
        },
      ],
    ]);

    await reachEnd(10);

    expect(askedRanges(getRows)).toEqual([
      [0, 9],
      [10, 19],
      [10, 19],
    ]);
    expect(shown(table)).toEqual(range(0, 20));
    expect(api.getState().branchErrors.size).toBe(0);
  });

  it("asks for nothing more after an answer that tells the count", async () => {
    const { table, api, getRows, reachEnd } = mountOpenList();
    await settle();
    getRows.mockResolvedValueOnce({
      rows: range(10, 15).map(toRow),
      rowCount: 15,
    });

    await reachEnd(10);
    await reachEnd(15);

    expect(shown(table)).toEqual(range(0, 15));
    expect(api.getRowCount()).toBe(15);
    expect(getRows).toHaveBeenCalledTimes(2);
  });
});

describe("an edit while more rows of a lazy list load", () => {
  it.each([
    { name: "a known", isCounting: true, view: TALL_VIEW, second: [10, 29] },
    { name: "an unknown", isCounting: false, view: LOW_VIEW, second: [10, 19] },
  ])(
    "asks for the same rows again with $name number of rows",
    async ({ isCounting, view, second }) => {
      const server = serveList(30, { isCounting });
      const gate = createPending(undefined);
      let isOld = true;
      const getRows = vi.fn(async (params: GetRowsParams) => {
        const answer = await server.getRows(params);
        if (params.start === 0 || !isOld) return answer;
        isOld = false;
        await gate.promise;
        const rows = answer.rows.map((row) => ({ ...row, name: "old" }));
        return { ...answer, rows };
      });
      const { table, api } = mount(
        {
          getRows,
          updateRow: ({ updatedRow }) => Promise.resolve(updatedRow),
        },
        { lazyLoading: true },
        view,
      );
      await settle();
      table.events.publish("rowsScrollEnd", { visibleRowsCount: 10 });
      await settle();
      expect(askedRanges(getRows)).toEqual([[0, 9], second]);

      await api.dataSource.editRow({
        rowId: 0,
        updatedRow: { id: 0, name: "new" },
        previousRow: toRow(0),
      });
      gate.arrive();
      await settle();

      expect(askedRanges(getRows)).toEqual([[0, 9], second, second]);
      expect(api.getRow(0)).toMatchObject({ name: "new" });
      expect(api.getRow(12)).toMatchObject({ name: "row 12" });
    },
  );
});

/** The rows of a tree by the keys of their parents. */
const TREE: ReadonlyMap<string, ReadonlyArray<object>> = new Map([
  [
    "",
    [
      { id: "ann", name: "Ann", kids: 1 },
      { id: "eve", name: "Eve", kids: 1 },
    ],
  ],
  ["Ann", [{ id: "bea", name: "Bea", kids: 1 }]],
  ["Ann/Bea", [{ id: "cal", name: "Cal", kids: 0 }]],
  ["Eve", [{ id: "fay", name: "Fay", kids: 0 }]],
]);

function mountTree() {
  const getRows = vi.fn(
    ({ groupKeys }: GetRowsParams): Promise<GetRowsResponse> => {
      const rows = TREE.get(groupKeys.join("/")) ?? [];
      return Promise.resolve({ rows, rowCount: rows.length });
    },
  );
  const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
  const mounted = mount(
    {
      getRows,
      getGroupKey: (row) => String(Reflect.get(row, "name")),
      getChildrenCount: (row) => Number(Reflect.get(row, "kids")),
    },
    { treeData: true, onDataSourceError },
  );
  async function toggle(id: string, isOpen: boolean) {
    mounted.api.setRowChildrenExpansion(id, isOpen);
    await settle();
  }
  return {
    ...mounted,
    getRows,
    onDataSourceError,
    toggle,
    askedGroups: () =>
      getRows.mock.calls.map(([{ groupKeys }]) => groupKeys.join("/")),
  };
}

describe("the rows of a group on a server", () => {
  it("come without a new request if the group opens again", async () => {
    const { table, toggle, askedGroups } = mountTree();
    await settle();

    await toggle("ann", true);
    await toggle("ann", false);
    expect(shown(table)).toEqual(["ann", "eve"]);
    await toggle("ann", true);

    expect(shown(table)).toEqual(["ann", "bea", "eve"]);
    expect(askedGroups()).toEqual(["", "Ann"]);
  });

  it("load again if the group opens again after an error", async () => {
    const cause = new Error("offline");
    const { table, api, getRows, onDataSourceError, toggle, askedGroups } =
      mountTree();
    await settle();
    getRows.mockRejectedValueOnce(cause);

    await toggle("ann", true);

    expect(shown(table)).toEqual(["ann", "eve"]);
    expect([...api.getState().branchErrors]).toEqual([["ann", cause]]);
    expect(onDataSourceError).toHaveBeenCalledTimes(1);

    await toggle("ann", false);
    await toggle("ann", true);

    expect(shown(table)).toEqual(["ann", "bea", "eve"]);
    expect(api.getState().branchErrors.size).toBe(0);
    expect(askedGroups()).toEqual(["", "Ann", "Ann"]);
  });

  it("go away if a new request for them fails, and the other groups stay", async () => {
    const { table, api, getRows, toggle } = mountTree();
    await settle();
    await toggle("ann", true);
    await toggle("eve", true);
    getRows.mockRejectedValueOnce(new Error("offline"));

    await api.dataSource.fetchRows("ann", { skipCache: true });
    await settle();

    expect(shown(table)).toEqual(["ann", "eve", "fay"]);
    expect([...api.getState().branchErrors.keys()]).toEqual(["ann"]);
  });

  it("do not show late if fetchRows closed only the groups above them", async () => {
    const { table, api, getRows, toggle } = mountTree();
    await settle();
    await toggle("ann", true);
    const cal = createPending<GetRowsResponse>({
      rows: TREE.get("Ann/Bea") ?? [],
      rowCount: 1,
    });
    const fay = createPending<GetRowsResponse>({
      rows: TREE.get("Eve") ?? [],
      rowCount: 1,
    });
    getRows.mockReturnValueOnce(cal.promise);
    await toggle("bea", true);
    getRows.mockReturnValueOnce(fay.promise);
    await toggle("eve", true);
    expect([...api.getState().loadingBranches]).toEqual(["bea", "eve"]);

    await api.dataSource.fetchRows("ann", { keepChildrenExpanded: false });
    await settle();
    expect([...api.getState().loadingBranches]).toEqual(["eve"]);
    cal.arrive();
    fay.arrive();
    await settle();

    expect(api.isRowExpanded("bea")).toBe(false);
    expect(shown(table)).toEqual(["ann", "bea", "eve", "fay"]);
  });
});

describe("a background request that fails", () => {
  it.each([{ hasHandler: true }, { hasHandler: false }])(
    "keeps the rows and is reported with onDataSourceError $hasHandler",
    async ({ hasHandler }) => {
      const cause = new Error("offline");
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const onDataSourceError = vi.fn((_error: DataSourceError) => undefined);
      const { getRows } = serveList(3);
      const { table, api } = mount(
        { getRows },
        {
          dataSourceRevalidateMs: 5000,
          onDataSourceError: hasHandler ? onDataSourceError : undefined,
        },
      );
      await settle();
      getRows.mockRejectedValueOnce(cause);

      await vi.advanceTimersByTimeAsync(5000);

      expect(getRows).toHaveBeenCalledTimes(2);
      expect(shown(table)).toEqual(range(0, 3));
      expect(api.getState().branchErrors.size).toBe(0);
      expect(onDataSourceError.mock.calls.map(([error]) => error)).toEqual(
        hasHandler ? [expect.objectContaining({ type: "getRows", cause })] : [],
      );
      expect(log.mock.calls).toEqual(hasHandler ? [] : [[cause]]);
    },
  );
});
