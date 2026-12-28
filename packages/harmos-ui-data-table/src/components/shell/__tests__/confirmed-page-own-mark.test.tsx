import {
  createRef,
  type RefObject,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DataSource,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { type FilterModel } from "../../../features/filtering/types";
import {
  type PaginationMeta,
  type PaginationModel,
} from "../../../features/pagination/types";
import { type SortModel } from "../../../features/sorting/types";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type DataTableInitialState } from "../../../types/state";

interface Item {
  id: number;
  name: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
];

const SERVER_ITEMS = makeItems(1, 15);
const LARGE_SERVER_ITEMS = makeItems(1, 60);
const SERVER_PAGE_SIZE_OPTIONS = [5, 10];
const SERVER_INITIAL_STATE: DataTableInitialState = {
  pagination: { paginationModel: { page: 0, pageSize: 5 } },
};
const OWN_FALSE_META: PaginationMeta = { hasNextPage: false };

function makeItems(startId: number, count: number): ReadonlyArray<Item> {
  return Array.from({ length: count }, (_, index) => ({
    id: startId + index,
    name: `Item ${startId + index}`,
  }));
}

/** A data source whose answers the test gives one by one. */
function createSource() {
  const answers: Array<{
    resolve: (response: GetRowsResponse<Item>) => void;
    reject: (error: Error) => void;
  }> = [];
  const getRows = vi.fn<DataSource<Item>["getRows"]>(
    () =>
      new Promise((resolve, reject) => {
        answers.push({ resolve, reject });
      }),
  );
  const answer = (index: number) => {
    const found = answers[index];
    if (found === undefined) throw new Error(`no request ${index}`);
    return found;
  };
  return { dataSource: { getRows }, getRows, answer };
}

function previousButton() {
  return screen.getByRole("button", { name: SHELL_LABELS.previousPage });
}

function nextButton() {
  return screen.getByRole("button", { name: SHELL_LABELS.nextPage });
}

function isNextDisabled() {
  const button = nextButton();
  return (
    button.hasAttribute("disabled") ||
    button.getAttribute("aria-disabled") === "true"
  );
}

function renderTable(props: Partial<DataTableProps<Item>>) {
  const apiRef = createRef<DataTableApi<Item>>();
  const user = userEvent.setup();
  render(
    <DataTable<Item>
      label="Items"
      columns={COLUMNS}
      apiRef={apiRef}
      pageSizeOptions={[5]}
      {...props}
    />,
  );
  return { apiRef, user };
}

interface ServerQuery {
  paginationModel: PaginationModel;
  sortModel: SortModel;
  filterModel: FilterModel;
}

interface ServerControls {
  finishLoad: (overrideRows?: ReadonlyArray<Item>) => void;
}

function sliceServerRows(
  { paginationModel, sortModel, filterModel }: ServerQuery,
  items: ReadonlyArray<Item>,
): ReadonlyArray<Item> {
  let list: ReadonlyArray<Item> = items;
  const term = filterModel.items[0]?.value;
  if (typeof term === "string" && term.length > 0) {
    const lower = term.toLowerCase();
    list = list.filter((item) => item.name.toLowerCase().includes(lower));
  }
  if (sortModel[0]?.sort === "desc") {
    list = [...list].reverse();
  }
  const start = paginationModel.page * paginationModel.pageSize;
  return list.slice(start, start + paginationModel.pageSize);
}

/** A stand-in server-paged table that triggers a loading cycle on model changes. */
function ServerPagedTable({
  apiRef,
  controlsRef,
  extraProps,
  items,
}: {
  apiRef: RefObject<DataTableApi<Item> | null>;
  controlsRef: RefObject<ServerControls | null>;
  extraProps: Partial<DataTableProps<Item>>;
  items: ReadonlyArray<Item>;
}) {
  const initialPagination =
    extraProps.initialState?.pagination?.paginationModel;
  const queryRef = useRef<ServerQuery>({
    paginationModel: {
      page: initialPagination?.page ?? 0,
      pageSize: initialPagination?.pageSize ?? 5,
    },
    sortModel: extraProps.initialState?.sorting?.sortModel ?? [],
    filterModel: extraProps.initialState?.filter?.filterModel ?? { items: [] },
  });
  const [rows, setRows] = useState<ReadonlyArray<Item>>(() =>
    sliceServerRows(queryRef.current, items),
  );
  const [loading, setLoading] = useState(false);

  useImperativeHandle(controlsRef, () => ({
    finishLoad(overrideRows) {
      setRows(overrideRows ?? sliceServerRows(queryRef.current, items));
      setLoading(false);
    },
  }));

  return (
    <DataTable<Item>
      label="Items"
      columns={COLUMNS}
      apiRef={apiRef}
      paginationMode="server"
      sortingMode="server"
      filterMode="server"
      pageSizeOptions={SERVER_PAGE_SIZE_OPTIONS}
      initialState={SERVER_INITIAL_STATE}
      rows={rows}
      loading={loading}
      onPaginationModelChange={(paginationModel) => {
        queryRef.current = { ...queryRef.current, paginationModel };
        setLoading(true);
      }}
      onSortModelChange={(sortModel) => {
        queryRef.current = { ...queryRef.current, sortModel };
        setLoading(true);
      }}
      onFilterModelChange={(filterModel) => {
        queryRef.current = { ...queryRef.current, filterModel };
        setLoading(true);
      }}
      {...extraProps}
    />
  );
}

