import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";

type Item = { id: number; name: string };

const makeItems = (count: number): ReadonlyArray<Item> =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Item ${index + 1}`,
  }));

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
];

const OPTIONS = [10, 25, 50];

afterEach(cleanup);

describe("count-only footer for a single page", () => {
  it("shows only the row count with no Next button and no page-size field for 7 rows with options 10, 25 and 50", () => {
    render(
      <DataTable
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        pageSizeOptions={OPTIONS}
      />,
    );

    expect(screen.getByText(SHELL_LABELS.totalRows(7))).toBeDefined();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeNull();
    expect(
      screen.queryByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    ).toBeNull();
  });

  it("shows the full footer for 11 rows with options 10, 25 and 50", () => {
    render(
      <DataTable
        label="Items"
        rows={makeItems(11)}
        columns={COLUMNS}
        pageSizeOptions={OPTIONS}
      />,
    );

    expect(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeDefined();
    expect(
      screen.getByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    ).toBeDefined();
    expect(
      screen.getByText(
        SHELL_LABELS.displayedRows({
          from: 1,
          to: 11,
          count: 11,
          estimated: null,
        }),
      ),
    ).toBeDefined();
  });

  it("shows only the count for 0 rows when not loading", () => {
    render(
      <DataTable
        label="Items"
        rows={[]}
        columns={COLUMNS}
        pageSizeOptions={OPTIONS}
      />,
    );

    expect(screen.getByText(SHELL_LABELS.totalRows(0))).toBeDefined();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeNull();
    expect(
      screen.queryByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    ).toBeNull();
  });

  it("keeps the full footer for 0 rows while loading", () => {
    render(
      <DataTable
        label="Items"
        rows={[]}
        columns={COLUMNS}
        pageSizeOptions={OPTIONS}
        loading
      />,
    );

    expect(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeDefined();
    expect(
      screen.getByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    ).toBeDefined();
  });

  it("keeps the full footer for rowCount=-1 with paginationMode='server'", () => {
    render(
      <DataTable
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        paginationMode="server"
        rowCount={-1}
        pageSizeOptions={OPTIONS}
      />,
    );

    expect(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeDefined();
    expect(
      screen.getByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    ).toBeDefined();
  });

  it("keeps the full footer without the count for hideFooterRowCount with 7 rows", () => {
    render(
      <DataTable
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        pageSizeOptions={OPTIONS}
        hideFooterRowCount
      />,
    );

    expect(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeDefined();
    expect(
      screen.getByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    ).toBeDefined();
    expect(screen.queryByText(SHELL_LABELS.totalRows(7))).toBeNull();
  });

  it("ignores All (-1) when finding the smallest option and keeps the full footer if pageSize is smaller than every option", () => {
    const { rerender } = render(
      <DataTable
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        pageSizeOptions={[-1, 10]}
      />,
    );

    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeNull();

    rerender(
      <DataTable
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        pageSizeOptions={[10, 25]}
        paginationModel={{ page: 0, pageSize: 5 }}
        onPaginationModelChange={() => {}}
      />,
    );

    expect(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeDefined();
  });
});
