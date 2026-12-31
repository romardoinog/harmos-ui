import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID } from "../../rows/types";
import {
  type DataSource,
  type DataSourceCache,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";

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

/** Starts a table with a data source. A `viewportHeight` gives it a layout for lazy loading. */
function start(
  dataSource: DataSource,
  props: Partial<DataTableProps> = {},
  viewportHeight: number | null = null,
) {
  const controller = createTable({
    label: "Server",
    columns: [{ field: "name" }],
    dataSource,
    pageSizeOptions: [10],
    initialState: { pagination: { paginationModel: { pageSize: 10 } } },
    ...props,
  });
  if (viewportHeight != null) {
    const viewport = document.createElement("div");
    Object.defineProperties(viewport, {
      clientWidth: { get: () => 800 },
      clientHeight: { get: () => viewportHeight },
    });
    controller.table.elements.viewport = viewport;
  }
  stops.push(controller.start());
  return controller.table;
}

/** An answer that arrives when the test calls `arrive`. */
function createPending<Value>(value: Value) {
  let arrive = () => {};
  const promise = new Promise<Value>((resolve) => {
    arrive = () => resolve(value);
  });
  return { promise, arrive: () => arrive() };
}

describe("an answer that started before an edit", () => {
  it.each<{
    way: string;
    props: Partial<DataTableProps>;
    ask: (table: ReturnType<typeof start>) => Promise<unknown>;
  }>([
    {
      way: "a new sort",
      props: { dataSourceKeepPreviousData: true },
      async ask(table) {
        table.api.setSortModel([{ field: "name", sort: "asc" }]);
        await settle();
      },
    },
    {
      way: "dataSourceRevalidateMs",
      props: { dataSourceRevalidateMs: 5000 },
      ask: () => vi.advanceTimersByTimeAsync(5000),
    },
  ])("keeps the saved row after $way", async ({ props, ask }) => {
    let saved = { id: 1, name: "old" };
    const getRows = vi.fn(
      (_params: GetRowsParams): Promise<GetRowsResponse> =>
        Promise.resolve({ rows: [saved], rowCount: 1 }),
    );
    const table = start(
      {
        getRows,
        updateRow: () => {
          saved = { id: 1, name: "new" };
          return Promise.resolve(saved);
        },
      },
      props,
    );
    await settle();
    const late = createPending<GetRowsResponse>({
      rows: [saved],
      rowCount: 1,
    });
    getRows.mockReturnValueOnce(late.promise);
    await ask(table);

    await table.api.dataSource.editRow({
      rowId: 1,
      updatedRow: { id: 1, name: "new" },
      previousRow: saved,
    });
    late.arrive();
    await settle();

    expect(table.api.getRow(1)).toMatchObject({ name: "new" });
    expect(table.store.getState().loadingBranches.size).toBe(0);
  });
});

describe("a server save that ends after its row left the table", () => {
  it("does not add the row to the new page", async () => {
    const update = createPending<object>({ id: 1, name: "new" });
    const table = start({
      getRows: ({ paginationModel }) =>
        Promise.resolve({
          rows:
            paginationModel.page === 0
              ? [{ id: 1, name: "a" }]
              : [{ id: 11, name: "k" }],
          rowCount: 11,
        }),
      updateRow: () => update.promise,
    });
    await settle();
    const saving = table.api.dataSource.editRow({
      rowId: 1,
      updatedRow: { id: 1, name: "new" },
      previousRow: { id: 1, name: "a" },
    });
    table.api.setPage(1);
    await settle();

    update.arrive();
    await saving;

    expect(table.api.getAllRowIds()).toEqual([11]);
  });
});

describe("lazy loading with fewer rows than the row count", () => {
  it.each<{
    name: string;
    dataSourceCache: DataSourceCache | null | undefined;
  }>([
    { name: "without a cache", dataSourceCache: null },
    { name: "with the default cache", dataSourceCache: undefined },
  ])("stops to ask $name", async ({ dataSourceCache }) => {
    // The server counts 26 rows and has 25.
    const getRows = vi.fn(
      ({ start: from, end }: GetRowsParams): Promise<GetRowsResponse> => {
        const count = Math.max(0, Math.min(end, 24) - from + 1);
        const rows = Array.from({ length: count }, (_, index) => ({
          id: from + index,
          name: `row ${from + index}`,
        }));
        return Promise.resolve({ rows, rowCount: 26 });
      },
    );
    const table = start(
      { getRows },
      {
        lazyLoading: true,
        lazyLoadingRequestThrottleMs: 20,
        dataSourceCache,
      },
      2000,
    );
    const onRowsSet = vi.fn();
    table.events.subscribe("rowsSet", onRowsSet);
    await settle();
    const requests = getRows.mock.calls.length;
    const changes = onRowsSet.mock.calls.length;

    await settle();

    expect(table.api.getRow(24)).not.toBeNull();
    expect(getRows.mock.calls.length).toBe(requests);
    expect(onRowsSet.mock.calls.length).toBe(changes);
  });
});

/** Lower than a page, so a scroll can put exactly one page of 10 rows in the render range. */
const ONE_PAGE_VIEW = 100;

/** Lists the numbers from `from` up to, and not with, `to`. */
function range(from: number, to: number) {
  return Array.from({ length: to - from }, (_, index) => from + index);
}

const toRow = (id: number) => ({ id, name: `row ${id}` });

/** A list of 100 rows that the server sorts by the last change: a changed row moves to the top. */
function serveByLastChange() {
  const ids = range(0, 100);
  const getRows = vi.fn(
    ({ start: from, end }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: ids.slice(from, end + 1).map(toRow),
        rowCount: 100,
      }),
  );
  function change(id: number) {
    ids.splice(ids.indexOf(id), 1);
    ids.unshift(id);
  }
  return { getRows, change };
}

