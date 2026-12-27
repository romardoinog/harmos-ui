import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type FilterModel } from "../../filtering/types";
import { type SortModel } from "../../sorting/types";

const ROWS = Array.from({ length: 10 }, (_, index) => ({
  id: index + 1,
  name: `Row ${index + 1}`,
}));

const COLUMNS: DataTableProps["columns"] = [
  { field: "id", type: "number" },
  { field: "name" },
];

function setup(props: Partial<DataTableProps>) {
  const base: DataTableProps = {
    label: "Items",
    rows: ROWS,
    columns: COLUMNS,
    pageSizeOptions: [2, 10],
    initialState: { pagination: { paginationModel: { page: 1, pageSize: 2 } } },
    ...props,
  };
  const controller = createTable(base);
  controller.start();
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...base, ...next });
  return { api: controller.table.api, update };
}

describe("controlled filter and sort changes and page resets", () => {
  it("keeps page 1 when a controlled filter request is rejected and resets when applied", () => {
    const initialFilter: FilterModel = { items: [] };
    const onFilterModelChange = vi.fn();
    const { api, update } = setup({
      filterModel: initialFilter,
      onFilterModelChange,
    });
    expect(api.getPaginationModel().page).toBe(1);

    const requested: FilterModel = {
      items: [{ field: "id", operator: ">", value: 2 }],
    };
    api.setFilterModel(requested);

    expect(onFilterModelChange).toHaveBeenCalledWith(requested);
    expect(api.getPaginationModel().page).toBe(1);

    // Rerendering with the rejected filter model keeps page 1.
    update({ filterModel: { items: [] }, onFilterModelChange });
    expect(api.getPaginationModel().page).toBe(1);

    // Applying the new filter model resets page to 0.
    update({ filterModel: requested, onFilterModelChange });
    expect(api.getPaginationModel().page).toBe(0);
  });

  it("keeps page 1 when a controlled sort request is rejected and resets when applied", () => {
    const initialSort: SortModel = [];
    const onSortModelChange = vi.fn();
    const { api, update } = setup({
      sortModel: initialSort,
      onSortModelChange,
    });
    expect(api.getPaginationModel().page).toBe(1);

    const requested: SortModel = [{ field: "id", sort: "desc" }];
    api.setSortModel(requested);

    expect(onSortModelChange).toHaveBeenCalledWith(requested);
    expect(api.getPaginationModel().page).toBe(1);

    update({ sortModel: [], onSortModelChange });
    expect(api.getPaginationModel().page).toBe(1);

    update({ sortModel: requested, onSortModelChange });
    expect(api.getPaginationModel().page).toBe(0);
  });

  it("respects a page supplied by the parent alongside the new model", () => {
    const { api, update } = setup({
      filterModel: { items: [] },
      paginationModel: { page: 1, pageSize: 2 },
    });

    update({
      filterModel: { items: [{ field: "id", operator: ">", value: 0 }] },
      paginationModel: { page: 2, pageSize: 2 },
    });

    expect(api.getPaginationModel().page).toBe(2);
  });
});
