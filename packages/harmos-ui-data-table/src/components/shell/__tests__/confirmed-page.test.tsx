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
import { type PaginationModel } from "../../../features/pagination/types";
import { type SortModel } from "../../../features/sorting/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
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

const SHOWN = { ignore: "[aria-live]" };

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

afterEach(cleanup);

describe("confirmed page in the footer while a page loads", () => {
  it("keeps 11–15 and disables Next while page 3 loads, then shows 16–18 of 18", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { user } = renderTable({
      dataSource,
      dataSourceKeepPreviousData: true,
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

    expect(
      screen.getByText(
        SHELL_LABELS.displayedRows({
          from: 11,
          to: 15,
          count: -1,
          estimated: null,
        }),
        SHOWN,
      ),
    ).toBeDefined();
    expect(isNextDisabled()).toBe(true);

    await act(async () =>
      answer(1).resolve({
        rows: makeItems(16, 3),
        pageInfo: { hasNextPage: false },
      }),
    );

    expect(
      screen.getByText(
        SHELL_LABELS.displayedRows({
          from: 16,
          to: 18,
          count: 18,
          estimated: null,
        }),
        SHOWN,
      ),
    ).toBeDefined();
    expect(isNextDisabled()).toBe(true);
  });

  it("returns to page 2 and shows 11–15 of 15 when an unknown-count page answers empty", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { apiRef, user } = renderTable({
      dataSource,
      dataSourceKeepPreviousData: true,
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

    await act(async () =>
      answer(1).resolve({
        rows: [],
        pageInfo: { hasNextPage: false },
      }),
    );

    await vi.waitFor(() =>
      expect(apiRef.current?.getPaginationModel().page).toBe(2),
    );
    expect(
      screen.getByText(
        SHELL_LABELS.displayedRows({
          from: 11,
          to: 15,
          count: 15,
          estimated: null,
        }),
        SHOWN,
      ),
    ).toBeDefined();
  });

  it("stays on page 3 with the error view and Retry when the request rejects", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { apiRef, user } = renderTable({
      dataSource,
      dataSourceKeepPreviousData: true,
      onDataSourceError: vi.fn(),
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

    await act(async () => answer(1).reject(new Error("offline")));

    expect(apiRef.current?.getPaginationModel().page).toBe(3);
    expect(screen.getByText(ROWS_LABELS.loadError, SHOWN)).toBeDefined();
    expect(
      screen.getByRole("button", { name: ROWS_LABELS.retry }),
    ).toBeDefined();
  });

  it("keeps 1–5 of 18 and Next enabled while loading with rowCount 18 and kept rows", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { user } = renderTable({
      dataSource,
      dataSourceKeepPreviousData: true,
      rowCount: 18,
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 5 } },
      },
    });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () =>
      answer(0).resolve({ rows: makeItems(1, 5), rowCount: 18 }),
    );

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));

    expect(
      screen.getByText(
        SHELL_LABELS.displayedRows({
          from: 1,
          to: 5,
          count: 18,
          estimated: null,
        }),
        SHOWN,
      ),
    ).toBeDefined();
    expect(isNextDisabled()).toBe(false);
  });

  it("shows 6–10 of 18 while loading when a default dataSource clears its rows", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { user } = renderTable({
      dataSource,
      rowCount: 18,
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 5 } },
      },
    });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () =>
      answer(0).resolve({ rows: makeItems(1, 5), rowCount: 18 }),
    );

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));

    expect(
      screen.getByText(
        SHELL_LABELS.displayedRows({
          from: 6,
          to: 10,
          count: 18,
          estimated: null,
        }),
        SHOWN,
      ),
    ).toBeDefined();
  });
});

interface ServerQuery {
  paginationModel: PaginationModel;
  sortModel: SortModel;
  filterModel: FilterModel;
}

interface ServerControls {
  finishLoad: (overrideRows?: ReadonlyArray<Item>) => void;
  replaceRows: (nextRows: ReadonlyArray<Item>) => void;
}

const SERVER_ITEMS = makeItems(1, 15);
const SERVER_PAGE_SIZE_OPTIONS = [5, 10];
const SERVER_INITIAL_STATE: DataTableInitialState = {
  pagination: { paginationModel: { page: 0, pageSize: 5 } },
};