function renderServerTable(
  extraProps: Partial<DataTableProps<Item>> = {},
  items: ReadonlyArray<Item> = SERVER_ITEMS,
) {
  const apiRef = createRef<DataTableApi<Item>>();
  const controlsRef = createRef<ServerControls>();
  const user = userEvent.setup();
  render(
    <ServerPagedTable
      apiRef={apiRef}
      controlsRef={controlsRef}
      extraProps={extraProps}
      items={items}
    />,
  );
  const finishLoad = (overrideRows?: ReadonlyArray<Item>) => {
    const controls = controlsRef.current;
    if (controls == null) throw new Error("server controls missing");
    act(() => {
      controls.finishLoad(overrideRows);
    });
  };
  return { apiRef, user, finishLoad };
}

interface MirroredMetaControls extends ServerControls {
  getMeta: () => PaginationMeta | undefined;
  setMeta: (next: PaginationMeta | undefined) => void;
}

/** A stand-in server-paged table that mirrors onPaginationMetaChange into its paginationMeta prop. */
function MirroredMetaServerTable({
  apiRef,
  controlsRef,
  onMetaChange,
}: {
  apiRef: RefObject<DataTableApi<Item> | null>;
  controlsRef: RefObject<MirroredMetaControls | null>;
  onMetaChange: (meta: PaginationMeta) => void;
}) {
  const queryRef = useRef<ServerQuery>({
    paginationModel: { page: 0, pageSize: 5 },
    sortModel: [],
    filterModel: { items: [] },
  });
  const [rows, setRows] = useState<ReadonlyArray<Item>>(() =>
    sliceServerRows(queryRef.current, SERVER_ITEMS),
  );
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<PaginationMeta | undefined>(undefined);
  const metaRef = useRef<PaginationMeta | undefined>(meta);
  metaRef.current = meta;

  useImperativeHandle(controlsRef, () => ({
    finishLoad(overrideRows) {
      setRows(overrideRows ?? sliceServerRows(queryRef.current, SERVER_ITEMS));
      setLoading(false);
    },
    getMeta() {
      return metaRef.current;
    },
    setMeta(next) {
      setMeta(next);
    },
  }));

  return (
    <DataTable<Item>
      label="Items"
      columns={COLUMNS}
      apiRef={apiRef}
      paginationMode="server"
      sortingMode="server"
      filterMode="server"
      pageSizeOptions={SERVER_PAGE_SIZE_OPTIONS}
      initialState={SERVER_INITIAL_STATE}
      rows={rows}
      loading={loading}
      paginationMeta={meta}
      onPaginationMetaChange={(next) => {
        onMetaChange(next);
        setMeta(next);
      }}
      onPaginationModelChange={(paginationModel) => {
        queryRef.current = { ...queryRef.current, paginationModel };
        setLoading(true);
      }}
      onSortModelChange={(sortModel) => {
        queryRef.current = { ...queryRef.current, sortModel };
        setLoading(true);
      }}
      onFilterModelChange={(filterModel) => {
        queryRef.current = { ...queryRef.current, filterModel };
        setLoading(true);
      }}
    />
  );
}