/** Starts a lazy list without a cache, so each request reaches the server, unless `props` says so. */
async function startLazy(
  getRows: DataSource["getRows"],
  viewportHeight: number,
  props: Partial<DataTableProps> = {},
) {
  const table = start(
    { getRows },
    {
      lazyLoading: true,
      lazyLoadingRequestThrottleMs: 20,
      dataSourceCache: null,
      ...props,
    },
    viewportHeight,
  );
  await settle();
  return table;
}

async function scrollTo(table: ReturnType<typeof start>, top: number) {
  const { viewport } = table.elements;
  if (viewport == null) throw new Error("There is no viewport.");
  Object.defineProperty(viewport, "scrollTop", {
    configurable: true,
    writable: true,
    value: top,
  });
  viewport.dispatchEvent(new Event("scroll"));
  await settle();
}

/** Scrolls to a page of 10 rows of 44 pixels, past the buffer of 150 pixels above it. */
async function visit(table: ReturnType<typeof start>, page: number) {
  await scrollTo(table, page * 440 + 150);
}

/** The ids of the 10 places of a page. A skeleton has a text as its id. */
function listPage(table: ReturnType<typeof start>, page: number) {
  return table.selectors.visibleRowIds().slice(page * 10, page * 10 + 10);
}

describe("lazy loading while the rows of the server move", () => {
  it("asks again for a page that lost a row after it was full", async () => {
    const { getRows, change } = serveByLastChange();
    const table = await startLazy(getRows, ONE_PAGE_VIEW);
    expect(listPage(table, 0)).toEqual(range(0, 10));

    change(50);
    await visit(table, 1);
    expect(listPage(table, 1)).toEqual(range(9, 19));

    await visit(table, 0);
    expect(listPage(table, 0)).toEqual([50, ...range(0, 9)]);

    change(60);
    await visit(table, 2);
    await visit(table, 1);
    expect(listPage(table, 1)).toEqual(range(8, 18));
    expect(listPage(table, 0)).toEqual([
      50,
      ...range(0, 8),
      expect.any(String),
    ]);

    await visit(table, 0);

    expect(listPage(table, 0)).toEqual([60, 50, ...range(0, 8)]);
  });

  it("asks again for a page whose rows were all taken by another page", async () => {
    const { getRows, change } = serveByLastChange();
    const table = await startLazy(getRows, ONE_PAGE_VIEW);
    await visit(table, 1);
    expect(listPage(table, 1)).toEqual(range(10, 20));
    // Ten lower rows change, so the rows of page 1 move to page 2.
    for (const id of range(50, 60)) change(id);
    await visit(table, 2);
    expect(listPage(table, 2)).toEqual(range(10, 20));
    expect(listPage(table, 1)).toEqual(
      range(0, 10).map(() => expect.any(String)),
    );

    await visit(table, 1);

    expect(listPage(table, 1)).toEqual(range(0, 10));
  });
});

