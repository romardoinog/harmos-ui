import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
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
  { id: 1, customer: "Ann", total: 100 },
  { id: 2, customer: "Ben", total: 200 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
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
      columns={COLUMNS}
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

describe("T5a card follow-ups", () => {
  it("gives the first filter field the single tab stop in cards with headerFilters and no rows", () => {
    renderOrders({
      layout: "cards",
      headerFilters: true,
      rows: [],
    });

    const stops = [
      ...screen
        .getByRole("grid", { name: "Orders" })
        .querySelectorAll('[tabindex="0"]'),
    ];
    expect(stops).toHaveLength(1);
    expect(
      stops[0]
        ?.closest("[data-header-filter]")
        ?.getAttribute("data-header-filter"),
    ).toBe("customer");
  });

  it("uses menuitemcheckbox for column choices under multipleColumnsSortingMode='always' and menuitemradio without it", async () => {
    const multi = renderOrders({
      layout: "cards",
      showToolbar: true,
      multipleColumnsSortingMode: "always",
    });

    await multi.user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );
    expect(
      await screen.findByRole("menuitemcheckbox", { name: "Customer" }),
    ).toBeDefined();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Total" }),
    ).toBeDefined();

    cleanup();

    const single = renderOrders({
      layout: "cards",
      showToolbar: true,
    });

    await single.user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );
    expect(
      await screen.findByRole("menuitemradio", { name: "Customer" }),
    ).toBeDefined();
    expect(screen.getByRole("menuitemradio", { name: "Total" })).toBeDefined();
  });

  it("shows Sort and More actions in listView toolbar at 320 px and Density at 700 px", () => {
    renderOrders({
      showToolbar: true,
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{row.customer}</span>,
      },
    });

    setViewportWidth(320);
    const narrowToolbar = screen.getByRole("toolbar");
    expect(
      within(narrowToolbar).getByRole("button", {
        name: HEADER_LABELS.sortRows,
      }),
    ).toBeDefined();
    expect(
      within(narrowToolbar).getByRole("button", {
        name: ROWS_LABELS.moreActions,
      }),
    ).toBeDefined();
    expect(
      within(narrowToolbar).queryByRole("button", {
        name: PANELS_LABELS.density,
      }),
    ).toBeNull();

    setViewportWidth(700);
    const wideToolbar = screen.getByRole("toolbar");
    expect(
      within(wideToolbar).getByRole("button", { name: PANELS_LABELS.density }),
    ).toBeDefined();
    expect(
      within(wideToolbar).queryByRole("button", {
        name: ROWS_LABELS.moreActions,
      }),
    ).toBeNull();
  });

  it("names the column menu 'Total column menu' when opened via api.showColumnMenu('total') in cards", async () => {
    const { api } = renderOrders({ layout: "cards", showToolbar: true });

    act(() => api().showColumnMenu("total"));

    expect(
      await screen.findByRole("menu", { name: "Total column menu" }),
    ).toBeDefined();
  });

  it("moves focus to Columns when the Filters button leaves the card strip on closing", async () => {
    const { api, user } = renderOrders({
      layout: "cards",
      showToolbar: false,
      initialState: {
        filter: {
          filterModel: {
            items: [
              { id: 1, field: "customer", operator: "contains", value: "Ann" },
            ],
          },
        },
      },
    });

    const columnsButton = screen.getByRole("button", {
      name: PANELS_LABELS.columns,
    });
    const filtersButton = screen.getByRole("button", {
      name: new RegExp(`^${PANELS_LABELS.filters}`),
    });

    await user.click(filtersButton);
    await screen.findByRole("dialog", { name: PANELS_LABELS.filters });

    act(() => api().setFilterModel({ items: [] }));
    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("button", {
        name: new RegExp(`^${PANELS_LABELS.filters}`),
      }),
    ).toBeNull();
    expect(document.activeElement).toBe(columnsButton);
  });
});