function renderMirroredMetaTable() {
  const apiRef = createRef<DataTableApi<Item>>();
  const controlsRef = createRef<MirroredMetaControls>();
  const onPaginationMetaChange = vi.fn<(meta: PaginationMeta) => void>();
  const user = userEvent.setup();
  render(
    <MirroredMetaServerTable
      apiRef={apiRef}
      controlsRef={controlsRef}
      onMetaChange={onPaginationMetaChange}
    />,
  );
  const finishLoad = (overrideRows?: ReadonlyArray<Item>) => {
    const controls = controlsRef.current;
    if (controls == null) throw new Error("mirrored controls missing");
    act(() => {
      controls.finishLoad(overrideRows);
    });
  };
  const getMeta = () => {
    const controls = controlsRef.current;
    if (controls == null) throw new Error("mirrored controls missing");
    return controls.getMeta();
  };
  const setMeta = (next: PaginationMeta | undefined) => {
    const controls = controlsRef.current;
    if (controls == null) throw new Error("mirrored controls missing");
    act(() => {
      controls.setMeta(next);
    });
  };
  return {
    apiRef,
    user,
    finishLoad,
    getMeta,
    setMeta,
    onPaginationMetaChange,
  };
}

/** Walks Next from page 0 through empty page 3 so the table returns to page 2. */
async function walkToEmptyPage(harness: {
  user: ReturnType<typeof userEvent.setup>;
  finishLoad: (overrideRows?: ReadonlyArray<Item>) => void;
}): Promise<void> {
  for (let step = 0; step < 3; step++) {
    await harness.user.click(nextButton());
    harness.finishLoad();
  }
  // Deliver the reloaded page 2 after the table returns from empty page 3.
  harness.finishLoad();
}

const SAME_SIZE_JUMPS: ReadonlyArray<{
  kind: string;
  jump: (api: DataTableApi<Item>) => void;
}> = [
  {
    kind: "setPage",
    jump: (api) => api.setPage(9),
  },
  {
    kind: "restoreState",
    jump: (api) =>
      api.restoreState({ pagination: { paginationModel: { page: 9 } } }),
  },
];

const OTHER_SIZE_JUMPS: ReadonlyArray<{
  kind: string;
  jump: (api: DataTableApi<Item>) => void;
}> = [
  {
    kind: "setPaginationModel",
    jump: (api) => api.setPaginationModel({ page: 1, pageSize: 100 }),
  },
  {
    kind: "restoreState",
    jump: (api) =>
      api.restoreState({
        pagination: { paginationModel: { page: 1, pageSize: 100 } },
      }),
  },
];

afterEach(cleanup);

