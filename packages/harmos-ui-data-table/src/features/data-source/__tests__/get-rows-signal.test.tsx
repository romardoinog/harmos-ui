import { createRef, StrictMode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type DataSource, type GetRowsResponse } from "../types";

interface Item {
  id: number;
  name: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
];

afterEach(cleanup);

/** A data source whose answers the test gives one by one. */
function createSource() {
  const answers: Array<{
    resolve: (response: GetRowsResponse<Item>) => void;
    reject: (reason: unknown) => void;
  }> = [];
  const getRows = vi.fn<DataSource<Item>["getRows"]>(
    () =>
      new Promise((resolve, reject) => {
        answers.push({ resolve, reject });
      }),
  );
  const dataSource: DataSource<Item> = { getRows };
  const answer = (index: number) => {
    const found = answers[index];
    if (found === undefined) throw new Error(`no request ${index}`);
    return found;
  };
  return { dataSource, getRows, answer };
}

type GetRowsMock = ReturnType<typeof createSource>["getRows"];

/** Reads the signal from the second argument of one call of `getRows`. */
function readSignal(getRows: GetRowsMock, index: number): AbortSignal {
  const call: ReadonlyArray<unknown> = getRows.mock.calls[index] ?? [];
  const context = call[1];
  let signal: unknown = null;
  if (typeof context === "object" && context !== null && "signal" in context) {
    signal = context.signal;
  }
  expect(signal).toBeInstanceOf(AbortSignal);
  if (!(signal instanceof AbortSignal)) {
    throw new Error(`request ${index} got no signal`);
  }
  return signal;
}

function renderTable(
  dataSource: DataSource<Item>,
  props: Partial<DataTableProps<Item>> = {},
) {
  const apiRef = createRef<DataTableApi<Item>>();
  const toElement = (source: DataSource<Item>) => (
    <DataTable<Item>
      label="Items"
      columns={COLUMNS}
      apiRef={apiRef}
      dataSource={source}
      pageSizeOptions={[10]}
      initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
      {...props}
    />
  );
  const { rerender, unmount } = render(toElement(dataSource));
  const getApi = () => {
    const api = apiRef.current;
    if (api == null) throw new Error("The table gave no api.");
    return api;
  };
  const replaceSource = (next: DataSource<Item>) => rerender(toElement(next));
  return { getApi, replaceSource, unmount };
}

describe("the second argument of getRows", () => {
  it("gives the first request a signal that is not aborted", () => {
    const { dataSource, getRows } = createSource();

    renderTable(dataSource);

    expect(getRows).toHaveBeenCalledTimes(1);
    expect(readSignal(getRows, 0).aborted).toBe(false);
  });

  it("keeps the signal out of the params of the request", () => {
    const { dataSource, getRows } = createSource();

    renderTable(dataSource);

    expect(getRows).toHaveBeenCalledTimes(1);
    const params = getRows.mock.calls[0]?.[0];
    if (params == null) throw new Error("getRows got no params.");
    expect(Object.keys(params)).not.toContain("signal");
  });
});

