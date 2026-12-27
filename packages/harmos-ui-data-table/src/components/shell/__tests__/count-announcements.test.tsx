import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DataSource,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";

interface Item {
  id: number;
  name: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
];

const EIGHTEEN: ReadonlyArray<Item> = Array.from({ length: 18 }, (_, i) => ({
  id: i + 1,
  name: `Item ${String(i + 1).padStart(2, "0")}`,
}));

function liveRegion() {
  const region = document.querySelector('[aria-live="polite"]');
  if (region == null) throw new Error("no polite live region");
  return region;
}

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

afterEach(cleanup);

describe("live region announcements for selection and page range", () => {
  it("announces 1 row selected when one row is selected", async () => {
    const user = userEvent.setup();
    render(
      <DataTable<Item>
        label="Items"
        rows={EIGHTEEN}
        columns={COLUMNS}
        checkboxSelection
      />,
    );
    const [firstBox] = screen.getAllByRole("checkbox", {
      name: SHELL_LABELS.selectRow,
    });
    if (firstBox === undefined) throw new Error("no row checkbox");

    await user.click(firstBox);

    expect(liveRegion().textContent).toBe(SHELL_LABELS.selectedRows(1));
  });

  it("announces 6–10 of 18 when page index 1 is confirmed", async () => {
    const user = userEvent.setup();
    const { dataSource, getRows, answer } = createSource();
    render(
      <DataTable<Item>
        label="Items"
        columns={COLUMNS}
        dataSource={dataSource}
        pageSizeOptions={[5]}
        initialState={{
          pagination: { paginationModel: { page: 0, pageSize: 5 } },
        }}
      />,
    );
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () =>
      answer(0).resolve({ rows: EIGHTEEN.slice(0, 5), rowCount: 18 }),
    );
    expect(liveRegion().textContent).toBe("");

    await user.click(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    );
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));
    expect(liveRegion().textContent).toBe("");

    await act(async () =>
      answer(1).resolve({ rows: EIGHTEEN.slice(5, 10), rowCount: 18 }),
    );

    expect(liveRegion().textContent).toBe(
      SHELL_LABELS.displayedRows({
        from: 6,
        to: 10,
        count: 18,
        estimated: null,
      }),
    );
  });

  it("announces only the sort text when sorting on page index 1", async () => {
    const user = userEvent.setup();
    render(
      <DataTable<Item>
        label="Items"
        rows={EIGHTEEN}
        columns={COLUMNS}
        pageSizeOptions={[5]}
        initialState={{
          pagination: { paginationModel: { page: 1, pageSize: 5 } },
        }}
      />,
    );
    const header = within(
      screen.getByRole("grid", { name: "Items" }),
    ).getByRole("columnheader", { name: /^Name\b/ });

    await user.click(within(header).getByText("Name"));

    expect(liveRegion().textContent).toBe(SHELL_LABELS.sortedBy("Name", "asc"));
  });

  it("leaves the live region empty on mount with a preselected row on page index 1", () => {
    render(
      <DataTable<Item>
        label="Items"
        rows={EIGHTEEN}
        columns={COLUMNS}
        checkboxSelection
        pageSizeOptions={[5]}
        initialState={{
          pagination: { paginationModel: { page: 1, pageSize: 5 } },
          rowSelection: { model: { type: "include", ids: [6] } },
        }}
      />,
    );

    expect(
      screen.getAllByRole("checkbox", { name: SHELL_LABELS.unselectRow }),
    ).toHaveLength(1);
    expect(liveRegion().textContent).toBe("");
  });
});