describe("lazy loading of a server whose pages share a row", () => {
  it.each<{
    name: string;
    viewportHeight: number;
    pages: ReadonlyArray<number>;
    props: Partial<DataTableProps>;
  }>([
    {
      name: "show in turn",
      viewportHeight: ONE_PAGE_VIEW,
      pages: [1, 0],
      props: {},
    },
    { name: "show together", viewportHeight: 500, pages: [], props: {} },
    {
      name: "show in turn, with the default cache",
      viewportHeight: ONE_PAGE_VIEW,
      pages: [1, 0],
      props: { dataSourceCache: undefined },
    },
    {
      name: "show together, with the default cache",
      viewportHeight: 500,
      pages: [],
      props: { dataSourceCache: undefined },
    },
  ])(
    "stops to ask while pages 0 and 1, which share a row, $name",
    async ({ viewportHeight, pages, props }) => {
      // The server never changes. Page 1 starts with the last row of page 0.
      const getRows = vi.fn(
        ({ start: from }: GetRowsParams): Promise<GetRowsResponse> => {
          const first = from === 10 ? 9 : from;
          return Promise.resolve({
            rows: range(first, first + 10).map(toRow),
            rowCount: 100,
          });
        },
      );
      const table = await startLazy(getRows, viewportHeight, props);
      async function look() {
        for (const page of pages) await visit(table, page);
        await settle();
      }
      for (let round = 0; round < 3; round++) await look();
      const requests = getRows.mock.calls.length;

      for (let round = 0; round < 3; round++) await look();

      expect(table.api.getRow(18)).not.toBeNull();
      expect(getRows).toHaveBeenCalledTimes(requests);
    },
  );
});

/**
 * Starts a lazy list with the default cache and pages of 2 rows. The view holds one page, so a
 * scroll asks for that page only.
 */
async function startPairs(
  rowCount: number,
  props: Partial<DataTableProps> = {},
) {
  let ids = range(0, rowCount);
  const getRows = vi.fn(
    ({ start: from, end }: GetRowsParams): Promise<GetRowsResponse> =>
      Promise.resolve({
        rows: ids.slice(from, end + 1).map(toRow),
        rowCount,
      }),
  );
  const table = await startLazy(getRows, 88, {
    dataSourceCache: undefined,
    rowBufferPx: 0,
    pageSizeOptions: [2],
    initialState: { pagination: { paginationModel: { pageSize: 2 } } },
    ...props,
  });
  return {
    table,
    getRows,
    show: (page: number) => scrollTo(table, page * 88),
    /** Sets the order of the rows on the server. */
    reorder: (next: Array<number>) => {
      ids = next;
    },
    askedStarts: () => getRows.mock.calls.map(([params]) => params.start),
  };
}

describe("lazy loading of a page that lost a row, with the default cache", () => {
  it("asks the server and not the cache, and shows every row", async () => {
    const { table, show, reorder, askedStarts } = await startPairs(4);
    reorder([0, 2, 1, 3]);
    await show(1);
    expect(table.selectors.visibleRowIds()).toEqual([
      0,
      expect.any(String),
      1,
      3,
    ]);

    await show(0);

    expect(askedStarts()).toEqual([0, 2, 0]);
    expect(table.selectors.visibleRowIds()).toEqual([0, 2, 1, 3]);
  });
});

describe("lazy loading after an answer that brought the same rows", () => {
  it.each<{
    after: string;
    props: Partial<DataTableProps>;
    askAgain: (table: ReturnType<typeof start>) => Promise<unknown>;
  }>([
    {
      after: "a revalidation",
      props: { dataSourceRevalidateMs: 5000 },
      askAgain: () => vi.advanceTimersByTimeAsync(5000),
    },
    {
      after: "an answer from the cache",
      props: {},
      async askAgain(table) {
        await table.api.dataSource.fetchRows(ROOT_ROW_ID, { start: 2, end: 3 });
        await settle();
      },
    },
  ])(
    "asks again after $after brought the same rows to a full page",
    async ({ props, askAgain }) => {
      const { table, show, reorder, askedStarts } = await startPairs(6, props);
      await show(1);
      await askAgain(table);
      expect(table.selectors.visibleRowIds().slice(2, 4)).toEqual([2, 3]);
      // Row 2 moves to the last page, which takes it from the second one.
      reorder([0, 1, 3, 4, 2, 5]);
      await show(2);
      expect(table.selectors.visibleRowIds()).toEqual([
        0,
        1,
        expect.any(String),
        3,
        2,
        5,
      ]);

      await show(1);

      expect(askedStarts().at(-1)).toBe(2);
      expect(table.selectors.visibleRowIds()).toEqual([0, 1, 3, 4, 2, 5]);
    },
  );

  it("asks again after the cache filled a page that had lost a row", async () => {
    const { table, show, reorder, askedStarts } = await startPairs(6);
    await show(1);
    reorder([0, 1, 3, 4, 2, 5]);
    await show(2);
    // The cache gives the second page its old rows, without a question to the server.
    await table.api.dataSource.fetchRows(ROOT_ROW_ID, { start: 2, end: 3 });
    await settle();

    await show(1);

    expect(askedStarts().at(-1)).toBe(2);
    expect(table.selectors.visibleRowIds()).toEqual([0, 1, 3, 4, 2, 5]);
  });
});