describe("the signal of a running request", () => {
  it.each<{
    change: string;
    run: (api: DataTableApi<Item>) => void;
    params: object;
  }>([
    {
      change: "a new sort",
      run: (api) => api.sortColumn("name", "asc"),
      params: { sortModel: [{ field: "name", sort: "asc" }] },
    },
    {
      change: "a new page",
      run: (api) => api.setPage(1),
      params: { paginationModel: { page: 1, pageSize: 10 } },
    },
    {
      change: "fetchRows of the app for the same rows",
      run: (api) => void api.dataSource.fetchRows(),
      params: { start: 0, end: 9 },
    },
  ])("aborts when $change replaces the request", async ({ run, params }) => {
    const { dataSource, getRows } = createSource();
    const { getApi } = renderTable(dataSource);
    expect(getRows).toHaveBeenCalledTimes(1);

    await act(async () => run(getApi()));

    expect(getRows).toHaveBeenCalledTimes(2);
    expect(getRows.mock.calls[1]?.[0]).toMatchObject(params);
    expect(readSignal(getRows, 0).aborted).toBe(true);
    expect(readSignal(getRows, 1).aborted).toBe(false);
  });

  it("aborts when the table gets another dataSource", async () => {
    const first = createSource();
    const second = createSource();
    const { replaceSource } = renderTable(first.dataSource);
    expect(first.getRows).toHaveBeenCalledTimes(1);

    await act(async () => replaceSource(second.dataSource));

    expect(second.getRows).toHaveBeenCalledTimes(1);
    expect(readSignal(first.getRows, 0).aborted).toBe(true);
  });

  it("does not abort when a second range of lazy loading starts", async () => {
    const { dataSource, getRows } = createSource();
    const { getApi } = renderTable(dataSource, { lazyLoading: true });
    expect(getRows).toHaveBeenCalledTimes(1);

    await act(async () => {
      void getApi().dataSource.fetchRows(undefined, { start: 100, end: 199 });
    });

    expect(getRows).toHaveBeenCalledTimes(2);
    expect(getRows.mock.calls[1]?.[0]).toMatchObject({ start: 100, end: 199 });
    expect(readSignal(getRows, 0).aborted).toBe(false);
  });

  it("does not abort when the table leaves the page", () => {
    const { dataSource, getRows } = createSource();
    const { unmount } = renderTable(dataSource);
    expect(getRows).toHaveBeenCalledTimes(1);

    unmount();

    expect(readSignal(getRows, 0).aborted).toBe(false);
  });

  it("does not abort when the rows of a second group are asked for", async () => {
    const { dataSource, getRows, answer } = createSource();
    const tree: DataSource<Item> = {
      ...dataSource,
      getGroupKey: (row) => row.name,
      getChildrenCount: () => 1,
    };
    const { getApi } = renderTable(tree, { treeData: true });
    await act(async () => {
      answer(0).resolve({
        rows: [
          { id: 1, name: "Ann" },
          { id: 2, name: "Eve" },
        ],
        rowCount: 2,
      });
    });
    await act(async () => getApi().setRowChildrenExpansion(1, true));
    expect(getRows).toHaveBeenCalledTimes(2);
    expect(getRows.mock.calls[1]?.[0].groupKeys).toEqual(["Ann"]);

    await act(async () => getApi().setRowChildrenExpansion(2, true));

    expect(getRows).toHaveBeenCalledTimes(3);
    expect(getRows.mock.calls[2]?.[0].groupKeys).toEqual(["Eve"]);
    expect(readSignal(getRows, 1).aborted).toBe(false);
    expect(readSignal(getRows, 2).aborted).toBe(false);
  });
});

describe("the signal of an answered request", () => {
  it("is not aborted by a later request, which has its own signal", async () => {
    const { dataSource, getRows, answer } = createSource();
    const { getApi } = renderTable(dataSource);
    await act(async () => {
      answer(0).resolve({
        rows: [{ id: 1, name: "First answer" }],
        rowCount: 1,
      });
    });
    expect(await screen.findByText("First answer")).toBeDefined();

    await act(async () => getApi().sortColumn("name", "asc"));

    expect(getRows).toHaveBeenCalledTimes(2);
    expect(readSignal(getRows, 0).aborted).toBe(false);
    expect(readSignal(getRows, 1)).not.toBe(readSignal(getRows, 0));
  });
});

describe("the signal in StrictMode", () => {
  it("is not aborted on the request that waits after the mount", async () => {
    const { dataSource, getRows, answer } = createSource();
    render(
      <StrictMode>
        <DataTable<Item>
          label="Items"
          columns={COLUMNS}
          dataSource={dataSource}
        />
      </StrictMode>,
    );
    expect(getRows).toHaveBeenCalled();
    // The last call is the one that the table waits for.
    const waiting = getRows.mock.calls.length - 1;

    expect(readSignal(getRows, waiting).aborted).toBe(false);
    await act(async () => {
      answer(waiting).resolve({
        rows: [{ id: 1, name: "Strict answer" }],
        rowCount: 1,
      });
    });

    expect(await screen.findByText("Strict answer")).toBeDefined();
  });
});

describe("a rejection of a request that a new sort replaced", () => {
  it("reports no error and shows the rows of the second answer", async () => {
    const { dataSource, getRows, answer } = createSource();
    const onDataSourceError = vi.fn();
    const { getApi } = renderTable(dataSource, { onDataSourceError });
    await act(async () => getApi().sortColumn("name", "asc"));
    expect(getRows).toHaveBeenCalledTimes(2);

    await act(async () => {
      answer(0).reject(new DOMException("Aborted", "AbortError"));
    });
    await act(async () => {
      answer(1).resolve({
        rows: [{ id: 2, name: "Second answer" }],
        rowCount: 1,
      });
    });

    expect(await screen.findByText("Second answer")).toBeDefined();
    expect(onDataSourceError).not.toHaveBeenCalled();
  });
});
