import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DataSource,
  type GetRowsParams,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { ROOT_ROW_ID } from "../../../features/rows/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Item = { id: number; name: string };

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
];

/** The range of the second request of a list without pages. */
const NEXT_ROWS = { start: 25, end: 49 };

afterEach(cleanup);

/** Answers with the asked rows of a list of 50 rows. */
function serve(rowCount: number) {
  return vi.fn(
    ({ start, end }: GetRowsParams): Promise<GetRowsResponse<Item>> => {
      const length = Math.min(end, 49) - start + 1;
      const rows = Array.from({ length }, (_, index) => ({
        id: start + index + 1,
        name: `item ${start + index + 1}`,
      }));
      return Promise.resolve({ rows, rowCount });
    },
  );
}

function renderList(
  getRows: DataSource<Item>["getRows"],
  props: Partial<DataTableProps<Item>> = { lazyLoading: true },
) {
  const apiRef = createRef<DataTableApi<Item>>();
  const user = userEvent.setup();
  render(
    <DataTable<Item>
      label="Items"
      columns={COLUMNS}
      dataSource={{ getRows }}
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  return { api, user };
}

const retryButton = () =>
  screen.getByRole("button", { name: ROWS_LABELS.retry });

/** Loads the first rows of a list and then fails to load the next ones. */
async function failNextRows(
  rowCount: number,
  props?: Partial<DataTableProps<Item>>,
) {
  const getRows = serve(rowCount);
  const table = renderList(getRows, props);
  await screen.findByText("item 1");
  getRows.mockRejectedValueOnce(new Error("offline"));
  await act(() => table.api().dataSource.fetchRows(ROOT_ROW_ID, NEXT_ROWS));
  await screen.findByText(ROWS_LABELS.loadError);
  return { ...table, getRows };
}

describe("Try again after a failed request of a list without pages", () => {
  it.each([50, -1])(
    "asks for the missing rows and keeps the loaded ones, with the count %i",
    async (rowCount) => {
      const { user, getRows } = await failNextRows(rowCount, {
        lazyLoading: true,
      });
      expect(screen.getByText("item 1")).toBeDefined();

      await user.click(retryButton());

      expect(await screen.findByText("item 26")).toBeDefined();
      expect(getRows.mock.lastCall?.[0]).toMatchObject(NEXT_ROWS);
      expect(screen.getByText("item 1")).toBeDefined();
      expect(screen.queryByText(ROWS_LABELS.loadError)).toBeNull();
    },
  );

  it.each([true, false])(
    "loads from the start without a loaded row, with lazyLoading %s",
    async (lazyLoading) => {
      const getRows = serve(50);
      getRows.mockRejectedValueOnce(new Error("offline"));
      const { user } = renderList(getRows, { lazyLoading });
      await screen.findByText(ROWS_LABELS.loadError);

      await user.click(retryButton());

      expect(await screen.findByText("item 1")).toBeDefined();
      expect(getRows).toHaveBeenCalledTimes(2);
      expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 0, end: 24 });
    },
  );

  it.each([false, true])(
    "asks the server, not the cache, after a failed refresh, with lazyLoading %s",
    async (lazyLoading) => {
      const getRows = serve(50);
      const { api, user } = renderList(getRows, { lazyLoading });
      await screen.findByText("item 1");
      getRows.mockRejectedValueOnce(new Error("offline"));
      await act(() =>
        api().dataSource.fetchRows(ROOT_ROW_ID, { skipCache: true }),
      );
      await screen.findByText(ROWS_LABELS.loadError);
      getRows.mockResolvedValueOnce({
        rows: [{ id: 1, name: "new item" }],
        rowCount: 1,
      });

      await user.click(retryButton());

      expect(getRows).toHaveBeenCalledTimes(3);
      expect(await screen.findByText("new item")).toBeDefined();
    },
  );
});

/** The height of two rows of 44 pixels. */
const PAIR_HEIGHT = 88;