describe("lazy loading of a range that overlaps earlier answers, with the default cache", () => {
  it("asks the server, not the cache, for a new range whose answered places lost their rows", async () => {
    const { table, getRows, show, reorder, askedStarts } = await startPairs(6);
    await show(1);
    // The last page takes rows 1 and 2 from the first two pages.
    reorder([0, 4, 5, 3, 1, 2]);
    await show(2);
    expect(table.selectors.visibleRowIds()).toEqual([
      0,
      expect.any(String),
      expect.any(String),
      3,
      1,
      2,
    ]);

    // Places 1 and 2 are in view, so the range is 0 to 3. No answer has this range.
    await scrollTo(table, 44);

    expect(askedStarts()).toEqual([0, 2, 4, 0]);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 0, end: 3 });
    expect(table.selectors.visibleRowIds()).toEqual([0, 4, 5, 3, 1, 2]);
  });

  it("asks the server, not the cache, for a part of an answered range that lost a row", async () => {
    const { table, getRows, show, reorder, askedStarts } = await startPairs(8);
    // Places 3 and 4 are in view, so places 2 to 5 load as one range.
    await scrollTo(table, 132);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 2, end: 5 });
    // Row 2 moves to the last page, which takes it from place 2.
    reorder([0, 1, 3, 4, 5, 6, 7, 2]);
    await show(3);
    expect(table.selectors.visibleRowIds()).toEqual([
      0,
      1,
      expect.any(String),
      3,
      4,
      5,
      7,
      2,
    ]);

    await show(1);

    expect(askedStarts()).toEqual([0, 2, 6, 2]);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 2, end: 3 });
    expect(table.selectors.visibleRowIds()).toEqual([
      0,
      1,
      3,
      4,
      expect.any(String),
      5,
      7,
      2,
    ]);
  });

  it.each<{
    range: string;
    /** A range that the app loads before the view moves. */
    loadedFirst: { start: number; end: number } | null;
    asked: Array<number>;
  }>([
    {
      range: "a range that no answer overlaps",
      loadedFirst: null,
      asked: [0, 2, 0],
    },
    {
      // The answer for places 1 and 2 overlaps places 2 and 3, and still matches at place 2.
      range: "a range whose answered places still match",
      loadedFirst: { start: 1, end: 2 },
      asked: [0, 2, 0, 1],
    },
  ])("takes the cache for $range", async ({ loadedFirst, asked }) => {
    const { table, show, askedStarts } = await startPairs(4);
    await show(1);
    await show(0);
    // A new sort forgets the answers. The cache keeps the rows of the first sort.
    table.api.setSortModel([{ field: "name", sort: "asc" }]);
    await settle();
    table.api.setSortModel([]);
    await settle();
    if (loadedFirst != null) {
      await table.api.dataSource.fetchRows(ROOT_ROW_ID, loadedFirst);
      await settle();
    }
    expect(table.selectors.visibleRowIds().at(-1)).toEqual(expect.any(String));

    await show(1);

    expect(askedStarts()).toEqual(asked);
    expect(table.selectors.visibleRowIds()).toEqual([0, 1, 2, 3]);
  });
});

describe("a request from place 0 that replaces a list without pages", () => {
  it.each<{
    by: string;
    ask: (table: ReturnType<typeof start>) => unknown;
  }>([
    {
      by: "fetchRows of the app",
      ask: (table) => table.api.dataSource.fetchRows(),
    },
    {
      by: "fetchRows of the app with a range and without the cache",
      ask: (table) =>
        table.api.dataSource.fetchRows(ROOT_ROW_ID, {
          start: 0,
          end: 1,
          skipCache: true,
        }),
    },
    {
      by: "a new sort",
      ask: (table) => table.api.setSortModel([{ field: "name", sort: "asc" }]),
    },
    {
      by: "a new filter",
      ask: (table) =>
        table.api.setFilterModel({
          items: [{ field: "name", operator: "contains", value: "row" }],
        }),
    },
  ])("drops the other loaded rows after $by", async ({ ask }) => {
    const { table, show } = await startPairs(6);
    await show(1);
    await show(0);
    const skeleton = expect.any(String);
    expect(table.selectors.visibleRowIds()).toEqual([
      0,
      1,
      2,
      3,
      skeleton,
      skeleton,
    ]);

    await ask(table);
    await settle();

    expect(table.selectors.visibleRowIds()).toEqual([
      0,
      1,
      skeleton,
      skeleton,
      skeleton,
      skeleton,
    ]);
  });
});

