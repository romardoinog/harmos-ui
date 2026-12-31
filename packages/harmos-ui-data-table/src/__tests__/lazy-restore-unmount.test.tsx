import { createRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type FilterModel } from "../features/filtering/types";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
}

const ITEMS: ReadonlyArray<Item> = [{ id: 1, price: 5 }];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
];

const HELD_FILTER: FilterModel = { items: [] };

afterEach(cleanup);

describe("`restoreState` of a DataTable that unmounts before the code has loaded", () => {
  it("calls no callback of the app", async () => {
    const apiRef = createRef<DataTableApi<Item>>();
    const onFilterModelChange = vi.fn<(model: FilterModel) => void>();
    const onComputedColumnsChange = vi.fn();
    const { unmount } = render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        filterModel={HELD_FILTER}
        onFilterModelChange={onFilterModelChange}
        onComputedColumnsChange={onComputedColumnsChange}
      />,
    );
    const api = apiRef.current;
    expect(api).not.toBeNull();

    api?.restoreState({
      computedColumns: {
        model: [
          { field: "x", headerName: "X", formula: "=price*2", type: "number" },
        ],
      },
      filter: {
        filterModel: {
          items: [{ field: "price", operator: ">", value: 1 }],
        },
      },
    });
    unmount();
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onFilterModelChange).not.toHaveBeenCalled();
    expect(onComputedColumnsChange).not.toHaveBeenCalled();
  });
});
