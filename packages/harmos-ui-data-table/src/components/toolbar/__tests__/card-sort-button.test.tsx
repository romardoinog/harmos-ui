import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableColumn } from "../../../types/column";

interface Order {
  id: number;
  customer: string;
  total: number;
}

const ORDERS: ReadonlyArray<Order> = [
  { id: 1, customer: "Ann", total: 120 },
  { id: 2, customer: "Ben", total: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
];

afterEach(cleanup);

describe("CardSortButton", () => {
  it("shows the Sort button with badge 1 for a sort on total and no Manage columns item in its menu", async () => {
    const user = userEvent.setup();
    render(
      <DataTable<Order>
        label="Orders"
        rows={ORDERS}
        columns={COLUMNS}
        layout="cards"
        showToolbar
        initialState={{
          sorting: { sortModel: [{ field: "total", sort: "asc" }] },
        }}
      />,
    );

    const sortButton = screen.getByRole("button", { name: "Sort" });
    expect(sortButton).toBeDefined();
    expect(sortButton.parentElement?.textContent).toContain("1");

    await user.click(sortButton);

    await screen.findByRole("menuitemradio", { name: "Total" });
    expect(
      screen.queryByRole("menuitem", { name: HEADER_LABELS.manageColumns }),
    ).toBeNull();
    expect(screen.queryByText("Manage columns")).toBeNull();
  });

  it("omits the Sort button when no visible column is sortable", () => {
    render(
      <DataTable<Order>
        label="Orders"
        rows={ORDERS}
        columns={COLUMNS.map((column) => ({ ...column, sortable: false }))}
        layout="cards"
        showToolbar
      />,
    );

    expect(screen.queryByRole("button", { name: "Sort" })).toBeNull();
  });
});
