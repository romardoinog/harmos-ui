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
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Order {
  id: number;
  customer: string;
  total: number;
  status: string;
  city: string;
  notes: string;
}

const ORDERS: ReadonlyArray<Order> = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  customer: `Order ${String(index + 1).padStart(2, "0")}`,
  total: (index + 1) * 10,
  status: "open",
  city: index % 2 === 0 ? "Manila" : "Cebu",
  notes: `Note ${index + 1}`,
}));

const FIVE_COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
  { field: "status", headerName: "Status" },
  { field: "city", headerName: "City" },
  { field: "notes", headerName: "Notes" },
];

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
      columns={FIVE_COLUMNS}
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

describe("card layout without column titles", () => {
  it("draws no columnheader, no Previous/Next columns buttons, and no Sort and columns button in cards", () => {
    renderOrders({ layout: "cards", showToolbar: true });

    expect(screen.queryAllByRole("columnheader")).toEqual([]);
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.previousColumns }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.nextColumns }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.sortAndColumns }),
    ).toBeNull();
  });

  it("still renders header filter fields when headerFilters is enabled in cards", () => {
    renderOrders({ layout: "cards", headerFilters: true });

    expect(document.querySelectorAll("[data-header-filter]")).toHaveLength(5);
    expect(
      screen.getByRole("textbox", {
        name: HEADER_LABELS.headerFilter("Customer"),
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("spinbutton", {
        name: HEADER_LABELS.headerFilter("Total"),
      }),
    ).toBeDefined();
  });

  it("opens a column menu from api.showColumnMenu('total') in cards", async () => {
    const { api } = renderOrders({ layout: "cards", showToolbar: true });

    act(() => api().showColumnMenu("total"));

    const menu = await screen.findByRole("menu");
    expect(menu).toBeDefined();
    expect(
      within(menu).getByRole("menuitem", {
        name: HEADER_LABELS.sortAscending,
      }),
    ).toBeDefined();
  });

  it("renders all five column titles in table layout", () => {
    renderOrders({ layout: "table" });

    const headers = screen.getAllByRole("columnheader");
    expect(headers).toHaveLength(5);
    for (const title of ["Customer", "Total", "Status", "City", "Notes"]) {
      expect(
        screen.getByRole("columnheader", { name: new RegExp(`^${title}\\b`) }),
      ).toBeDefined();
    }
  });
});

describe("responsive layout switching by viewportWidth", () => {
  it("switches between cards at 671 px and table titles at 672 px without layout prop", () => {
    renderOrders();

    setViewportWidth(671);
    expect(screen.queryAllByRole("columnheader")).toEqual([]);

    setViewportWidth(672);
    expect(screen.getAllByRole("columnheader")).toHaveLength(5);
  });

  it("keeps titles in layout='table' at 320 px and omits titles in layout='cards' at 1000 px", () => {
    renderOrders({ layout: "table" });
    setViewportWidth(320);
    expect(screen.getAllByRole("columnheader")).toHaveLength(5);

    cleanup();

    renderOrders({ layout: "cards" });
    setViewportWidth(1000);
    expect(screen.queryAllByRole("columnheader")).toEqual([]);
  });

  it("draws no cards and no card strip for listView at 320 px", () => {
    renderOrders({
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{row.customer}</span>,
      },
    });
    setViewportWidth(320);

    expect(screen.queryAllByRole("columnheader")).toEqual([]);
    expect(document.querySelector("[data-toolbar-group]")).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeNull();
    // Each listView row renders one cell instead of card field cells.
    const firstRow = screen.getAllByRole("row")[0];
    if (firstRow == null) throw new Error("no row");
    expect(within(firstRow).getAllByRole("gridcell")).toHaveLength(1);
  });
});

describe("state preservation across page and viewport changes", () => {
  it("keeps selection, sort model, filter model, and search text after paging and viewportWidth 320 -> 800 -> 320", async () => {
    const { api, user } = renderOrders({
      showToolbar: true,
      checkboxSelection: true,
      pageSizeOptions: [5, 10],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 5 } },
      },
    });

    setViewportWidth(320);

    // Apply selection, sort, column filter, and search text.
    act(() => {
      api().selectRow(1, true);
      api().selectRow(2, true);
      api().setSortModel([{ field: "total", sort: "desc" }]);
      api().setFilterModel({
        items: [
          { id: 1, field: "status", operator: "contains", value: "open" },
        ],
      });
    });

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );
    const searchInput = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.type(searchInput, "Order");
    await waitFor(() =>
      expect(api().getFilterModel().quickFilterValues).toEqual(["Order"]),
    );

    const expectedSelection = api().getRowSelectionModel();
    const expectedSort = api().getSortModel();
    const expectedFilter = api().getFilterModel();

    expect(expectedSelection).toEqual({
      type: "include",
      ids: new Set([1, 2]),
    });
    expect(expectedSort).toEqual([{ field: "total", sort: "desc" }]);
    expect(expectedFilter.quickFilterValues).toEqual(["Order"]);
    expect(expectedFilter.items).toHaveLength(1);

    // Page change preserves all four.
    await user.click(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    );
    expect(api().getPaginationModel().page).toBe(1);
    expect(api().getRowSelectionModel()).toEqual(expectedSelection);
    expect(api().getSortModel()).toEqual(expectedSort);
    expect(api().getFilterModel()).toEqual(expectedFilter);
    expect(
      screen.getByRole<HTMLInputElement>("searchbox", {
        name: PANELS_LABELS.search,
      }).value,
    ).toBe("Order");

    // Viewport switch 320 -> 800 preserves all four.
    setViewportWidth(800);
    expect(api().getRowSelectionModel()).toEqual(expectedSelection);
    expect(api().getSortModel()).toEqual(expectedSort);
    expect(api().getFilterModel()).toEqual(expectedFilter);
    expect(
      screen.getByRole<HTMLInputElement>("searchbox", {
        name: PANELS_LABELS.search,
      }).value,
    ).toBe("Order");

    // Viewport switch 800 -> 320 preserves all four.
    setViewportWidth(320);
    expect(api().getRowSelectionModel()).toEqual(expectedSelection);
    expect(api().getSortModel()).toEqual(expectedSort);
    expect(api().getFilterModel()).toEqual(expectedFilter);
    expect(
      screen.getByRole<HTMLInputElement>("searchbox", {
        name: PANELS_LABELS.search,
      }).value,
    ).toBe("Order");
  });
});
