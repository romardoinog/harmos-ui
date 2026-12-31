import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";

function setup(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "Items",
    rows: [1, 2, 3, 4, 5].map((id) => ({ id })),
    columns: [{ field: "id", type: "number" }],
    ...props,
  }).table;
}

describe("setPage with a number that is no page", () => {
  it.each([
    { page: Number.NaN, opened: 0, name: "first", rowIds: [1, 2] },
    { page: Number.POSITIVE_INFINITY, opened: 2, name: "last", rowIds: [5] },
  ])("opens the $name page for $page", ({ page, opened, rowIds }) => {
    const { api, selectors } = setup({
      initialState: {
        pagination: { paginationModel: { page: 1, pageSize: 2 } },
      },
    });
    expect(selectors.pageRowIds()).toEqual([3, 4]);

    api.setPage(page);

    expect(api.getPaginationModel()).toEqual({ page: opened, pageSize: 2 });
    expect(selectors.pageRowIds()).toEqual(rowIds);
  });
});

describe("the first page size", () => {
  const CASES: ReadonlyArray<{
    pageSizeOptions: NonNullable<DataTableProps["pageSizeOptions"]>;
    pageSize: number;
  }> = [
    { pageSizeOptions: [5, 10], pageSize: 5 },
    { pageSizeOptions: [{ value: 7, label: "7" }, 50], pageSize: 7 },
    { pageSizeOptions: [10, 25], pageSize: 25 },
    { pageSizeOptions: [], pageSize: 25 },
  ];

  it.each(CASES)(
    "is $pageSize with the options $pageSizeOptions",
    ({ pageSizeOptions, pageSize }) => {
      const { api } = setup({ pageSizeOptions });

      expect(api.getPaginationModel().pageSize).toBe(pageSize);
    },
  );

  it("is the one of initialState if there is one", () => {
    const { api } = setup({
      pageSizeOptions: [5, 10],
      initialState: { pagination: { paginationModel: { pageSize: 10 } } },
    });

    expect(api.getPaginationModel().pageSize).toBe(10);
  });

  it.each(CASES)(
    "is no change in exportState with the options $pageSizeOptions",
    ({ pageSizeOptions }) => {
      const { api } = setup({ pageSizeOptions });

      expect(api.exportState({ onlyChanges: true })).toEqual({});
    },
  );
});
