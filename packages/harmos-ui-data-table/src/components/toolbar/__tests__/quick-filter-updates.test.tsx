import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";

interface Item {
  id: number;
  label: string;
}

const ITEMS: ReadonlyArray<Item> = Array.from({ length: 10 }, (_, index) => ({
  id: index + 1,
  label: `alpha beta gamma item-${index + 1}`,
}));

afterEach(cleanup);

describe("skipping equivalent toolbar quick filter updates", () => {
  it("emits no filter change, keeps page 2, and runs no extra formatter pass on trailing space edits", async () => {
    const valueFormatter = vi.fn((value: unknown) => String(value ?? ""));
    const onFilterModelChange = vi.fn();
    const apiRef = createRef<DataTableApi<Item>>();
    const columns: ReadonlyArray<DataTableColumn<Item>> = [
      { field: "label", headerName: "Label", valueFormatter },
    ];

    render(
      <DataTable<Item>
        label="Items"
        rows={ITEMS}
        columns={columns}
        showToolbar
        filterDebounceMs={30}
        pageSizeOptions={[2, 10]}
        initialState={{ pagination: { paginationModel: { pageSize: 2 } } }}
        onFilterModelChange={onFilterModelChange}
        apiRef={apiRef}
      />,
    );
    const user = userEvent.setup();
    const api = () => {
      if (apiRef.current == null) throw new Error("no api");
      return apiRef.current;
    };

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );
    const input = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });

    await user.type(input, "alpha beta gamma");
    await waitFor(() =>
      expect(api().getFilterModel().quickFilterValues).toEqual([
        "alpha",
        "beta",
        "gamma",
      ]),
    );

    act(() => api().setPage(2));
    expect(api().getPaginationModel().page).toBe(2);

    onFilterModelChange.mockClear();
    valueFormatter.mockClear();

    // Appending a space leaves the words unchanged.
    await user.type(input, " ");
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)));

    expect(input.value).toBe("alpha beta gamma ");
    expect(onFilterModelChange).toHaveBeenCalledTimes(0);
    expect(valueFormatter).toHaveBeenCalledTimes(0);
    expect(api().getPaginationModel().page).toBe(2);

    // Removing the trailing space also leaves the words unchanged.
    await user.keyboard("{Backspace}");
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)));

    expect(input.value).toBe("alpha beta gamma");
    expect(onFilterModelChange).toHaveBeenCalledTimes(0);
    expect(valueFormatter).toHaveBeenCalledTimes(0);
    expect(api().getPaginationModel().page).toBe(2);

    // Adding a new word still updates the model.
    await user.type(input, " item-1");
    await waitFor(() =>
      expect(api().getFilterModel().quickFilterValues).toEqual([
        "alpha",
        "beta",
        "gamma",
        "item-1",
      ]),
    );
    expect(onFilterModelChange).toHaveBeenCalledTimes(1);

    // Clearing the nonempty search still updates the model.
    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.clearSearch }),
    );
    await waitFor(() =>
      expect(api().getFilterModel().quickFilterValues ?? []).toEqual([]),
    );
    expect(onFilterModelChange).toHaveBeenCalledTimes(2);
  });
});
