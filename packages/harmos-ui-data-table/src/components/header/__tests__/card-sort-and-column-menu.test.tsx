import { createRef } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Order {
  id: number;
  customer: string;
  total: number;
  status: string;
}

const ORDERS: ReadonlyArray<Order> = [
  { id: 1, customer: "Ben", total: 80, status: "paid" },
  { id: 2, customer: "Ann", total: 120, status: "open" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
  { field: "status", headerName: "Status", sortable: false },
];

function renderOrders(props: Partial<DataTableProps<Order>> = {}) {
  const apiRef = createRef<DataTableApi<Order>>();
  render(
    <DataTable<Order>
      label="Orders"
      rows={ORDERS}
      columns={COLUMNS}
      layout="cards"
      showToolbar
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user: userEvent.setup() };
}

afterEach(cleanup);

describe("CardSortMenu", () => {
  it("lists only sortable columns (Customer and Total, not Status)", async () => {
    const { user } = renderOrders();

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );

    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Customer",
      "Total",
    ]);
    expect(screen.queryByRole("menuitemradio", { name: "Status" })).toBeNull();
  });

  it("replaces the sort in default mode when choosing total after customer", async () => {
    const { api, user } = renderOrders();

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Customer" }),
    );
    expect(api().getSortModel()).toEqual([{ field: "customer", sort: "asc" }]);

    await user.click(screen.getByRole("menuitemradio", { name: "Total" }));

    expect(api().getSortModel()).toEqual([{ field: "total", sort: "asc" }]);
  });

  it("adds to the sort model, marks both columns, and unsorts customer while keeping total under multipleColumnsSortingMode='always'", async () => {
    const { api, user } = renderOrders({
      multipleColumnsSortingMode: "always",
    });

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );
    const customerItem = await screen.findByRole("menuitemcheckbox", {
      name: "Customer",
    });
    await user.click(customerItem);
    const totalItem = screen.getByRole("menuitemcheckbox", { name: "Total" });
    await user.click(totalItem);

    expect(api().getSortModel()).toEqual([
      { field: "customer", sort: "asc" },
      { field: "total", sort: "asc" },
    ]);
    expect(customerItem.getAttribute("aria-checked")).toBe("true");
    expect(totalItem.getAttribute("aria-checked")).toBe("true");

    const customerGroup = screen.getByRole("group", { name: "Customer" });
    await user.click(
      within(customerGroup).getByRole("menuitem", {
        name: HEADER_LABELS.unsort,
      }),
    );

    expect(api().getSortModel()).toEqual([{ field: "total", sort: "asc" }]);
  });

  it("omits Unsort and sorts descending first when sortingOrder is ['desc', 'asc']", async () => {
    const { api, user } = renderOrders({
      sortingOrder: ["desc", "asc"],
    });

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Customer" }),
    );

    expect(api().getSortModel()).toEqual([{ field: "customer", sort: "desc" }]);
    expect(
      screen.queryByRole("menuitem", { name: HEADER_LABELS.unsort }),
    ).toBeNull();
  });

  it("replaces the sorted column and uses menuitemradio when disableMultipleColumnsSorting is set with multipleColumnsSortingMode='always'", async () => {
    const { api, user } = renderOrders({
      layout: "cards",
      showToolbar: true,
      multipleColumnsSortingMode: "always",
      disableMultipleColumnsSorting: true,
      columns: COLUMNS.slice(0, 2),
    });

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );

    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Customer",
      "Total",
    ]);
    expect(screen.queryAllByRole("menuitemcheckbox")).toEqual([]);

    await user.click(screen.getByRole("menuitemradio", { name: "Customer" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Total" }));

    expect(api().getSortModel()).toEqual([{ field: "total", sort: "asc" }]);
  });
});

describe("columns panel column menu button", () => {
  it("shows 'Customer column menu' in cards and opens its menu, but omits it in table layout", async () => {
    const { user } = renderOrders({ layout: "cards" });

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.columns }),
    );
    await screen.findByRole("dialog", { name: PANELS_LABELS.columns });

    const customerMenuButton = screen.getByRole("button", {
      name: "Customer column menu",
    });
    expect(customerMenuButton).toBeDefined();

    await user.click(customerMenuButton);
    expect(
      await screen.findByRole("menu", { name: "Customer column menu" }),
    ).toBeDefined();

    cleanup();

    const tableRender = renderOrders({ layout: "table" });
    await tableRender.user.click(
      screen.getByRole("button", { name: PANELS_LABELS.columns }),
    );
    const tableDialog = await screen.findByRole("dialog", {
      name: PANELS_LABELS.columns,
    });

    expect(
      within(tableDialog).queryByRole("button", {
        name: "Customer column menu",
      }),
    ).toBeNull();
  });
});
