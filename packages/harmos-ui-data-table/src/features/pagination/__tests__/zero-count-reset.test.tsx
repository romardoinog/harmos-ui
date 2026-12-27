import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import {
  type DataSource,
  type GetRowsParams,
  type GetRowsResponse,
} from "../../data-source/types";

interface Item {
  id: number;
  name: string;
}

const COLUMNS = [{ field: "name", headerName: "Name" }];

function makeItems(count: number): ReadonlyArray<Item> {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Item ${index + 1}`,
  }));
}

afterEach(cleanup);

describe("resetting the page when the known row count falls to zero", () => {
  // At 0 rows the footer switches to count-only with no page buttons.
  it("resets to page 0 and shows the count-only footer when 7 rows become empty", () => {
    const apiRef = createRef<DataTableApi<Item>>();
    const initial = {
      pagination: { paginationModel: { page: 1, pageSize: 5 } },
    };
    const { rerender } = render(
      <DataTable<Item>
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        apiRef={apiRef}
        pageSizeOptions={[5]}
        initialState={initial}
      />,
    );

    expect(apiRef.current?.getPaginationModel().page).toBe(1);

    rerender(
      <DataTable<Item>
        label="Items"
        rows={[]}
        columns={COLUMNS}
        apiRef={apiRef}
        pageSizeOptions={[5]}
        initialState={initial}
      />,
    );

    expect(apiRef.current?.getPaginationModel().page).toBe(0);
    expect(screen.getByText(SHELL_LABELS.totalRows(0))).toBeDefined();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.previousPage }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeNull();
  });

  it("keeps page 1 when rowCount falls from 7 to 0 while loading", () => {
    const props: DataTableProps = {
      label: "Items",
      rows: makeItems(2),
      columns: COLUMNS,
      paginationMode: "server",
      rowCount: 7,
      initialState: {
        pagination: { paginationModel: { page: 1, pageSize: 5 } },
      },
    };
    const controller = createTable(props);
    controller.start();
    const { api } = controller.table;

    expect(api.getPaginationModel().page).toBe(1);

    controller.updateProps({ ...props, rows: [], rowCount: 0, loading: true });

    expect(api.getPaginationModel().page).toBe(1);
  });

  it("keeps page 2 when the table starts with empty rows and no loading", () => {
    const controller = createTable({
      label: "Items",
      rows: [],
      columns: COLUMNS,
      initialState: {
        pagination: { paginationModel: { page: 2, pageSize: 5 } },
      },
    });
    controller.start();

    expect(controller.table.api.getPaginationModel().page).toBe(2);
  });

  it.each<{
    name: string;
    paging: Partial<DataTableProps>;
  }>([
    {
      name: "an uncontrolled page",
      paging: {
        initialState: {
          pagination: { paginationModel: { page: 1, pageSize: 5 } },
        },
      },
    },
    {
      name: "a controlled page",
      paging: {
        paginationModel: { page: 1, pageSize: 5 },
      },
    },
  ])(
    "keeps page 1 when server-paged rows from the app fall to 0 without loading for $name",
    ({ paging }) => {
      const onPaginationModelChange = vi.fn();
      const props: DataTableProps = {
        label: "Items",
        rows: makeItems(2),
        columns: COLUMNS,
        paginationMode: "server",
        rowCount: 7,
        pageSizeOptions: [5],
        onPaginationModelChange,
        ...paging,
      };
      const controller = createTable(props);
      const stop = controller.start();
      try {
        const { api } = controller.table;
        expect(api.getPaginationModel().page).toBe(1);

        controller.updateProps({ ...props, rows: [], rowCount: 0 });

        expect(api.getPaginationModel().page).toBe(1);
        expect(onPaginationModelChange).not.toHaveBeenCalled();
      } finally {
        stop();
      }
    },
  );

  it.each<{
    name: string;
    paginationMode?: "client" | "server";
  }>([
    { name: "default paginationMode" },
    { name: 'paginationMode="server"', paginationMode: "server" },
  ])(
    "resets to page 0 when a dataSource rowCount falls from 7 to 0 ($name)",
    async ({ paginationMode }) => {
      const getRows = vi
        .fn<(params: GetRowsParams) => Promise<GetRowsResponse>>()
        .mockResolvedValueOnce({ rows: makeItems(2), rowCount: 7 })
        .mockResolvedValue({ rows: [], rowCount: 0 });
      const dataSource: DataSource = { getRows };
      const controller = createTable({
        label: "Items",
        columns: COLUMNS,
        dataSource,
        paginationMode,
        pageSizeOptions: [5],
        initialState: {
          pagination: { paginationModel: { page: 1, pageSize: 5 } },
        },
      });
      const stop = controller.start();
      try {
        const { api } = controller.table;
        await vi.waitFor(() => {
          expect(api.getRowCount()).toBe(7);
        });
        expect(api.getPaginationModel().page).toBe(1);

        api.dataSource.clearCache();
        await api.dataSource.fetchRows();

        expect(api.getPaginationModel().page).toBe(0);
      } finally {
        stop();
      }
    },
  );
});
