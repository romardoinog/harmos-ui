import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable, Toolbar, ToolbarButton } from "../../../index";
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
}

const FIVE_ORDERS: ReadonlyArray<Order> = [
  { id: 1, customer: "Ann", total: 10 },
  { id: 2, customer: "Ben", total: 20 },
  { id: 3, customer: "Cid", total: 30 },
  { id: 4, customer: "Dee", total: 40 },
  { id: 5, customer: "Eli", total: 50 },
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
  const view = render(
    <DataTable<Order>
      label="Orders"
      rows={FIVE_ORDERS}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
    />,
  );
  const rerenderOrders = (nextProps: Partial<DataTableProps<Order>> = {}) => {
    view.rerender(
      <DataTable<Order>
        label="Orders"
        rows={FIVE_ORDERS}
        columns={COLUMNS}
        apiRef={apiRef}
        {...nextProps}
      />,
    );
  };
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, rerenderOrders, user: userEvent.setup() };
}

function CustomToolbar() {
  return (
    <Toolbar>
      <ToolbarButton>Custom action</ToolbarButton>
    </Toolbar>
  );
}

afterEach(cleanup);

describe("CardToolbar", () => {
  it("renders one no-wrap row with checkbox, Columns, Filters, Sort, Search, More actions in order", () => {
    renderOrders({
      layout: "cards",
      showToolbar: true,
      checkboxSelection: true,
    });

    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.classList.contains("flex-nowrap")).toBe(true);

    const controls = [
      within(toolbar).getByRole("checkbox", {
        name: SHELL_LABELS.selectAllRows,
      }),
      within(toolbar).getByRole("button", { name: PANELS_LABELS.columns }),
      within(toolbar).getByRole("button", { name: PANELS_LABELS.filters }),
      within(toolbar).getByRole("button", { name: HEADER_LABELS.sortRows }),
      within(toolbar).getByRole("button", { name: PANELS_LABELS.search }),
      within(toolbar).getByRole("button", { name: ROWS_LABELS.moreActions }),
    ];

    for (let index = 0; index < controls.length - 1; index += 1) {
      const current = controls[index];
      const next = controls[index + 1];
      if (current == null || next == null) throw new Error("missing control");
      expect(
        current.compareDocumentPosition(next) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).not.toBe(0);
    }
  });

  it("marks select-all indeterminate with 2 of 5 selected and selects all 5 on click", async () => {
    const { api, user } = renderOrders({
      layout: "cards",
      showToolbar: true,
      checkboxSelection: true,
      initialState: {
        rowSelection: { model: { type: "include", ids: [1, 2] } },
      },
    });

    const selectAll = screen.getByRole("checkbox", {
      name: SHELL_LABELS.selectAllRows,
    });
    expect(selectAll.getAttribute("aria-checked")).toBe("mixed");

    await user.click(selectAll);

    expect(api().getSelectedRows().size).toBe(5);
  });

  it("publishes no headerClick and moves no focus into the grid when pressing select-all", async () => {
    const { api, user } = renderOrders({
      layout: "cards",
      showToolbar: true,
      checkboxSelection: true,
    });
    const onHeaderClick = vi.fn();
    api().subscribeEvent("headerClick", onHeaderClick);

    const selectAll = screen.getByRole("checkbox", {
      name: SHELL_LABELS.selectAllRows,
    });
    await user.click(selectAll);

    expect(onHeaderClick).not.toHaveBeenCalled();
    expect(screen.getByRole("grid").contains(document.activeElement)).toBe(
      false,
    );
  });

  it("moves toolbarActions into More at 320 px and keeps them in the row at 500 px", async () => {
    const { user } = renderOrders({
      layout: "cards",
      showToolbar: true,
      toolbarActions: <button type="button">Add order</button>,
    });

    setViewportWidth(320);
    const toolbar = screen.getByRole("toolbar");
    expect(
      within(toolbar).queryByRole("button", { name: "Add order" }),
    ).toBeNull();

    await user.click(
      within(toolbar).getByRole("button", { name: ROWS_LABELS.moreActions }),
    );
    expect(
      await screen.findByRole("button", { name: "Add order" }),
    ).toBeDefined();

    // Close the popover before resizing to 500 px.
    await user.keyboard("{Escape}");

    setViewportWidth(500);
    expect(
      within(toolbar).getByRole("button", { name: "Add order" }),
    ).toBeDefined();
  });

  it("hides the More button when export, density, pivot, computed columns, undo and toolbarActions are absent", () => {
    renderOrders({
      layout: "cards",
      showToolbar: true,
      disableDensitySelector: true,
      disablePivoting: true,
      disableComputedColumns: true,
      historyStackSize: 0,
      columns: COLUMNS.map((column) => ({ ...column, disableExport: true })),
    });

    expect(
      screen.queryByRole("button", { name: ROWS_LABELS.moreActions }),
    ).toBeNull();
  });

  it("returns focus to More actions when closing a Pivot panel opened from More", async () => {
    const { user } = renderOrders({
      layout: "cards",
      showToolbar: true,
    });

    const moreButton = screen.getByRole("button", {
      name: ROWS_LABELS.moreActions,
    });
    await user.click(moreButton);

    await user.click(
      await screen.findByRole("button", { name: PANELS_LABELS.pivot }),
    );
    await screen.findByRole("dialog", { name: PANELS_LABELS.pivot });

    await user.keyboard("{Escape}");

    expect(document.activeElement).toBe(moreButton);
  });

  it("keeps the standard toolbar in table layout", () => {
    renderOrders({ layout: "table", showToolbar: true });

    const toolbar = screen.getByRole("toolbar");
    expect(
      within(toolbar).getByRole("button", { name: PANELS_LABELS.density }),
    ).toBeDefined();
    expect(
      within(toolbar).getByRole("button", { name: PANELS_LABELS.export }),
    ).toBeDefined();
    expect(
      within(toolbar).queryByRole("button", {
        name: ROWS_LABELS.moreActions,
      }),
    ).toBeNull();
    expect(
      within(toolbar).getByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeDefined();
  });

  it("keeps the same focused search box with its value when layout changes from cards to table", async () => {
    const { rerenderOrders, user } = renderOrders({
      layout: "cards",
      showToolbar: true,
    });

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );
    const searchbox = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.type(searchbox, "an");

    rerenderOrders({ layout: "table", showToolbar: true });

    const after = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    expect(after).toBe(searchbox);
    expect(after.value).toBe("an");
    expect(document.activeElement).toBe(searchbox);
  });

  it("keeps the same focused search box with its value when layout changes from table to cards", async () => {
    const { rerenderOrders, user } = renderOrders({
      layout: "table",
      showToolbar: true,
    });

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );
    const searchbox = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.type(searchbox, "an");

    rerenderOrders({ layout: "cards", showToolbar: true });

    const after = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    expect(after).toBe(searchbox);
    expect(after.value).toBe("an");
    expect(document.activeElement).toBe(searchbox);
  });

  it("keeps the same focused search box with its value when viewportWidth changes from 320 to 800", async () => {
    const { user } = renderOrders({ showToolbar: true });

    setViewportWidth(320);
    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );
    const searchbox = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.type(searchbox, "an");

    setViewportWidth(800);

    const after = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    expect(after).toBe(searchbox);
    expect(after.value).toBe("an");
    expect(document.activeElement).toBe(searchbox);
  });

  it("keeps the same toolbarActions button in table layout when viewportWidth goes from 800 to 600 and back", () => {
    renderOrders({
      layout: "table",
      showToolbar: true,
      toolbarActions: <button type="button">Add</button>,
    });

    setViewportWidth(800);
    const addButton = screen.getByRole("button", { name: "Add" });
    const searchButton = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    });
    expect(
      addButton.compareDocumentPosition(searchButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);

    setViewportWidth(600);
    expect(screen.getByRole("button", { name: "Add" })).toBe(addButton);
    expect(
      searchButton.compareDocumentPosition(addButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);

    setViewportWidth(800);
    expect(screen.getByRole("button", { name: "Add" })).toBe(addButton);
    expect(
      addButton.compareDocumentPosition(searchButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  });
});