/** A list of rows, with the ids from 1, whose order on the server can change. */
function serveInOrder(rowCount = 4) {
  let ids: ReadonlyArray<number> = Array.from(
    { length: rowCount },
    (_, index) => index + 1,
  );
  const getRows = vi.fn(
    ({ start, end }: GetRowsParams): Promise<GetRowsResponse<Item>> => {
      const rows = ids
        .slice(start, end + 1)
        .map((id) => ({ id, name: `item ${id}` }));
      return Promise.resolve({ rows, rowCount: ids.length });
    },
  );
  const reorder = (next: ReadonlyArray<number>) => {
    ids = next;
  };
  return { getRows, reorder };
}

/** Renders a list without pages whose view holds one page of 2 rows. */
function renderPairs(getRows: DataSource<Item>["getRows"]) {
  // jsdom has no layout. Each element reports the height of two rows, so the view holds one page.
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(
    PAIR_HEIGHT,
  );
  const list = renderList(getRows, {
    lazyLoading: true,
    lazyLoadingRequestThrottleMs: 0,
    height: PAIR_HEIGHT,
    rowBufferPx: 0,
    pageSizeOptions: [2],
    initialState: { pagination: { paginationModel: { pageSize: 2 } } },
  });
  const places = () =>
    list.api().getState().serverBranches?.get(ROOT_ROW_ID)?.rowIds;
  /** Scrolls to a page, from 0. */
  const show = (page: number) =>
    act(() => list.api().scroll({ top: page * PAIR_HEIGHT }));
  return { ...list, places, show };
}

/** The places of 8 rows after the second page took row 2 from the first one. */
const AFTER_MOVE = [1, null, 2, 4, 5, 6, 7, 8];

/**
 * Loads all 8 rows, so that the second page takes a row from the first one, and then fails to load
 * the first page again.
 */
async function failFirstPage() {
  const { getRows, reorder } = serveInOrder(8);
  const list = renderPairs(getRows);
  const { places, show } = list;
  await vi.waitFor(() =>
    expect(places()).toEqual([1, 2, null, null, null, null, null, null]),
  );
  show(2);
  await vi.waitFor(() => expect(places()?.[5]).toBe(6));
  show(3);
  await vi.waitFor(() => expect(places()?.[7]).toBe(8));
  reorder([1, 3, 2, 4, 5, 6, 7, 8]);
  show(1);
  await vi.waitFor(() => expect(places()).toEqual(AFTER_MOVE));
  getRows.mockRejectedValueOnce(new Error("offline"));
  show(0);
  await screen.findByText(ROWS_LABELS.loadError);
  expect(getRows).toHaveBeenCalledTimes(5);
  expect(places()).toEqual(AFTER_MOVE);
  return { ...list, getRows };
}

describe("Try again of a page that lost a row in a list without pages", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks the server, not the cache, and shows the new order", async () => {
    const { getRows, reorder } = serveInOrder();
    const { user, places, show } = renderPairs(getRows);
    await vi.waitFor(() => expect(places()).toEqual([1, 2, null, null]));
    reorder([1, 3, 2, 4]);
    // The second page takes row 2 from the first one.
    show(1);
    await vi.waitFor(() => expect(places()).toEqual([1, null, 2, 4]));
    getRows.mockRejectedValueOnce(new Error("offline"));
    show(0);
    await screen.findByText(ROWS_LABELS.loadError);
    expect(getRows).toHaveBeenCalledTimes(3);

    await user.click(retryButton());

    expect(getRows).toHaveBeenCalledTimes(4);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 0, end: 1 });
    await vi.waitFor(() => expect(places()?.slice(0, 2)).toEqual([1, 3]));
    show(1);
    await vi.waitFor(() => expect(places()).toEqual([1, 3, 2, 4]));
  });

  it("keeps the other loaded rows and takes the new rows of the first page", async () => {
    const { user, getRows, places } = await failFirstPage();

    await user.click(retryButton());

    expect(getRows).toHaveBeenCalledTimes(6);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 0, end: 1 });
    await vi.waitFor(() => expect(places()).toEqual([1, 3, 2, 4, 5, 6, 7, 8]));
    expect(screen.queryByText(ROWS_LABELS.loadError)).toBeNull();
  });

  it("leaves the list as it was, with the error, after a second failure", async () => {
    const { user, getRows, places } = await failFirstPage();
    getRows.mockRejectedValueOnce(new Error("offline"));

    await user.click(retryButton());

    expect(getRows).toHaveBeenCalledTimes(6);
    expect(await screen.findByText(ROWS_LABELS.loadError)).toBeDefined();
    expect(places()).toEqual(AFTER_MOVE);
    expect(screen.getByText("item 1")).toBeDefined();
  });
});

