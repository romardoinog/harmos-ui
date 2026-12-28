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
import { SHELL_LABELS } from "../../../labels/shell";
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

  it("adds Customer and Total to the sort model and shows badge 2 when multipleColumnsSortingMode is always", async () => {
    const { api, user } = renderOrders({
      layout: "table",
      multipleColumnsSortingMode: "always",
    });

    const button = sortButton();
    await user.click(button);
    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "Customer" }),
    );
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Total" }));

    expect(api().getSortModel()).toEqual([
      { field: "customer", sort: "asc" },
      { field: "total", sort: "asc" },
    ]);
    const badge = button.parentElement;
    if (badge == null) throw new Error("no badge");
    expect(within(badge).getByText("2")).toBeDefined();
  });

  it("sorts descending first and omits Unsort when sortingOrder is ['desc', 'asc']", async () => {
    const { api, user } = renderOrders({
      layout: "table",
      sortingOrder: ["desc", "asc"],
    });

    await user.click(sortButton());
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Total" }),
    );

    expect(api().getSortModel()).toEqual([{ field: "total", sort: "desc" }]);
    expect(
      screen.getByRole("menuitemradio", { name: HEADER_LABELS.sortDescending }),
    ).toBeDefined();
    expect(
      screen.queryByRole("menuitem", { name: HEADER_LABELS.unsort }),
    ).toBeNull();
  });

  it("omits a column hidden by columnVisibilityModel from the Sort menu", async () => {
    const { user } = renderOrders({
      layout: "table",
      columns: [...COLUMNS, { field: "status", headerName: "Status" }],
      columnVisibilityModel: { status: false },
    });

    await user.click(sortButton());

    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Customer",
      "Total",
    ]);
    expect(screen.queryByRole("menuitemradio", { name: "Status" })).toBeNull();
  });

  it("shows no Sort button when showToolbar is false", () => {
    renderOrders({ layout: "table", showToolbar: false });

    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.sortRows }),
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

  it("shows no More actions button and leaves Search as the last button when More has no action", () => {
    renderOrders({
      layout: "cards",
      disableDensitySelector: true,
      disablePivoting: true,
      disableComputedColumns: true,
      columns: COLUMNS.map((column) => ({ ...column, disableExport: true })),
    });

    const toolbar = within(screen.getByRole("toolbar"));
    expect(
      toolbar.queryByRole("button", { name: ROWS_LABELS.moreActions }),
    ).toBeNull();
    const buttons = toolbar.getAllByRole("button");
    expect(buttons.at(-1)).toBe(
      toolbar.getByRole("button", { name: PANELS_LABELS.search }),
    );
  });
});

type Sale = {
  id: number;
  team: string;
  size: string;
  temperature: string;
  cups: number;
};

const SALES: ReadonlyArray<Sale> = [
  { id: 1, team: "red", size: "Small", temperature: "Hot", cups: 1 },
  { id: 2, team: "red", size: "Large", temperature: "Iced", cups: 2 },
];

const SALES_COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "team", headerName: "Team" },
  { field: "size", headerName: "Size" },
  { field: "temperature", headerName: "Temperature" },
  { field: "cups", headerName: "Cups", type: "number" },
];

function renderPivot() {
  render(
    <DataTable<Sale>
      label="Sales"
      rows={SALES}
      columns={SALES_COLUMNS}
      showToolbar
      layout="table"
      pivotActive
      pivotModel={{
        rows: [{ field: "team" }],
        columns: [{ field: "size" }],
        values: [{ field: "cups", aggFunc: "sum" }],
      }}
    />,
  );
  return { user: userEvent.setup() };
}

describe("Sort menu of a pivot in table layout", () => {
  it("lists Small · Cups and Large · Cups in the Sort menu", async () => {
    const { user } = renderPivot();

    await user.click(sortButton());

    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Team",
      "Large · Cups",
      "Small · Cups",
    ]);
  });

  it("names Small · Cups in the Sort button description after sorting by it from the menu", async () => {
    const { user } = renderPivot();

    const button = sortButton();
    await user.click(button);
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Small · Cups" }),
    );

    const descriptionId = button.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(descriptionId)?.textContent).toBe(
      SHELL_LABELS.sortedBy("Small · Cups", "asc"),
    );
  });

  it("keeps Cups without the groups in the title cells of the pivot columns", () => {
    renderPivot();

    const cupsHeaders = screen.getAllByRole("columnheader", { name: "Cups" });
    expect(cupsHeaders).toHaveLength(2);
    for (const header of cupsHeaders) {
      const titleId = header.getAttribute("aria-labelledby") ?? "";
      expect(document.getElementById(titleId)?.textContent).toBe("Cups");
    }
    expect(screen.queryByRole("columnheader", { name: /·/ })).toBeNull();
  });
});
