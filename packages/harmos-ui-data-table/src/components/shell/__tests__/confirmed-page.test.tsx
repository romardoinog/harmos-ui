import { createRef } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DataSource,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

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