describe("CardStrip", () => {
  it("renders checkbox, Columns, and Sort when showToolbar is false in cards", () => {
    renderOrders({
      layout: "cards",
      showToolbar: false,
      checkboxSelection: true,
    });

    const strip = document.querySelector<HTMLElement>("[data-toolbar-group]");
    expect(strip).not.toBeNull();
    if (strip == null) return;

    expect(
      within(strip).getByRole("checkbox", { name: SHELL_LABELS.selectAllRows }),
    ).toBeDefined();
    expect(
      within(strip).getByRole("button", { name: PANELS_LABELS.columns }),
    ).toBeDefined();
    expect(
      within(strip).getByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeDefined();
    expect(
      within(strip).queryByRole("button", { name: PANELS_LABELS.filters }),
    ).toBeNull();
  });

  it("renders only checkbox and Sort in the strip when using a custom slots.toolbar", () => {
    renderOrders({
      layout: "cards",
      showToolbar: true,
      checkboxSelection: true,
      slots: { toolbar: CustomToolbar },
    });

    const strip = document.querySelector<HTMLElement>("[data-toolbar-group]");
    expect(strip).not.toBeNull();
    if (strip == null) return;

    expect(
      within(strip).getByRole("checkbox", { name: SHELL_LABELS.selectAllRows }),
    ).toBeDefined();
    expect(
      within(strip).getByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeDefined();
    expect(
      within(strip).queryByRole("button", { name: PANELS_LABELS.columns }),
    ).toBeNull();
  });

  it("renders no strip for listView", () => {
    renderOrders({
      layout: "cards",
      showToolbar: false,
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{row.customer}</span>,
      },
    });

    expect(document.querySelector("[data-toolbar-group]")).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeNull();
  });
});