describe("an edit completed by a replaced data source", () => {
  type Item = { id: number; name: string };

  function setupReplaceable(sourceA: DataSource) {
    const base: DataTableProps = {
      label: "Server",
      columns: [{ field: "name", editable: true }],
      dataSource: sourceA,
      pageSizeOptions: [10],
      initialState: { pagination: { paginationModel: { pageSize: 10 } } },
    };
    const controller = createTable(base);
    stops.push(controller.start());
    const onSaved = vi.fn();
    controller.table.events.subscribe("rowUpdateSaved", onSaved);
    const replaceSource = (next: DataSource) =>
      controller.updateProps({ ...base, dataSource: next });
    return { api: controller.table.api, onSaved, replaceSource };
  }

  it("leaves the replacement row intact and records no save event or undo entry for a row-saver edit", async () => {
    const pending = createPending<Item>({ id: 1, name: "stale-from-a" });
    const sourceA: DataSource = {
      getRows: () =>
        Promise.resolve({ rows: [{ id: 1, name: "initial-a" }], rowCount: 1 }),
      updateRow: () => pending.promise,
    };
    const sourceB: DataSource = {
      getRows: () =>
        Promise.resolve({ rows: [{ id: 1, name: "from-b" }], rowCount: 1 }),
      updateRow: ({ updatedRow }) => {
        const row = updatedRow as Item;
        return Promise.resolve({ ...row, name: `${row.name}!` });
      },
    };

    const { api, onSaved, replaceSource } = setupReplaceable(sourceA);
    await settle();
    expect(api.getRow(1)).toMatchObject({ name: "initial-a" });

    api.startCellEditMode({ id: 1, field: "name" });
    await api.setEditCellValue({ id: 1, field: "name", value: "edited-a" });
    api.stopCellEditMode({ id: 1, field: "name" });
    await Promise.resolve();

    replaceSource(sourceB);
    await settle();
    expect(api.getRow(1)).toMatchObject({ name: "from-b" });

    pending.arrive();
    await settle();

    expect(api.getRow(1)).toMatchObject({ name: "from-b" });
    expect(onSaved).not.toHaveBeenCalled();
    expect(api.history.canUndo()).toBe(false);

    // A save against the current data source still applies its reply.
    api.startCellEditMode({ id: 1, field: "name" });
    await api.setEditCellValue({ id: 1, field: "name", value: "edited-b" });
    api.stopCellEditMode({ id: 1, field: "name" });
    await settle();

    expect(api.getRow(1)).toMatchObject({ name: "edited-b!" });
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(api.history.canUndo()).toBe(true);
  });

  it("leaves the replacement row intact after a stale direct dataSource.editRow call", async () => {
    const pending = createPending<Item>({ id: 1, name: "stale-direct" });
    const sourceA: DataSource = {
      getRows: () =>
        Promise.resolve({ rows: [{ id: 1, name: "initial-a" }], rowCount: 1 }),
      updateRow: () => pending.promise,
    };
    const sourceB: DataSource = {
      getRows: () =>
        Promise.resolve({ rows: [{ id: 1, name: "from-b" }], rowCount: 1 }),
      updateRow: ({ updatedRow }) => Promise.resolve(updatedRow),
    };

    const { api, onSaved, replaceSource } = setupReplaceable(sourceA);
    await settle();

    const directEdit = api.dataSource.editRow({
      rowId: 1,
      updatedRow: { id: 1, name: "stale-direct" },
      previousRow: { id: 1, name: "initial-a" },
    });

    replaceSource(sourceB);
    await settle();
    expect(api.getRow(1)).toMatchObject({ name: "from-b" });

    pending.arrive();
    await directEdit;
    await settle();

    expect(api.getRow(1)).toMatchObject({ name: "from-b" });
    expect(onSaved).not.toHaveBeenCalled();
    expect(api.history.canUndo()).toBe(false);

    // Direct edit against the current data source applies its reply.
    await api.dataSource.editRow({
      rowId: 1,
      updatedRow: { id: 1, name: "updated-b" },
      previousRow: { id: 1, name: "from-b" },
    });
    expect(api.getRow(1)).toMatchObject({ name: "updated-b" });
  });
});
