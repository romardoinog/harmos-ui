import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { CHECK_FIELD, DETAIL_FIELD } from "../../../core/fields";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; team: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", team: "red", age: 10 },
  { id: 2, name: "apple", team: "red", age: 40 },
  { id: 3, name: "banana", team: "blue", age: 2 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", width: 100 },
  { field: "age", headerName: "Age", type: "number", width: 100 },
  { field: "team", headerName: "Team", width: 100 },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  const build = (next: Partial<DataTableProps<Person>>) => (
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      {...next}
    />
  );
  const view = render(build(props));
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  const update = (next: Partial<DataTableProps<Person>>) =>
    view.rerender(build({ ...props, ...next }));
  return { api, user, update };
}

/** The parts of the grid that the Tab key reaches. */
const tabStops = () => [
  ...screen
    .getByRole("grid", { name: "People" })
    .querySelectorAll('[tabindex="0"]'),
];

const header = (name: string) =>
  screen.getByRole("columnheader", { name: new RegExp(`^${name}\\b`) });

const panelContent = () => <p>Details</p>;

const LIST: Partial<DataTableProps<Person>> = {
  listView: true,
  listViewColumn: {
    field: "summary",
    renderCell: ({ row }) => <span>{row.name}</span>,
  },
};

describe("grid-1: the grid keeps one tab stop", () => {
  it("after ArrowUp on the detail button of the first card", async () => {
    const { api, user } = renderTable({
      layout: "cards",
      getDetailPanelContent: panelContent,
    });
    act(() => api().setCellFocus(1, DETAIL_FIELD));

    await user.keyboard("{ArrowUp}");

    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]).toBe(document.activeElement);
  });

  it.each(["ArrowLeft", "Home"])(
    "on a drawn title after %s on the first title above cards",
    async (key) => {
      const { api, user } = renderTable({
        layout: "cards",
        getDetailPanelContent: panelContent,
      });
      act(() => api().setColumnHeaderFocus("name"));

      await user.keyboard(`{${key}}`);

      expect(api().getState().focused).toEqual({
        kind: "header",
        field: "name",
      });
      expect(tabStops()).toHaveLength(1);
    },
  );

  it("on the title after ArrowUp on a checkbox without a filter cell", async () => {
    const { api, user } = renderTable({
      layout: "cards",
      headerFilters: true,
      checkboxSelection: true,
    });
    act(() => api().setCellFocus(1, CHECK_FIELD));

    await user.keyboard("{ArrowUp}");

    expect(api().getState().focused).toEqual({
      kind: "header",
      field: CHECK_FIELD,
    });
    expect(tabStops()).toHaveLength(1);

    await user.keyboard("{ArrowDown}");

    expect(api().getState().focused).toEqual({
      kind: "cell",
      id: 1,
      field: CHECK_FIELD,
    });
  });

  it("after ArrowLeft on the first filter above cards", async () => {
    const { api, user } = renderTable({
      layout: "cards",
      headerFilters: true,
      checkboxSelection: true,
    });
    act(() => api().setColumnHeaderFocus("name"));

    await user.keyboard("{ArrowDown}{ArrowLeft}");

    expect(api().getState().focused).toEqual({
      kind: "headerFilter",
      field: "name",
    });
    expect(tabStops()).toHaveLength(1);
  });

  it("after ArrowUp in the first row of the list view", async () => {
    const { user } = renderTable(LIST);
    await user.click(screen.getByText("cherry"));

    await user.keyboard("{ArrowUp}");

    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]).toBe(document.activeElement);
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["a detail column", { getDetailPanelContent: panelContent }],
    ["a reorder column", { rowReordering: true }],
  ])("in a drawn title of cards without rows with %s", (_case, props) => {
    renderTable({ layout: "cards", rows: [], ...props });

    const stops = tabStops();

    expect(stops).toHaveLength(1);
    expect(header("Name").contains(stops[0] ?? null)).toBe(true);
  });

  it("on a group title whose first column changes", async () => {
    const { api, user } = renderTable({
      columnGroupingModel: [
        {
          groupId: "person",
          headerName: "Person",
          children: [{ field: "name" }, { field: "age" }],
        },
      ],
    });
    act(() => api().setColumnHeaderFocus("name"));
    await user.keyboard("{ArrowUp}");
    expect(header("Person").contains(tabStops()[0] ?? null)).toBe(true);

    act(() => api().setColumnIndex("age", 0));

    expect(api().getState().focused).toEqual({
      kind: "columnGroup",
      level: 0,
      field: "age",
    });
    expect(tabStops()).toHaveLength(1);
    expect(header("Person").contains(tabStops()[0] ?? null)).toBe(true);
  });
});

const FIRST_OPEN: ReadonlySet<number> = new Set([1]);
const WITHOUT_THIRD = PEOPLE.filter(({ id }) => id !== 3);

describe("grid-4: a detail panel is no part of the grid for the focus", () => {
  it("keeps the focus in the panel when the focused row goes away", async () => {
    const { api, user, update } = renderTable({
      getDetailPanelContent: () => <input aria-label="Note" />,
      detailPanelExpandedRowIds: FIRST_OPEN,
    });
    await user.click(screen.getByText("banana"));
    const note = screen.getByRole("textbox", { name: "Note" });
    await user.type(note, "a");
    expect(api().getState().hasFocus).toBe(false);

    update({ rows: WITHOUT_THIRD });
    await user.keyboard("b");

    expect(document.activeElement).toBe(note);
    expect(note).toHaveProperty("value", "ab");
  });

  it("keeps the focus in a table inside of the panel", async () => {
    const inner = createRef<DataTableApi>();
    const { api, user, update } = renderTable({
      getDetailPanelContent: () => (
        <DataTable
          label="Orders"
          apiRef={inner}
          rows={[{ id: 1, item: "tea" }]}
          columns={[{ field: "item" }]}
        />
      ),
      detailPanelExpandedRowIds: FIRST_OPEN,
    });
    await user.click(screen.getByText("banana"));
    const orders = screen.getByRole("grid", { name: "Orders" });
    await user.click(within(orders).getByText("tea"));
    const item = document.activeElement;
    // The inner table has the focus, although it stands in a panel of the outer one.
    expect(inner.current?.getState().hasFocus).toBe(true);
    expect(api().getState().hasFocus).toBe(false);

    update({ rows: WITHOUT_THIRD });

    expect(document.activeElement).toBe(item);
  });
});

/** The width that the cells and the spaces of a row take, in pixels. */
function reservedWidth(row: Element | null) {
  let width = 0;
  for (const part of row?.children ?? []) {
    if (part instanceof HTMLElement) {
      width += Number.parseFloat(part.style.width || "0");
    }
  }
  return width;
}

describe("grid-3: a row under a cell that spans rows in the last column", () => {
  it("keeps the space of the covered cell, so its filler starts after it", () => {
    const { api } = renderTable({
      rowSpanning: true,
      columns: [
        { field: "name", headerName: "Name", width: 100 },
        { field: "team", headerName: "Team", width: 100 },
      ],
    });
    const second = api().getRowElement(2);
    // The team cell of row 1 covers the one of row 2.
    expect(api().getCellElement(2, "team")).toBeNull();
    expect(reservedWidth(api().getRowElement(1))).toBe(200);

    expect(reservedWidth(second)).toBe(200);
  });
});