function sliceServerRows({
  paginationModel,
  sortModel,
  filterModel,
}: ServerQuery): ReadonlyArray<Item> {
  let list: ReadonlyArray<Item> = SERVER_ITEMS;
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
}: {
  apiRef: RefObject<DataTableApi<Item> | null>;
  controlsRef: RefObject<ServerControls | null>;
  extraProps: Partial<DataTableProps<Item>>;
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
    sliceServerRows(queryRef.current),
  );
  const [loading, setLoading] = useState(false);

  useImperativeHandle(controlsRef, () => ({
    finishLoad(overrideRows) {
      setRows(overrideRows ?? sliceServerRows(queryRef.current));
      setLoading(false);
    },
    replaceRows(nextRows) {
      setRows(nextRows);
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

function renderServerTable(extraProps: Partial<DataTableProps<Item>> = {}) {
  const apiRef = createRef<DataTableApi<Item>>();
  const controlsRef = createRef<ServerControls>();
  const user = userEvent.setup();
  render(
    <ServerPagedTable
      apiRef={apiRef}
      controlsRef={controlsRef}
      extraProps={extraProps}
    />,
  );
  const finishLoad = (overrideRows?: ReadonlyArray<Item>) => {
    const controls = controlsRef.current;
    if (controls == null) throw new Error("server controls missing");
    act(() => {
      controls.finishLoad(overrideRows);
    });
  };
  const replaceRows = (nextRows: ReadonlyArray<Item>) => {
    const controls = controlsRef.current;
    if (controls == null) throw new Error("server controls missing");
    act(() => {
      controls.replaceRows(nextRows);
    });
  };
  return { apiRef, user, finishLoad, replaceRows };
}

/** Walks Next from page 0 through empty page 3 so the table returns to page 2. */
async function walkToEmptyPage(
  harness: ReturnType<typeof renderServerTable>,
): Promise<void> {
  for (let step = 0; step < 3; step++) {
    await harness.user.click(nextButton());
    harness.finishLoad();
  }
  // Deliver the reloaded page 2 after the table returns from empty page 3.
  harness.finishLoad();
}

const ORDER_CHANGES: ReadonlyArray<{
  kind: string;
  apply: (api: DataTableApi<Item>) => void;
}> = [
  {
    kind: "sort",
    apply: (api) => api.setSortModel([{ field: "name", sort: "desc" }]),
  },
  {
    kind: "filter",
    apply: (api) =>
      api.setFilterModel({
        items: [{ field: "name", operator: "contains", value: "Item" }],
      }),
  },
];

describe("own no-next-page mark after walking past the last page", () => {
  it("sets hasNextPage to false and counts 15 rows after returning from empty page 3", async () => {
    const harness = renderServerTable();

    await walkToEmptyPage(harness);

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(2);
    expect(harness.apiRef.current?.getPaginationMeta().hasNextPage).toBe(false);
    expect(harness.apiRef.current?.getRowCount()).toBe(15);
  });

  it("clears the mark, resets rowCount to -1, and enables Next when opening page 1", async () => {
    const harness = renderServerTable();
    await walkToEmptyPage(harness);

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(1);
    expect(harness.apiRef.current?.getPaginationMeta().hasNextPage).not.toBe(
      false,
    );
    expect(harness.apiRef.current?.getRowCount()).toBe(-1);
    expect(isNextDisabled()).toBe(false);
  });

  it.each(ORDER_CHANGES)(
    "clears the mark and keeps the page controls after changing the $kind",
    async ({ apply }) => {
      const harness = renderServerTable();
      await walkToEmptyPage(harness);
      const api = harness.apiRef.current;
      expect(api).not.toBeNull();
      if (api == null) return;

      act(() => {
        apply(api);
      });
      harness.finishLoad();

      expect(api.getPaginationModel().page).toBe(0);
      expect(api.getRowsCount()).toBe(5);
      expect(api.getPaginationMeta().hasNextPage).not.toBe(false);
      expect(previousButton()).toBeDefined();
      expect(nextButton()).toBeDefined();
    },
  );

  it("clears the mark when changing the page size", async () => {
    const harness = renderServerTable();
    await walkToEmptyPage(harness);
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    act(() => {
      api.setPageSize(10);
    });
    harness.finishLoad();

    expect(api.getPaginationModel().pageSize).toBe(10);
    expect(api.getPaginationMeta().hasNextPage).not.toBe(false);
  });

  it("keeps the mark when new rows arrive for the same page, sort, and filter", async () => {
    const harness = renderServerTable();
    await walkToEmptyPage(harness);

    harness.replaceRows(makeItems(11, 5));

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(2);
    expect(harness.apiRef.current?.getPaginationMeta().hasNextPage).toBe(false);
  });

  it("calls onPaginationMetaChange with an empty object when taking the mark back", async () => {
    const onPaginationMetaChange = vi.fn();
    const harness = renderServerTable({ onPaginationMetaChange });
    await walkToEmptyPage(harness);

    expect(onPaginationMetaChange).toHaveBeenCalledWith({ hasNextPage: false });
    onPaginationMetaChange.mockClear();

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(onPaginationMetaChange).toHaveBeenCalledWith({});
  });

  it("sets no mark and leaves onPaginationMetaChange uncalled when paginationMeta sets hasNextPage true", async () => {
    const onPaginationMetaChange = vi.fn();
    const harness = renderServerTable({
      paginationMeta: { hasNextPage: true },
      onPaginationMetaChange,
    });

    await walkToEmptyPage(harness);

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(2);
    expect(harness.apiRef.current?.getPaginationMeta()).toEqual({
      hasNextPage: true,
    });
    expect(onPaginationMetaChange).not.toHaveBeenCalled();

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(1);
    expect(onPaginationMetaChange).not.toHaveBeenCalled();
  });

  it("calls onPaginationMetaChange once with hasNextPage false when a constant empty paginationMeta is not mirrored", async () => {
    const onPaginationMetaChange = vi.fn();
    const harness = renderServerTable({
      paginationMeta: {},
      onPaginationMetaChange,
    });

    await walkToEmptyPage(harness);

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(2);
    expect(onPaginationMetaChange).toHaveBeenCalledTimes(1);
    expect(onPaginationMetaChange).toHaveBeenCalledWith({ hasNextPage: false });
    expect(harness.apiRef.current?.getPaginationMeta()).toEqual({});
    expect(isNextDisabled()).toBe(false);

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(harness.apiRef.current?.getPaginationModel().page).toBe(1);
    expect(onPaginationMetaChange).toHaveBeenCalledTimes(1);
  });

  it("marks the end and clears it on page 1 with a dataSource returning no pageInfo or rowCount", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { apiRef, user } = renderTable({
      dataSource,
      pageSizeOptions: SERVER_PAGE_SIZE_OPTIONS,
      initialState: SERVER_INITIAL_STATE,
    });

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () => answer(0).resolve({ rows: makeItems(1, 5) }));

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));
    await act(async () => answer(1).resolve({ rows: makeItems(6, 5) }));

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(3));
    await act(async () => answer(2).resolve({ rows: makeItems(11, 5) }));

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(4));
    await act(async () => answer(3).resolve({ rows: [] }));

    await vi.waitFor(() =>
      expect(apiRef.current?.getPaginationModel().page).toBe(2),
    );
    await vi.waitFor(() =>
      expect(apiRef.current?.getPaginationMeta().hasNextPage).toBe(false),
    );
    expect(apiRef.current?.getRowCount()).toBe(15);

    await user.click(previousButton());

    await vi.waitFor(() =>
      expect(apiRef.current?.getPaginationModel().page).toBe(1),
    );
    await vi.waitFor(() => expect(isNextDisabled()).toBe(false));
    expect(apiRef.current?.getPaginationMeta().hasNextPage).not.toBe(false);
    expect(apiRef.current?.getRowCount()).toBe(-1);
  });

  it("leaves the own mark out of exportState and onlyChanges", async () => {
    const harness = renderServerTable();
    await walkToEmptyPage(harness);
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    const exported = api.exportState();
    expect(exported.pagination?.meta?.hasNextPage).not.toBe(false);
    const changes = api.exportState({ onlyChanges: true });
    expect(changes.pagination?.meta).toBeUndefined();
  });

  it("leaves the own mark out of exportState called inside onPaginationMetaChange", async () => {
    const exportedDuringMark: Array<DataTableInitialState> = [];
    let getApi: () => DataTableApi<Item> | null = () => null;
    const harness = renderServerTable({
      onPaginationMetaChange: (meta) => {
        const api = getApi();
        if (meta.hasNextPage === false && api != null) {
          exportedDuringMark.push(api.exportState());
        }
      },
    });
    getApi = () => harness.apiRef.current;

    await walkToEmptyPage(harness);

    expect(exportedDuringMark).toHaveLength(1);
    const snapshot = exportedDuringMark[0];
    expect(snapshot).toBeDefined();
    if (snapshot == null) return;
    expect(snapshot.pagination?.meta?.hasNextPage).not.toBe(false);
  });

  it("restores page 2 with Next enabled after a round trip through exportState", async () => {
    const first = renderServerTable();
    await walkToEmptyPage(first);
    const firstApi = first.apiRef.current;
    expect(firstApi).not.toBeNull();
    if (firstApi == null) return;
    const exported = firstApi.exportState();
    cleanup();

    const second = renderServerTable({ initialState: exported });
    const secondApi = second.apiRef.current;
    expect(secondApi).not.toBeNull();
    if (secondApi == null) return;

    expect(secondApi.getPaginationModel().page).toBe(2);
    expect(secondApi.getPaginationMeta().hasNextPage).not.toBe(false);
    expect(isNextDisabled()).toBe(false);

    await second.user.click(previousButton());
    second.finishLoad();

    expect(secondApi.getPaginationModel().page).toBe(1);
    expect(isNextDisabled()).toBe(false);
    expect(secondApi.getRowCount()).toBe(-1);
  });

  it("keeps restored hasNextPage false on another page without clearing it", async () => {
    const onPaginationMetaChange = vi.fn();
    const harness = renderServerTable({ onPaginationMetaChange });
    await walkToEmptyPage(harness);
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    onPaginationMetaChange.mockClear();

    act(() => {
      api.restoreState({
        pagination: {
          paginationModel: { page: 5, pageSize: 5 },
          meta: { hasNextPage: false },
        },
      });
    });

    expect(api.getPaginationModel().page).toBe(5);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});

    harness.finishLoad(makeItems(26, 5));

    expect(api.getPaginationModel().page).toBe(5);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});
  });

  it("transfers ownership to the app when setPaginationMeta repeats false on the marked page", async () => {
    const harness = renderServerTable();
    await walkToEmptyPage(harness);
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    act(() => {
      api.setPaginationMeta({ hasNextPage: false });
    });

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(1);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(api.exportState().pagination?.meta?.hasNextPage).toBe(false);
  });

  it("keeps app-owned hasNextPage false across page, sort, and page size changes", async () => {
    const onPaginationMetaChange = vi.fn();
    const harness = renderServerTable({
      onPaginationMetaChange,
      initialState: {
        pagination: { paginationModel: { page: 1, pageSize: 5 } },
      },
    });
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    act(() => {
      api.setPaginationMeta({ hasNextPage: false });
    });
    expect(api.getPaginationMeta().hasNextPage).toBe(false);

    await harness.user.click(previousButton());
    harness.finishLoad();
    expect(api.getPaginationModel().page).toBe(0);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});

    act(() => {
      api.setSortModel([{ field: "name", sort: "desc" }]);
    });
    harness.finishLoad();
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});

    act(() => {
      api.setPageSize(10);
    });
    harness.finishLoad();
    expect(api.getPaginationModel().pageSize).toBe(10);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});
  });

  it("keeps hasNextPage false from initialState when opening page 1", async () => {
    const harness = renderServerTable({
      initialState: {
        pagination: {
          paginationModel: { page: 2, pageSize: 5 },
          meta: { hasNextPage: false },
        },
      },
    });
    const api = harness.apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    expect(api.getPaginationModel().page).toBe(2);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);

    await harness.user.click(previousButton());
    harness.finishLoad();

    expect(api.getPaginationModel().page).toBe(1);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
  });

  it("keeps hasNextPage false when set inside onPaginationModelChange for a controlled model", async () => {
    function ControlledPaginationTable({
      apiRef,
      controlsRef,
    }: {
      apiRef: RefObject<DataTableApi<Item> | null>;
      controlsRef: RefObject<ServerControls | null>;
    }) {
      const [paginationModel, setPaginationModel] = useState<PaginationModel>({
        page: 0,
        pageSize: 5,
      });
      const queryRef = useRef<ServerQuery>({
        paginationModel: { page: 0, pageSize: 5 },
        sortModel: [],
        filterModel: { items: [] },
      });
      const [rows, setRows] = useState<ReadonlyArray<Item>>(() =>
        sliceServerRows(queryRef.current),
      );
      const [loading, setLoading] = useState(false);

      useImperativeHandle(controlsRef, () => ({
        finishLoad(overrideRows) {
          setRows(overrideRows ?? sliceServerRows(queryRef.current));
          setLoading(false);
        },
        replaceRows(nextRows) {
          setRows(nextRows);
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
          paginationModel={paginationModel}
          rows={rows}
          loading={loading}
          onPaginationModelChange={(nextModel) => {
            queryRef.current = {
              ...queryRef.current,
              paginationModel: nextModel,
            };
            setPaginationModel(nextModel);
            setLoading(true);
            if (nextModel.page === 2) {
              apiRef.current?.setPaginationMeta({ hasNextPage: false });
            }
          }}
        />
      );
    }

    const apiRef = createRef<DataTableApi<Item>>();
    const controlsRef = createRef<ServerControls>();
    const user = userEvent.setup();
    render(
      <ControlledPaginationTable apiRef={apiRef} controlsRef={controlsRef} />,
    );
    const finishLoad = () => {
      const controls = controlsRef.current;
      if (controls == null) throw new Error("server controls missing");
      act(() => {
        controls.finishLoad();
      });
    };

    await user.click(nextButton());
    finishLoad();

    await user.click(nextButton());

    expect(apiRef.current?.getPaginationModel().page).toBe(2);
    expect(apiRef.current?.getPaginationMeta().hasNextPage).toBe(false);

    finishLoad();

    expect(apiRef.current?.getPaginationModel().page).toBe(2);
    expect(apiRef.current?.getPaginationMeta().hasNextPage).toBe(false);
  });

  it("keeps rowCount at 8 while a sorted dataSource page marked by pageInfo reloads", async () => {
    const { dataSource, getRows, answer } = createSource();
    const onPaginationMetaChange = vi.fn();
    const { apiRef } = renderTable({
      dataSource,
      dataSourceKeepPreviousData: true,
      onPaginationMetaChange,
      pageSizeOptions: [10],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 10 } },
      },
    });

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () =>
      answer(0).resolve({
        rows: makeItems(1, 8),
        pageInfo: { hasNextPage: false },
      }),
    );

    const api = apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;
    expect(api.getRowCount()).toBe(8);
    expect(api.getPaginationMeta().hasNextPage).toBe(false);

    act(() => {
      api.setSortModel([{ field: "name", sort: "desc" }]);
    });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));

    expect(api.getRowCount()).toBe(8);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});

    await act(async () =>
      answer(1).resolve({
        rows: [...makeItems(1, 8)].reverse(),
        pageInfo: { hasNextPage: false },
      }),
    );

    expect(api.getRowCount()).toBe(8);
    expect(onPaginationMetaChange).not.toHaveBeenCalledWith({});
  });

  it("transfers ownership to the server when pageInfo repeats false on the marked page", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { apiRef, user } = renderTable({
      dataSource,
      pageSizeOptions: SERVER_PAGE_SIZE_OPTIONS,
      initialState: SERVER_INITIAL_STATE,
    });

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () => answer(0).resolve({ rows: makeItems(1, 5) }));

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));
    await act(async () => answer(1).resolve({ rows: makeItems(6, 5) }));

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(3));
    await act(async () => answer(2).resolve({ rows: makeItems(11, 5) }));

    await user.click(nextButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(4));
    await act(async () => answer(3).resolve({ rows: [] }));

    await vi.waitFor(() =>
      expect(apiRef.current?.getPaginationModel().page).toBe(2),
    );
    await vi.waitFor(() =>
      expect(apiRef.current?.getPaginationMeta().hasNextPage).toBe(false),
    );

    const api = apiRef.current;
    expect(api).not.toBeNull();
    if (api == null) return;

    let reloadPromise: Promise<void> | undefined;
    act(() => {
      api.dataSource.clearCache();
      reloadPromise = api.dataSource.fetchRows();
    });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(5));
    await act(async () => {
      answer(4).resolve({
        rows: makeItems(11, 5),
        pageInfo: { hasNextPage: false },
      });
      await reloadPromise;
    });

    await user.click(previousButton());
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(6));
    await act(async () => answer(5).resolve({ rows: makeItems(6, 5) }));

    await vi.waitFor(() => expect(api.getPaginationModel().page).toBe(1));
    expect(api.getPaginationMeta().hasNextPage).toBe(false);
  });

  it("exports hasNextPage false when the paginationMeta prop sets it", () => {
    const harness = renderServerTable({
      paginationMeta: { hasNextPage: false },
    });

    expect(
      harness.apiRef.current?.exportState().pagination?.meta?.hasNextPage,
    ).toBe(false);
  });
});
