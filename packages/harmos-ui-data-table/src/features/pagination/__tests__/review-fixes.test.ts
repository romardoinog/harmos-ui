import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";

function makeRows(count: number) {
  return Array.from({ length: count }, (_, index) => ({ id: index + 1 }));
}

function setup(props: Partial<DataTableProps> = {}) {
  const full: DataTableProps = {
    label: "Items",
    rows: makeRows(10),
    columns: [{ field: "id", type: "number" }],
    ...props,
  };
  const controller = createTable(full);
  controller.start();
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...full, ...next });
  return { table: controller.table, update };
}

describe("a page of a table whose rows still load", () => {
  const THIRD_PAGE = { page: 2, pageSize: 2 };

  it.each<{ name: string; props: Partial<DataTableProps> }>([
    {
      name: "the initial page with empty rows",
      props: {
        rows: [],
        initialState: { pagination: { paginationModel: THIRD_PAGE } },
      },
    },
    {
      name: "the initial page without rows",
      props: {
        rows: undefined,
        initialState: { pagination: { paginationModel: THIRD_PAGE } },
      },
    },
    {
      name: "a controlled page",
      props: { rows: [], paginationModel: THIRD_PAGE },
    },
  ])("keeps $name", ({ props }) => {
    const onPaginationModelChange = vi.fn();
    const { table, update } = setup({ ...props, onPaginationModelChange });

    // Any change of the state after the mount, as the measurement of the viewport is one.
    table.api.setDensity("compact");
    update({ ...props, onPaginationModelChange, rows: makeRows(10) });

    expect(onPaginationModelChange).not.toHaveBeenCalled();
    expect(table.api.getPaginationModel()).toEqual(THIRD_PAGE);
    expect(table.selectors.pageRowIds()).toEqual([5, 6]);
  });
});

describe("a sort or a filter that comes through a prop", () => {
  const sortModel = () => [{ field: "id", sort: "desc" as const }];
  const filterModel = () => ({
    items: [{ field: "id", operator: ">", value: 0 }],
  });

  it.each<{
    name: string;
    mode: Partial<DataTableProps>;
    change: () => Partial<DataTableProps>;
  }>([
    {
      name: "sortModel in the client mode",
      mode: {},
      change: () => ({ sortModel: sortModel() }),
    },
    {
      name: "filterModel in the client mode",
      mode: {},
      change: () => ({ filterModel: filterModel() }),
    },
    {
      name: "sortModel in the server mode",
      mode: { paginationMode: "server", rowCount: 100 },
      change: () => ({ sortModel: sortModel() }),
    },
    {
      name: "filterModel in the server mode",
      mode: { paginationMode: "server", rowCount: 100 },
      change: () => ({ filterModel: filterModel() }),
    },
  ])("opens the first page for a new $name", ({ mode, change }) => {
    const { table, update } = setup({
      ...mode,
      initialState: { pagination: { paginationModel: { pageSize: 2 } } },
    });
    table.api.setPage(3);
    const next = {
      ...mode,
      initialState: table.store.getProps().initialState,
    };

    update({ ...next, ...change() });

    expect(table.api.getPaginationModel().page).toBe(0);

    // An app that writes the model in its JSX passes a new object on every render.
    table.api.setPage(3);
    update({ ...next, ...change() });

    expect(table.api.getPaginationModel().page).toBe(3);
  });
});

describe("server pagination upper page bound", () => {
  it("clamps setPage to the last page when the server row count is known", () => {
    const { table } = setup({
      rows: [{ id: 1 }],
      paginationMode: "server",
      rowCount: 2,
      pageSizeOptions: [1, 10],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 1 } },
      },
    });

    table.api.setPage(99);

    expect(table.api.getPaginationModel().page).toBe(1);
  });

  it("keeps a valid next-page request when the server row count is unknown", () => {
    const { table } = setup({
      rows: [{ id: 1 }],
      paginationMode: "server",
      rowCount: undefined,
      pageSizeOptions: [1, 10],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 1 } },
      },
    });

    table.api.setPage(1);

    expect(table.api.getPaginationModel().page).toBe(1);
  });
});