describe("the next rows of a list without pages", () => {
  it.each([
    { count: "an unknown number", rowCount: -1, bars: 1 },
    { count: "a known number", rowCount: 50, bars: 0 },
  ])(
    "show $bars progress bars while they load, with $count of rows",
    async ({ rowCount, bars }) => {
      const getRows = serve(rowCount);
      const { api } = renderList(getRows);
      await screen.findByText("item 1");
      getRows.mockReturnValueOnce(new Promise(() => {}));

      act(() => {
        void api().dataSource.fetchRows(ROOT_ROW_ID, NEXT_ROWS);
      });

      expect(
        screen.queryAllByRole("progressbar", { name: ROWS_LABELS.loading }),
      ).toHaveLength(bars);
    },
  );
});

describe("the error line over loaded rows", () => {
  it.each([
    { when: "with a height", height: 400, place: "absolute", not: "sticky" },
    {
      when: "without a height",
      height: undefined,
      place: "sticky",
      not: "absolute",
    },
  ])("is $place $when", async ({ height, place, not }) => {
    await failNextRows(50, { lazyLoading: true, height });

    const line = screen.getByText(ROWS_LABELS.loadError).closest("div");

    expect(line?.classList.contains(place)).toBe(true);
    expect(line?.classList.contains(not)).toBe(false);
  });
});

type Folder = { id: string; name: string; children: number };

const DOCS: Folder = { id: "docs", name: "Docs", children: 1 };

/** The request of a group without lazy loading, also if it has loaded rows. */
const ALL_ROWS = { start: 0, end: Number.MAX_SAFE_INTEGER };

/** Opens a group of a server whose rows fail to load. A second request never ends. */
async function failGroup() {
  const user = userEvent.setup();
  let childRequests = 0;
  const dataSource: DataSource<Folder> = {
    getRows: ({ groupKeys }) => {
      if (groupKeys.length === 0) {
        return Promise.resolve({ rows: [DOCS], rowCount: 1 });
      }
      childRequests += 1;
      if (childRequests === 1) return Promise.reject(new Error("offline"));
      return new Promise(() => {});
    },
    getGroupKey: (row) => row.name,
    getChildrenCount: (row) => row.children,
  };
  render(
    <DataTable
      label="Folders"
      columns={[{ field: "id", headerName: "Key" }]}
      dataSource={dataSource}
      treeData
    />,
  );
  const toggle = await screen.findByRole("button", {
    name: ROWS_LABELS.expandGroup,
  });
  const row = toggle.closest<HTMLElement>('[role="row"]');
  if (row == null) throw new Error("the toggle has no row");
  expect(row.textContent).toContain("(1)");
  await user.click(toggle);
  await within(row).findByText(ROWS_LABELS.loadError);
  return { user, row };
}

describe("the error of a group", () => {
  it("replaces its count", async () => {
    const { row } = await failGroup();

    expect(row.textContent).not.toContain("(1)");
  });

  it("gives the focus to the toggle after Try again", async () => {
    const { user, row } = await failGroup();

    await user.click(
      within(row).getByRole("button", { name: ROWS_LABELS.retry }),
    );

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(
        within(row).getByRole("button", { name: ROWS_LABELS.collapseGroup }),
      ),
    );
  });

  it("asks the server, not the cache, after Try again", async () => {
    const user = userEvent.setup();
    let child: Folder = { id: "readme", name: "Readme", children: 0 };
    const getRows = vi.fn(
      ({ groupKeys }: GetRowsParams): Promise<GetRowsResponse<Folder>> => {
        const rows = groupKeys.length === 0 ? [DOCS] : [child];
        return Promise.resolve({ rows, rowCount: 1 });
      },
    );
    const apiRef = createRef<DataTableApi<Folder>>();
    render(
      <DataTable<Folder>
        label="Folders"
        columns={[{ field: "id", headerName: "Key" }]}
        dataSource={{
          getRows,
          getGroupKey: (row) => row.name,
          getChildrenCount: (row) => row.children,
        }}
        apiRef={apiRef}
        treeData
      />,
    );
    await user.click(
      await screen.findByRole("button", { name: ROWS_LABELS.expandGroup }),
    );
    await screen.findByText("readme");
    child = { id: "notes", name: "Notes", children: 0 };
    getRows.mockRejectedValueOnce(new Error("offline"));
    await act(async () => {
      await apiRef.current?.dataSource.fetchRows("docs", { skipCache: true });
    });
    await screen.findByText(ROWS_LABELS.loadError);

    await user.click(retryButton());

    expect(getRows).toHaveBeenCalledTimes(4);
    expect(getRows.mock.lastCall?.[0]).toMatchObject(ALL_ROWS);
    expect(await screen.findByText("notes")).toBeDefined();
  });
});