describe("own no-next-page mark ownership and jumps", () => {
  it("does not claim server-owned hasNextPage false on reloaded page 2", async () => {
    const { dataSource, getRows, answer } = createSource();
    const onPaginationMetaChange = vi.fn();
    const { apiRef, user } = renderTable({
      dataSource,
      dataSourceCache: null,
      pageSizeOptions: [5],
      onPaginationMetaChange,
      initialState: {
        pagination: { paginationModel: { page: 2, pageSize: 5 } },
      },
    });

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () =>
      answer(0).resolve({
        rows: makeItems(11, 5),
        pageInfo: { hasNextPage: true },
      }),
    );

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));
    await act(async () => answer(1).resolve({ rows: [] }));

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(3));
    await act(async () =>
      answer(2).resolve({
        rows: makeItems(11, 5),
        pageInfo: { hasNextPage: false },
      }),
    );

    const api = apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    await vi.waitFor(() => expect(api.getPaginationModel().page).toBe(2));
    expect(api.exportState().pagination?.meta?.hasNextPage).toBe(false);

    onPaginationMetaChange.mockClear();
    await user.click(previousButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(4));
    await act(async () => answer(3).resolve({ rows: makeItems(6, 5) }));

    await vi.waitFor(() => expect(api.getPaginationModel().page).toBe(1));
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});
  });

  it("keeps initialState hasNextPage false after returning from an empty page and changing the sort", () => {
    const harness = renderServerTable({
      initialState: {
        pagination: {
          paginationModel: { page: 0, pageSize: 5 },
          meta: { hasNextPage: false },
        },
      },
    });
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    expect(api.getPaginationModel().page).toBe(0);

    act(() => {
      api.setPage(1);
    });
    harness.finishLoad([]);
    // Deliver the reloaded page 0 after the table returns from empty page 1.
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(0);

    act(() => {
      api.setSortModel([{ field: "name", sort: "desc" }]);
    });
    harness.finishLoad();

    expect(api.getPaginationMeta().hasNextPage).toBe(false);
  });

  it("drops a mirrored own mark on page 1 and keeps it out of exportState", async () => {
    const harness = renderMirroredMetaTable();
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    await walkToEmptyPage(harness);

    expect(api.getPaginationModel().page).toBe(2);
    expect(harness.getMeta()?.hasNextPage).toBe(false);
    expect(api.exportState().pagination?.meta?.hasNextPage).not.toBe(false);

    harness.onPaginationMetaChange.mockClear();
    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(1);
    expect(harness.onPaginationMetaChange).toHaveBeenCalledWith({});
    expect(isNextDisabled()).toBe(false);
    expect(api.getRowCount()).toBe(-1);
  });

  it("keeps app-owned paginationMeta false and skips onPaginationMetaChange on page change", async () => {
    const onPaginationMetaChange = vi.fn();
    const harness = renderServerTable({
      paginationMeta: OWN_FALSE_META,
      onPaginationMetaChange,
      initialState: {
        pagination: { paginationModel: { page: 2, pageSize: 5 } },
      },
    });
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(1);
    expect(onPaginationMetaChange).not.toHaveBeenCalled();
    expect(api.exportState().pagination?.meta?.hasNextPage).toBe(false);
  });

  it.each(SAME_SIZE_JUMPS)(
    "returns to page 0 without marking the end after jumping to an empty page via $kind",
    ({ jump }) => {
      const harness = renderServerTable();
      const api = harness.apiRef.current;
      expect(api).not.toBeNull();
      if (api == null) return;

      expect(api.getPaginationModel().page).toBe(0);
      expect(api.getRowsCount()).toBe(5);

      act(() => {
        jump(api);
      });
      harness.finishLoad();
      // Deliver the reloaded page 0 after the table returns from empty page 9.
      harness.finishLoad();

      expect(api.getPaginationModel().page).toBe(0);
      expect(api.getPaginationMeta().hasNextPage).not.toBe(false);
      expect(isNextDisabled()).toBe(false);
      expect(api.getRowCount()).toBe(-1);
    },
  );

  it("still marks the end after stepping one page past the last page", async () => {
    const harness = renderServerTable({
      initialState: {
        pagination: { paginationModel: { page: 2, pageSize: 5 } },
      },
    });
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    await harness.user.click(nextButton());
    harness.finishLoad();
    // Deliver the reloaded page 2 after the table returns from empty page 3.
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(2);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
  });

  it.each(OTHER_SIZE_JUMPS)(
    "returns to page 0 with size 5 without marking the end after jumping to an empty page with another size via $kind",
    ({ jump }) => {
      const harness = renderServerTable(
        {
          pageSizeOptions: [5, 100],
          initialState: {
            pagination: { paginationModel: { page: 0, pageSize: 5 } },
          },
        },
        LARGE_SERVER_ITEMS,
      );
      const api = harness.apiRef.current;
      expect(api).not.toBeNull();
      if (api == null) return;

      expect(api.getPaginationModel()).toEqual({ page: 0, pageSize: 5 });
      expect(api.getRowsCount()).toBe(5);

      act(() => {
        jump(api);
      });
      harness.finishLoad();
      // Deliver the reloaded page 0 with size 5 after returning from the empty page.
      harness.finishLoad();

      expect(api.getPaginationModel()).toEqual({ page: 0, pageSize: 5 });
      expect(api.getPaginationMeta().hasNextPage).not.toBe(false);
      expect(isNextDisabled()).toBe(false);
      expect(api.getRowCount()).toBe(-1);
    },
  );

  it("marks, clears, and marks again when the app mirrors paginationMeta", async () => {
    const harness = renderMirroredMetaTable();
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    await walkToEmptyPage(harness);

    expect(api.getPaginationModel().page).toBe(2);
    expect(harness.getMeta()?.hasNextPage).toBe(false);

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(1);
    expect(harness.getMeta()).toEqual({});

    await harness.user.click(nextButton());
    harness.finishLoad();

    await harness.user.click(nextButton());
    harness.finishLoad();
    // Deliver the reloaded page 2 after the table returns from empty page 3 again.
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(2);
    expect(harness.getMeta()).toEqual({ hasNextPage: false });
    expect(isNextDisabled()).toBe(true);
  });

  it("clears stale own mark from state after returning to page 1 under a mirrored prop", async () => {
    const harness = renderMirroredMetaTable();
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    await walkToEmptyPage(harness);

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(1);
    expect(harness.getMeta()).toEqual({});
    expect(api.getState().paginationMeta.hasNextPage).not.toBe(false);

    harness.setMeta(undefined);

    expect(api.getPaginationModel().page).toBe(1);
    expect(api.getPaginationMeta().hasNextPage).not.toBe(false);
    expect(isNextDisabled()).toBe(false);
  });
});
