import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type RowSelectionModel } from "../types";

const ROWS = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
  { id: 3, name: "Cid" },
];

const COLUMNS = [{ field: "name" }];

function setup(props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...props,
  });
  controller.start();
  return controller.table.api;
}

const include = (...ids: ReadonlyArray<RowId>): RowSelectionModel => ({
  type: "include",
  ids: new Set(ids),
});

describe("row selection guards on every entry point", () => {
  it("turns an exclude model into an empty include model under disableMultipleRowSelection", () => {
    const api = setup({ disableMultipleRowSelection: true });

    api.setRowSelectionModel({ type: "exclude", ids: new Set() });

    expect(api.getRowSelectionModel()).toEqual(include());
  });

  it("drops a row that isRowSelectable rejects from setRowSelectionModel", () => {
    const api = setup({ isRowSelectable: ({ id }) => id !== 2 });

    api.setRowSelectionModel(include(1, 2));

    expect(api.getRowSelectionModel()).toEqual(include(1));
  });

  it("shows only the first id from a controlled prop under the single limit without calling onRowSelectionModelChange", () => {
    const onRowSelectionModelChange = vi.fn();
    const api = setup({
      disableMultipleRowSelection: true,
      rowSelectionModel: include(1, 3),
      onRowSelectionModelChange,
    });

    expect(api.getRowSelectionModel()).toEqual(include(1));
    expect(api.isRowSelected(1)).toBe(true);
    expect(api.isRowSelected(3)).toBe(false);
    expect(onRowSelectionModelChange).not.toHaveBeenCalled();
  });

  it("guards initialState and restoreState against rejected rows and the single limit", () => {
    const onRowSelectionModelChange = vi.fn();
    const api = setup({
      disableMultipleRowSelection: true,
      isRowSelectable: ({ id }) => id !== 1,
      initialState: {
        rowSelection: { model: { type: "include", ids: [1, 2, 3] } },
      },
      onRowSelectionModelChange,
    });

    expect(api.getRowSelectionModel()).toEqual(include(2));
    expect(onRowSelectionModelChange).not.toHaveBeenCalled();

    api.restoreState({
      rowSelection: { model: { type: "exclude", ids: [] } },
    });
    expect(api.getRowSelectionModel()).toEqual(include());

    api.restoreState({
      rowSelection: { model: { type: "include", ids: [1, 3] } },
    });
    expect(api.getRowSelectionModel()).toEqual(include(3));
  });

  it("keeps an unloaded row id when guarding a model", () => {
    const api = setup({
      keepNonExistentRowsSelected: true,
      isRowSelectable: ({ id }) => id !== 2,
    });

    api.setRowSelectionModel(include(2, 99));

    expect(api.getRowSelectionModel()).toEqual(include(99));
  });
});
