import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type FilterOperator } from "../../../features/filtering/types";
import { DataTable, FILTER_OPERATORS } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Person {
  id: number;
  name: string;
  city: string;
  age: number;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", city: "Bern", age: 3 },
  { id: 2, name: "apple", city: "Rome", age: 5 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", flex: 1 },
  { field: "city", headerName: "City", width: 120 },
  { field: "age", headerName: "Age", type: "number", width: 120 },
];

const POINTER = {
  pointerId: 1,
  isPrimary: true,
  button: 0,
  pointerType: "mouse",
};

afterEach(() => {
  // Ends a drag that a failed test leaves open, so it does not reach the next test.
  fireEvent.keyDown(window, { key: "Escape" });
  cleanup();
  vi.restoreAllMocks();
});

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  const view = render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      filterDebounceMs={0}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  return { api, user, unmount: view.unmount };
}

const findNameFilter = () =>
  screen.findByRole<HTMLInputElement>("textbox", {
    name: HEADER_LABELS.headerFilter("Name"),
  });

describe("a header filter whose rule moved to another column", () => {
  it("adds a second rule at the next text", async () => {
    const { api, user } = renderTable({ headerFilters: true });
    await user.type(await findNameFilter(), "e");
    await waitFor(() => expect(api().getFilterModel().items).toHaveLength(1));
    act(() => api().showPanel("filters"));
    await user.click(
      await screen.findByRole("combobox", {
        name: PANELS_LABELS.filterColumnField,
      }),
    );
    await user.click(await screen.findByRole("option", { name: "City" }));
    await waitFor(() =>
      expect(api().getFilterModel().items).toEqual([
        expect.objectContaining({ field: "city", value: "e" }),
      ]),
    );
    act(() => api().hidePanel());

    await user.type(await findNameFilter(), "a");

    await waitFor(() => expect(api().getFilterModel().items).toHaveLength(2));
    expect(api().getFilterModel().items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "city",
          operator: "contains",
          value: "e",
        }),
        expect.objectContaining({
          field: "name",
          operator: "contains",
          value: "a",
        }),
      ]),
    );
  });
});

const BETWEEN: FilterOperator<Person> = {
  value: "between",
  label: "is between",
  getApplyFilterFn({ value }) {
    if (!Array.isArray(value)) return null;
    const [from, to] = value;
    return (cell) => Number(cell) >= from && Number(cell) <= to;
  },
  InputComponent: () => <span>From 4 to 6</span>,
};

describe("a header filter with an own operator", () => {
  it("drops the value of the own field when a person picks another operator", async () => {
    const { api, user } = renderTable({
      headerFilters: true,
      columns: [
        {
          field: "age",
          headerName: "Age",
          type: "number",
          filterOperators: [BETWEEN, ...FILTER_OPERATORS.number],
        },
      ],
      initialState: {
        filter: {
          filterModel: {
            items: [{ field: "age", operator: "between", value: [4, 6] }],
          },
        },
      },
    });
    expect(screen.getByText("From 4 to 6")).toBeDefined();

    await user.click(
      screen.getByRole("button", {
        name: HEADER_LABELS.headerFilterOperator("Age"),
      }),
    );
    await user.click(
      await screen.findByRole("menuitemradio", {
        name: PANELS_LABELS.operators["!="],
      }),
    );

    const field = await screen.findByRole("spinbutton", {
      name: HEADER_LABELS.headerFilter("Age"),
    });
    expect(field).toHaveProperty("value", "");
    const values = api()
      .getFilterModel()
      .items.map(({ value }) => value ?? null);
    expect(values.filter((value) => value !== null)).toEqual([]);

    // The picked operator waits for its own value.
    await user.type(field, "3");
    await waitFor(() =>
      expect(api().getFilterModel().items).toEqual([
        expect.objectContaining({ field: "age", operator: "!=", value: 3 }),
      ]),
    );
  });
});

describe("Escape in a header filter while an input method composes", () => {
  it("keeps the text and the focus in the field", async () => {
    const { user } = renderTable({ headerFilters: true });
    const field = await findNameFilter();
    await user.type(field, "an");

    fireEvent.keyDown(field, { key: "Escape", isComposing: true });

    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("an");
  });
});