/** The height of one row, in pixels. */
const ROW_HEIGHT = 44;

/** Long enough that a scroll asks for no rows again while a test runs. */
const NO_MORE_SCROLL_REQUESTS_MS = 100_000;

/** A server with one group of files, which answers with the asked range. */
function serveFiles(childCount: number) {
  const docs: Folder = { ...DOCS, children: childCount };
  const files = Array.from({ length: childCount }, (_, index) => ({
    id: `file ${index + 1}`,
    name: `File ${index + 1}`,
    children: 0,
  }));
  return vi.fn(
    ({
      groupKeys,
      start,
      end,
    }: GetRowsParams): Promise<GetRowsResponse<Folder>> => {
      if (groupKeys.length === 0) {
        return Promise.resolve({ rows: [docs], rowCount: 1 });
      }
      const rows = files.slice(start, end + 1);
      return Promise.resolve({ rows, rowCount: childCount });
    },
  );
}

/** A list without pages with one closed group, whose rows load in ranges of 2. */
async function renderRangedGroup(childCount: number, rowsInView = 4) {
  // jsdom has no layout. Each element reports the height of the view.
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(
    rowsInView * ROW_HEIGHT,
  );
  const getRows = serveFiles(childCount);
  const apiRef = createRef<DataTableApi<Folder>>();
  const user = userEvent.setup();
  render(
    <DataTable<Folder>
      label="Folders"
      columns={[{ field: "id", headerName: "Key" }]}
      dataSource={{
        getRows,
        getGroupKey: (row) => row.name,
        getChildrenCount: (row) => row.children,
      }}
      apiRef={apiRef}
      treeData
      lazyLoading
      lazyLoadingRequestThrottleMs={NO_MORE_SCROLL_REQUESTS_MS}
      height={rowsInView * ROW_HEIGHT}
      rowBufferPx={0}
      pageSizeOptions={[2]}
      initialState={{ pagination: { paginationModel: { pageSize: 2 } } }}
    />,
  );
  const toggle = await screen.findByRole("button", {
    name: ROWS_LABELS.expandGroup,
  });
  const row = toggle.closest<HTMLElement>('[role="row"]');
  if (row == null) throw new Error("the toggle has no row");
  /** The places of the rows of the group. */
  const places = () =>
    apiRef.current?.getState().serverBranches?.get("docs")?.rowIds;
  const fetchRange = (start: number, end: number, skipCache = false) =>
    act(async () => {
      await apiRef.current?.dataSource.fetchRows("docs", {
        start,
        end,
        skipCache,
      });
    });
  const retry = () =>
    user.click(within(row).getByRole("button", { name: ROWS_LABELS.retry }));
  return { user, getRows, row, places, fetchRange, retry };
}

/** Opens the group, loads its first range, and then fails to load the range from place 2. */
async function failLaterRange(childCount: number, rowsInView?: number) {
  const group = await renderRangedGroup(childCount, rowsInView);
  await group.user.click(
    within(group.row).getByRole("button", { name: ROWS_LABELS.expandGroup }),
  );
  await vi.waitFor(() => expect(group.places()?.[1]).toBe("file 2"));
  group.getRows.mockRejectedValueOnce(new Error("offline"));
  await group.fetchRange(2, Math.min(3, childCount - 1));
  await within(group.row).findByText(ROWS_LABELS.loadError);
  return group;
}

