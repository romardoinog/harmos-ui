import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type PaginationMeta, type PaginationModel } from "../types";

function makeRows(count: number) {
  return Array.from({ length: count }, (_, index) => ({ id: index + 1 }));
}

function makeProps(props: Partial<DataTableProps> = {}): DataTableProps {
  return {
    label: "Items",
    rows: makeRows(5),
    columns: [{ field: "id", type: "number" }],
    ...props,
  };
}

function setup(props: Partial<DataTableProps> = {}) {
  return createTable(makeProps(props));
}

const TWO_PER_PAGE = {
  initialState: { pagination: { paginationModel: { pageSize: 2 } } },
};

describe("pagination", () => {
  it("shows the first 25 rows by default", () => {
    const { table } = setup({ rows: makeRows(101) });

    expect(table.api.getPaginationModel()).toEqual({ page: 0, pageSize: 25 });
    expect(table.selectors.pageRowIds()).toHaveLength(25);
  });

  it("shows every row without pagination", () => {
    const { table } = setup({ rows: makeRows(101), pagination: false });

    expect(table.selectors.pageRowIds()).toHaveLength(101);
  });

  it("takes the missing keys of the initial model from the defaults", () => {
    const { table } = setup({
      rows: makeRows(26),
      initialState: { pagination: { paginationModel: { page: 1 } } },
    });

    expect(table.api.getPaginationModel()).toEqual({ page: 1, pageSize: 25 });
    expect(table.selectors.pageRowIds()).toEqual([26]);
  });

  it("slices the rows by page and page size", () => {
    const { table } = setup(TWO_PER_PAGE);

    table.api.setPage(2);
    expect(table.selectors.pageRowIds()).toEqual([5]);

    table.api.setPaginationModel({ page: 1, pageSize: 3 });
    expect(table.selectors.pageRowIds()).toEqual([4, 5]);

    table.api.setPaginationModel({ page: 0, pageSize: 3 });
    table.api.setPageSize(4);
    expect(table.selectors.pageRowIds()).toEqual([1, 2, 3, 4]);
  });

  it("shows every row with a page size of -1", () => {
    const { table } = setup(TWO_PER_PAGE);

    table.api.setPageSize(-1);

    expect(table.selectors.pageRowIds()).toEqual([1, 2, 3, 4, 5]);
  });

  it("pages the rows after the filter and the sort", () => {
    const { table } = setup(TWO_PER_PAGE);

    table.api.setFilterModel({
      items: [{ field: "id", operator: ">", value: 1 }],
    });
    table.api.sortColumn("id", "desc");
    table.api.setPage(1);

    expect(table.selectors.pageRowIds()).toEqual([3, 2]);
    expect(table.api.getRowCount()).toBe(4);
  });

  it("reports a new model to the callback and to paginationModelChange", () => {
    const onPaginationModelChange = vi.fn();
    const { table } = setup({ onPaginationModelChange });
    const published: Array<PaginationModel> = [];
    table.events.subscribe("paginationModelChange", (model) => {
      published.push(model);
    });

    table.api.setPageSize(10);

    const expected = { page: 0, pageSize: 10 };
    expect(onPaginationModelChange).toHaveBeenCalledTimes(1);
    expect(onPaginationModelChange).toHaveBeenCalledWith(expected);
    expect(published).toEqual([expected]);
  });

  it("changes a controlled page only through the paginationModel prop", () => {
    const onPaginationModelChange = vi.fn();
    const props = makeProps({
      paginationModel: { page: 0, pageSize: 2 },
      onPaginationModelChange,
    });
    const { table, updateProps } = createTable(props);

    table.api.setPage(1);
    expect(onPaginationModelChange).toHaveBeenCalledWith({
      page: 1,
      pageSize: 2,
    });
    expect(table.selectors.pageRowIds()).toEqual([1, 2]);

    updateProps({ ...props, paginationModel: { page: 1, pageSize: 2 } });
    expect(table.selectors.pageRowIds()).toEqual([3, 4]);
  });

  it("ignores rowCount with client pagination", () => {
    const { table } = setup({ rowCount: 999 });

    expect(table.api.getRowCount()).toBe(5);
  });

  it.each([50, -1])(
    "shows the given rows as they are with server pagination and rowCount %i",
    (rowCount) => {
      const { table } = setup({
        rows: makeRows(2),
        paginationMode: "server",
        paginationModel: { page: 3, pageSize: 2 },
        rowCount,
      });

      expect(table.selectors.pageRowIds()).toEqual([1, 2]);
      expect(table.api.getRowCount()).toBe(rowCount);
    },
  );

  it("takes a row count from setRowCount and reports it", () => {
    const onRowCountChange = vi.fn();
    const { table } = setup({
      paginationMode: "server",
      initialState: { pagination: { rowCount: 30 } },
      onRowCountChange,
    });
    const published: Array<number> = [];
    table.events.subscribe("rowCountChange", (count) => {
      published.push(count);
    });
    expect(table.api.getRowCount()).toBe(30);

    table.api.setRowCount(40);

    expect(table.api.getRowCount()).toBe(40);
    expect(onRowCountChange).toHaveBeenCalledWith(40);
    expect(published).toEqual([40]);
  });

  it("lets the rowCount prop win over setRowCount", () => {
    const { table } = setup({ paginationMode: "server", rowCount: 12 });

    table.api.setRowCount(40);

    expect(table.api.getRowCount()).toBe(12);
  });

  it("reports new pagination meta", () => {
    const onPaginationMetaChange = vi.fn();
    const { table } = setup({
      paginationMode: "server",
      rowCount: -1,
      onPaginationMetaChange,
    });
    const published: Array<PaginationMeta> = [];
    table.events.subscribe("paginationMetaChange", (meta) => {
      published.push(meta);
    });

    table.api.setPaginationMeta({ hasNextPage: true });

    expect(onPaginationMetaChange).toHaveBeenCalledWith({ hasNextPage: true });
    expect(published).toEqual([{ hasNextPage: true }]);
  });

  it("knows the row count on the last page of an unknown count", () => {
    const { table } = setup({
      rows: makeRows(1),
      paginationMode: "server",
      paginationModel: { page: 1, pageSize: 2 },
      rowCount: -1,
      paginationMeta: { hasNextPage: false },
    });

    expect(table.api.getRowCount()).toBe(3);
  });

  it("goes back to the first page when rowCount becomes undefined", () => {
    const props = makeProps({
      paginationMode: "server",
      rowCount: 10,
      initialState: { pagination: { paginationModel: { pageSize: 2 } } },
    });
    const { table, updateProps } = createTable(props);
    table.api.setPage(2);

    updateProps({ ...props, rowCount: undefined });

    expect(table.api.getPaginationModel()).toEqual({ page: 0, pageSize: 2 });
  });
});
