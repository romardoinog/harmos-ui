import { createRef } from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Order {
  id: number;
  customer: string;
  total: number;
}

const ORDERS: ReadonlyArray<Order> = [
  { id: 1, customer: "Ben", total: 80 },
  { id: 2, customer: "Ann", total: 120 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
];

afterEach(cleanup);

function setViewportWidth(width: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("no viewport");
  Object.defineProperty(viewport, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function renderOrders(props: Partial<DataTableProps<Order>> = {}) {
  const apiRef = createRef<DataTableApi<Order>>();
  render(
    <DataTable<Order>
      label="Orders"
      rows={ORDERS}
      columns={COLUMNS}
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

const sortButton = () =>
  screen.getByRole("button", { name: HEADER_LABELS.sortRows });

function expectInDocumentOrder(elements: ReadonlyArray<HTMLElement>) {
  elements.slice(1).forEach((element, index) => {
    const previous = elements[index];
    if (previous == null) throw new Error("missing element");
    expect(
      previous.compareDocumentPosition(element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  });
}

describe("Sort in the toolbar of a table with columns", () => {
  it("puts Columns, Filters and Sort next to each other in this order", () => {
    renderOrders({ layout: "table" });

    const toolbar = within(screen.getByRole("toolbar"));
    const buttons = toolbar.getAllByRole("button");
    const columns = buttons.indexOf(
      toolbar.getByRole("button", { name: PANELS_LABELS.columns }),
    );
    const filters = buttons.indexOf(
      toolbar.getByRole("button", { name: PANELS_LABELS.filters }),
    );
    const sort = buttons.indexOf(
      toolbar.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );

    expect(filters).toBe(columns + 1);
    expect(sort).toBe(filters + 1);
  });

  it("shows Sort in the toolbar of a wide list view", () => {
    renderOrders({
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{row.customer}</span>,
      },
    });
    setViewportWidth(800);

    const toolbar = within(screen.getByRole("toolbar"));
    // The wide toolbar has no More actions button.
    expect(
      toolbar.queryByRole("button", { name: ROWS_LABELS.moreActions }),
    ).toBeNull();
    expect(
      toolbar.getByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeDefined();
  });

  it("sorts by Total ascending, then descending, then not at all from the Sort menu", async () => {
    const { api, user } = renderOrders({ layout: "table" });

    await user.click(sortButton());
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Total" }),
    );
    expect(api().getSortModel()).toEqual([{ field: "total", sort: "asc" }]);

    await user.click(
      screen.getByRole("menuitemradio", { name: HEADER_LABELS.sortDescending }),
    );
    expect(api().getSortModel()).toEqual([{ field: "total", sort: "desc" }]);
    await waitFor(() =>
      expect(screen.queryByRole("menuitemradio", { name: "Total" })).toBeNull(),
    );

    await user.click(sortButton());
    await user.click(
      await screen.findByRole("menuitem", { name: HEADER_LABELS.unsort }),
    );
    expect(api().getSortModel()).toEqual([]);
  });

  it("checks Total in the Sort menu and shows the badge 1 after a click on the title Total", async () => {
    const { user } = renderOrders({ layout: "table" });
    const header = screen.getByRole("columnheader", { name: /^Total\b/ });

    await user.click(within(header).getByText("Total"));

    const button = sortButton();
    const badge = button.parentElement;
    if (badge == null) throw new Error("no badge");
    expect(within(badge).getByText("1")).toBeDefined();

    await user.click(button);
    const totalItem = await screen.findByRole("menuitemradio", {
      name: "Total",
    });
    expect(totalItem.getAttribute("aria-checked")).toBe("true");
  });

  it.each<{ cause: string; props: Partial<DataTableProps<Order>> }>([
    {
      cause: "disableColumnSorting is set",
      props: { disableColumnSorting: true },
    },
    {
      cause: "each column has sortable: false",
      props: {
        columns: COLUMNS.map((column) => ({ ...column, sortable: false })),
      },
    },
  ])("shows no Sort button if $cause", ({ props }) => {
    renderOrders({ layout: "table", ...props });

    const toolbar = within(screen.getByRole("toolbar"));
    expect(
      toolbar.getByRole("button", { name: PANELS_LABELS.filters }),
    ).toBeDefined();
    expect(
      toolbar.queryByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeNull();
  });
});

describe("order of the one-row toolbar with actions of the app", () => {
  it("puts Sort, the action, Search and More actions in this order at 500 px", () => {
    renderOrders({
      layout: "cards",
      toolbarActions: <button type="button">Add order</button>,
    });
    setViewportWidth(500);

    const toolbar = within(screen.getByRole("toolbar"));
    expectInDocumentOrder([
      toolbar.getByRole("button", { name: HEADER_LABELS.sortRows }),
      toolbar.getByRole("button", { name: "Add order" }),
      toolbar.getByRole("button", { name: PANELS_LABELS.search }),
      toolbar.getByRole("button", { name: ROWS_LABELS.moreActions }),
    ]);
  });
});