/** The places of 6 rows of a group of which only the first range is loaded. */
const FIRST_RANGE_LOADED = ["file 1", "file 2", null, null, null, null];

describe("Try again of a group that loads its rows in ranges", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks for the range in view and keeps the loaded rows", async () => {
    const { getRows, places, retry } = await failLaterRange(6);
    expect(places()).toEqual(FIRST_RANGE_LOADED);

    await retry();

    expect(getRows.mock.lastCall?.[0]).toMatchObject({
      groupKeys: ["Docs"],
      start: 2,
      end: 3,
    });
    await vi.waitFor(() =>
      expect(places()).toEqual([
        "file 1",
        "file 2",
        "file 3",
        "file 4",
        null,
        null,
      ]),
    );
    expect(screen.getByText("file 1")).toBeDefined();
    expect(screen.getByText("file 3")).toBeDefined();
    expect(screen.queryByText(ROWS_LABELS.loadError)).toBeNull();
  });

  it("keeps the loaded rows, with the error, after a second failure", async () => {
    const { getRows, row, places, retry } = await failLaterRange(6);
    getRows.mockRejectedValueOnce(new Error("offline"));

    await retry();

    expect(getRows).toHaveBeenCalledTimes(4);
    expect(await within(row).findByText(ROWS_LABELS.loadError)).toBeDefined();
    expect(places()).toEqual(FIRST_RANGE_LOADED);
    expect(screen.getByText("file 1")).toBeDefined();
    expect(screen.getByText("file 2")).toBeDefined();
  });

  it("asks for every skeleton of the group that is in view", async () => {
    // The view holds the group and its 6 places.
    const { getRows, retry } = await failLaterRange(6, 7);

    await retry();

    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 2, end: 5 });
  });
});

describe("Try again of a ranged group without a skeleton in view", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { childCount: 6, end: 3 },
    // The page of place 2 would end at place 3, which the group does not have.
    { childCount: 3, end: 2 },
  ])(
    "asks a closed group of $childCount rows for places 2 to $end",
    async ({ childCount, end }) => {
      const { user, getRows, row, places, retry } =
        await failLaterRange(childCount);
      await user.click(
        within(row).getByRole("button", { name: ROWS_LABELS.collapseGroup }),
      );

      await retry();

      expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 2, end });
      await vi.waitFor(() => expect(places()?.[2]).toBe("file 3"));
      expect(places()?.slice(0, 2)).toEqual(["file 1", "file 2"]);
    },
  );

  it("asks for the first range and keeps all rows if no row is missing", async () => {
    const { getRows, row, places, fetchRange, retry } = await failLaterRange(4);
    const all = ["file 1", "file 2", "file 3", "file 4"];
    await fetchRange(2, 3);
    expect(places()).toEqual(all);
    getRows.mockRejectedValueOnce(new Error("offline"));
    await fetchRange(2, 3, true);
    await within(row).findByText(ROWS_LABELS.loadError);
    getRows.mockRejectedValueOnce(new Error("offline"));

    await retry();

    expect(getRows).toHaveBeenCalledTimes(6);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 0, end: 1 });
    await within(row).findByText(ROWS_LABELS.loadError);
    expect(places()).toEqual(all);

    await retry();

    // The cache has the first range, but the server must answer.
    expect(getRows).toHaveBeenCalledTimes(7);
    expect(places()).toEqual(all);
    expect(screen.queryByText(ROWS_LABELS.loadError)).toBeNull();
  });
});

describe("Try again of a ranged group without a loaded row", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads from the start", async () => {
    const { user, getRows, row, places, retry } = await renderRangedGroup(6);
    getRows.mockRejectedValueOnce(new Error("offline"));
    await user.click(
      within(row).getByRole("button", { name: ROWS_LABELS.expandGroup }),
    );
    await within(row).findByText(ROWS_LABELS.loadError);

    await retry();

    expect(getRows).toHaveBeenCalledTimes(3);
    expect(getRows.mock.lastCall?.[0]).toMatchObject({ start: 0, end: 1 });
    await vi.waitFor(() => expect(places()).toEqual(FIRST_RANGE_LOADED));
  });
});