/** Presses the edge of a column and drags it by 150 pixels, without a release. */
function dragEdge(title: string) {
  const handle = screen.getByRole("separator", {
    name: HEADER_LABELS.resizeColumn(title),
  });
  fireEvent.pointerDown(handle, { ...POINTER, buttons: 1, clientX: 200 });
  fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 350 });
}

describe("the resize of a column with `flex`", () => {
  it("stores no width after Escape", () => {
    const { api } = renderTable();
    const width = () => api().getColumn("name")?.computedWidth;
    const startWidth = width();
    dragEdge("Name");
    expect(width()).not.toBe(startWidth);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(width()).toBe(startWidth);
    expect(api().exportState().columns?.widths ?? {}).not.toHaveProperty(
      "name",
    );
  });
});

describe("the resize of a column that has its own width", () => {
  it("keeps the width from before the drag after Escape", () => {
    const { api } = renderTable({
      initialState: { columns: { widths: { city: 210 } } },
    });
    const storedWidth = () => api().exportState().columns?.widths?.city;
    expect(storedWidth()).toBe(210);
    dragEdge("City");
    expect(storedWidth()).toBe(360);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(storedWidth()).toBe(210);
  });
});

describe("a table that goes away during a drag", () => {
  it("reports no new width of a column later", () => {
    const onColumnResize = vi.fn();
    const onColumnWidthChange = vi.fn();
    const { unmount } = renderTable({ onColumnResize, onColumnWidthChange });
    dragEdge("City");
    expect(onColumnResize).toHaveBeenCalled();

    unmount();
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 400 });
    fireEvent.pointerUp(window, { ...POINTER, clientX: 400 });

    expect(onColumnWidthChange).not.toHaveBeenCalled();
  });

  it("reports no new order of the columns later", () => {
    const onColumnOrderChange = vi.fn();
    const { api, unmount } = renderTable({
      onColumnOrderChange,
      // jsdom has no layout, so each point is outside of the table.
      keepColumnPositionIfDraggedOutside: true,
    });
    fireEvent.pointerDown(screen.getByText("City"), {
      ...POINTER,
      buttons: 1,
      clientX: 200,
    });
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 20 });
    expect(api().getState().columnDrag).toEqual({
      field: "city",
      targetIndex: 0,
    });

    unmount();
    fireEvent.pointerUp(window, { ...POINTER, clientX: 20 });

    expect(onColumnOrderChange).not.toHaveBeenCalled();
  });
});

describe("`showColumnMenu` of a hidden column", () => {
  it("opens no menu when the column shows later", async () => {
    const { api } = renderTable({
      initialState: { columns: { columnVisibilityModel: { city: false } } },
    });

    await act(async () => api().showColumnMenu("city"));
    await act(async () => api().setColumnVisibility("city", true));

    const button = screen.getByRole("button", {
      name: HEADER_LABELS.columnMenu("City"),
    });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("keeps the menu open in cards", async () => {
    const { api } = renderTable({
      layout: "cards",
      showToolbar: true,
      initialState: { columns: { columnVisibilityModel: { city: false } } },
    });

    await act(async () => api().showColumnMenu("city"));

    expect(
      await screen.findByRole("menu", {
        name: HEADER_LABELS.columnMenu("City"),
      }),
    ).toBeDefined();
    expect(api().getState().openColumnMenu).toBe("city");
  });
});

/** Together 3000 pixels wide, so most of them are out of view. */
const MANY_COLUMNS: ReadonlyArray<DataTableColumn<Person>> = Array.from(
  { length: 20 },
  (_, index) => ({
    field: `column${index}`,
    headerName: `Column ${index}`,
    width: 150,
  }),
);

describe("`showColumnMenu` of a column that is far out of view", () => {
  it("scrolls the table until its title is in the page", async () => {
    // jsdom has no layout. With the size of its scroll area, the table draws only the near columns.
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
    const { api } = renderTable({
      columns: MANY_COLUMNS,
      layout: "table",
      height: 400,
    });
    expect(api().getColumnHeaderElement("column0")).not.toBeNull();
    expect(api().getColumnHeaderElement("column19")).toBeNull();

    await act(async () => api().showColumnMenu("column19"));

    expect(api().getColumnHeaderElement("column19")).not.toBeNull();
    // The 3000 pixels of the columns end at the end of the 800 pixels in view.
    expect(api().getScrollPosition().start).toBe(2200);
  });
});
