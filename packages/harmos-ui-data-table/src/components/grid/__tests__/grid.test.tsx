import { createRef } from "react";
import { createPortal } from "react-dom";
import createTheme from "@romardoinog/harmos-ui/createTheme";
import ThemeProvider from "@romardoinog/harmos-ui/theme";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type DataSource } from "../../../features/data-source/types";
import { type PaginationModel } from "../../../features/pagination/types";
import { type RowClickParams } from "../../../features/rows/types";
import { type RowSelectionModel } from "../../../features/selection/types";
import { type SortModel } from "../../../features/sorting/types";
import {
  DataTable,
  useDataTable,
  useDataTableApiRef,
  useDataTableValue,
} from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { ROWS_LABELS } from "../../../labels/rows";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type CellParams, type DataTableColumn } from "../../../types/column";
import { type DataTableProps, type DataTableSlots } from "../../../types/props";

type Person = { id: number; name: string; team: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", team: "red", age: 10 },
  { id: 2, name: "apple", team: "red", age: 40 },
  { id: 3, name: "Banana", team: "blue", age: 2 },
  { id: 4, name: "date", team: "blue", age: 33 },
];

const MANY: ReadonlyArray<Person> = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  name: `row ${String(index + 1).padStart(2, "0")}`,
  team: "red",
  age: index,
}));

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
  { field: "team", headerName: "Team" },
];

const PINNED_ROWS = {
  top: [{ id: 101, name: "top total", team: "none", age: 0 }],
  bottom: [{ id: 102, name: "bottom total", team: "none", age: 99 }],
};

const PINNED_COLUMNS = { start: ["team"], end: ["name"] };

const GROUPS = ["team"];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    const current = apiRef.current;
    if (!current) throw new Error("apiRef is empty");
    return current;
  };
  return { api, user };
}

const table = () => screen.getByRole("grid", { name: "People" });

/** The rows with cells, so without the rows of the titles. */
const bodyRows = () =>
  within(table())
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("gridcell").length > 0);

const bodyRow = (index: number) => {
  const row = bodyRows()[index];
  if (!row) throw new Error(`no row at ${index}`);
  return row;
};

const cell = (rowIndex: number, columnIndex: number) => {
  const found = within(bodyRow(rowIndex)).getAllByRole("gridcell")[columnIndex];
  if (!found) throw new Error(`no cell at ${rowIndex}, ${columnIndex}`);
  return found;
};

const header = (name: string) =>
  within(table()).getByRole("columnheader", {
    name: new RegExp(`^${name}\\b`),
  });

const title = (name: string) => within(header(name)).getByText(name);

const firstCellTexts = () =>
  bodyRows().map(
    (row) => within(row).getAllByRole("gridcell")[0]?.textContent ?? "",
  );

const containing = (texts: ReadonlyArray<string>) =>
  texts.map((text) => expect.stringContaining(text));

const selectedRows = () =>
  bodyRows().flatMap((row, index) =>
    row.getAttribute("aria-selected") === "true" ? [index] : [],
  );

const hasFocusIn = (element: HTMLElement) =>
  element.contains(document.activeElement);

/** The row and the column of the focused cell. -1 if the focus is elsewhere. */
const focusedPlace = () => {
  const rowIndex = bodyRows().findIndex(hasFocusIn);
  if (rowIndex === -1) return [-1, -1];
  const cells = within(bodyRow(rowIndex)).getAllByRole("gridcell");
  return [rowIndex, cells.findIndex(hasFocusIn)];
};

const button = (name: string) => screen.getByRole("button", { name });

const queryButton = (name: string) => screen.queryByRole("button", { name });

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true";

const rowBox = (index: number) => within(bodyRow(index)).getByRole("checkbox");

const clickWith = async (
  user: UserEvent,
  modifier: "Shift" | "Control" | "Meta" | null,
  element: HTMLElement,
) => {
  if (modifier) await user.keyboard(`{${modifier}>}`);
  await user.click(element);
  if (modifier) await user.keyboard(`{/${modifier}}`);
};

describe("grid roles", () => {
  it("counts and numbers the rows and the columns with the titles", () => {
    renderTable();

    expect(table().getAttribute("aria-rowcount")).toBe("5");
    expect(table().getAttribute("aria-colcount")).toBe("3");
    expect(within(table()).getAllByRole("rowgroup")).toHaveLength(2);
    const rows = within(table()).getAllByRole("row");
    expect(rows.map((row) => row.getAttribute("aria-rowindex"))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    for (const [index, name] of ["Name", "Age", "Team"].entries()) {
      const position = String(index + 1);
      expect(header(name).getAttribute("aria-colindex")).toBe(position);
      expect(cell(0, index).getAttribute("aria-colindex")).toBe(position);
    }
  });

  it("counts the rows of every page", () => {
    renderTable({
      rows: MANY,
      initialState: {
        pagination: { paginationModel: { page: 1, pageSize: 10 } },
      },
    });

    expect(table().getAttribute("aria-rowcount")).toBe("31");
    expect(bodyRow(0).getAttribute("aria-rowindex")).toBe("12");
  });

  it.each([
    { title: "by default", props: {}, isMultiple: true },
    {
      title: "with disableMultipleRowSelection",
      props: { disableMultipleRowSelection: true },
      isMultiple: false,
    },
    {
      title: "with rowSelection off",
      props: { rowSelection: false },
      isMultiple: false,
    },
  ])("says $title whether more rows can be selected", (testCase) => {
    renderTable(testCase.props);

    const attribute = table().getAttribute("aria-multiselectable");
    expect(attribute === "true").toBe(testCase.isMultiple);
  });

  it("is a treegrid with levels and open states for groups", () => {
    const { api } = renderTable({ rowGroupingModel: GROUPS });
    const tree = () => screen.getByRole("treegrid", { name: "People" });
    const read = (name: string) =>
      within(tree())
        .getAllByRole("row")
        .filter((row) => within(row).queryAllByRole("gridcell").length > 0)
        .map((row) => row.getAttribute(name));

    expect(read("aria-level")).toEqual(["1", "1"]);
    expect(read("aria-expanded")).toEqual(["false", "false"]);

    act(() => api().expandAllRows());

    expect(read("aria-level")).toEqual(["1", "2", "2", "1", "2", "2"]);
    expect(read("aria-expanded")).toEqual([
      "true",
      null,
      null,
      "true",
      null,
      null,
    ]);
  });
});

describe("grid sorting", () => {
  it.each(["Shift", "Control", "Meta"] as const)(
    "adds a column to the sort on a click with %s",
    async (modifier) => {
      const onSortModelChange = vi.fn<(model: SortModel) => void>();
      const { user } = renderTable({ onSortModelChange });

      await user.click(title("Team"));
      await clickWith(user, modifier, title("Age"));

      expect(onSortModelChange).toHaveBeenLastCalledWith([
        { field: "team", sort: "asc" },
        { field: "age", sort: "asc" },
      ]);
      expect(firstCellTexts()).toEqual(
        containing(["Banana", "date", "cherry", "apple"]),
      );
    },
  );

  it.each([
    { title: "without a modifier", props: {}, modifier: null },
    {
      title: "with disableMultipleColumnsSorting",
      props: { disableMultipleColumnsSorting: true },
      modifier: "Shift" as const,
    },
  ])("replaces the sort $title", async ({ props, modifier }) => {
    const onSortModelChange = vi.fn<(model: SortModel) => void>();
    const { user } = renderTable({ ...props, onSortModelChange });

    await user.click(title("Team"));
    await clickWith(user, modifier, title("Age"));

    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "age", sort: "asc" },
    ]);
  });

  it("adds each clicked column with the mode always", async () => {
    const onSortModelChange = vi.fn<(model: SortModel) => void>();
    const { user } = renderTable({
      multipleColumnsSortingMode: "always",
      onSortModelChange,
    });

    await user.click(title("Team"));
    await user.click(title("Age"));

    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "team", sort: "asc" },
      { field: "age", sort: "asc" },
    ]);
  });

  it("sorts with Enter on a title and adds a column with Shift and Enter", async () => {
    const onSortModelChange = vi.fn<(model: SortModel) => void>();
    const { api, user } = renderTable({ onSortModelChange });

    act(() => api().setColumnHeaderFocus("team"));
    await user.keyboard("{Enter}");
    expect(header("Team").getAttribute("aria-sort")).toBe("ascending");
    expect(onSortModelChange).toHaveBeenCalledTimes(1);

    act(() => api().setColumnHeaderFocus("age"));
    await user.keyboard("{Shift>}{Enter}{/Shift}");

    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "team", sort: "asc" },
      { field: "age", sort: "asc" },
    ]);
  });

  it("takes the sort away from a person with disableColumnSorting", async () => {
    const onSortModelChange = vi.fn<(model: SortModel) => void>();
    const { api, user } = renderTable({
      disableColumnSorting: true,
      onSortModelChange,
    });

    await user.click(title("Age"));
    act(() => api().setColumnHeaderFocus("age"));
    await user.keyboard("{Enter}");

    expect(onSortModelChange).not.toHaveBeenCalled();
    expect(firstCellTexts()).toEqual(
      containing(["cherry", "apple", "Banana", "date"]),
    );
  });
});

describe("grid announcements", () => {
  it("says which column sorts the table after a click on its title", async () => {
    const { user } = renderTable();

    await user.click(title("Age"));

    expect(
      await screen.findByText(SHELL_LABELS.sortedBy("Age", "asc")),
    ).toBeDefined();
  });
});

describe("grid cells", () => {
  it("gives renderCell the params of its cell and valueFormatter the column and the api", () => {
    renderTable({
      columns: [
        {
          field: "name",
          renderCell: (params) =>
            `${params.id}/${params.field}/${params.formattedValue}`,
        },
        {
          field: "age",
          headerName: "Age",
          valueFormatter: (value, row, column, api) =>
            `${String(value)} ${row.team} ${column.headerName} ${api.getRowsCount()}`,
        },
      ],
    });

    expect(cell(0, 0).textContent).toBe("1/name/cherry");
    expect(cell(0, 1).textContent).toBe("10 red Age 4");
  });
});

describe("grid pinned rows and columns", () => {
  it("keeps pinned rows at the top and the bottom through a sort and a page change", async () => {
    const { user } = renderTable({
      pinnedRows: PINNED_ROWS,
      pageSizeOptions: [2],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 2 } },
      },
    });
    const expectShown = (names: ReadonlyArray<string>) =>
      expect(firstCellTexts()).toEqual(
        containing(["top total", ...names, "bottom total"]),
      );
    expectShown(["cherry", "apple"]);
    expect(table().getAttribute("aria-rowcount")).toBe("7");

    await user.click(title("Name"));
    expectShown(["apple", "Banana"]);

    await user.click(button(SHELL_LABELS.nextPage));
    expectShown(["cherry", "date"]);
  });

  it("does not let a person select a pinned row", async () => {
    const { user } = renderTable({
      pinnedRows: PINNED_ROWS,
      checkboxSelection: true,
    });

    const box = within(bodyRow(0)).queryByRole("checkbox");
    expect(box == null || isDisabled(box)).toBe(true);
    await user.click(within(bodyRow(0)).getByText("top total"));

    expect(selectedRows()).toEqual([]);
  });

  it("shows pinned columns at the two ends", () => {
    renderTable({ pinnedColumns: PINNED_COLUMNS });

    expect(header("Team").getAttribute("aria-colindex")).toBe("1");
    expect(header("Age").getAttribute("aria-colindex")).toBe("2");
    expect(header("Name").getAttribute("aria-colindex")).toBe("3");
    expect(cell(0, 0).textContent).toBe("red");
    expect(cell(0, 2).textContent).toBe("cherry");
  });
});

describe("grid spans", () => {
  it("draws one cell over the columns of its colSpan", () => {
    renderTable({
      columns: [
        {
          field: "name",
          colSpan: (_value, row) => (row.name === "cherry" ? 2 : 1),
        },
        { field: "age" },
        { field: "team" },
      ],
    });

    expect(within(bodyRow(0)).getAllByRole("gridcell")).toHaveLength(2);
    expect(cell(0, 0).getAttribute("aria-colspan")).toBe("2");
    expect(cell(0, 1).getAttribute("aria-colindex")).toBe("3");
    expect(within(bodyRow(1)).getAllByRole("gridcell")).toHaveLength(3);
  });

  it.each([
    { title: "without rowSpanning", rowSpanning: false, joins: true, red: 2 },
    { title: "with rowSpanning", rowSpanning: true, joins: true, red: 1 },
    {
      title: "with a null rowSpanValueGetter",
      rowSpanning: true,
      joins: false,
      red: 2,
    },
  ])("draws $red cells for two equal values $title", (testCase) => {
    renderTable({
      rowSpanning: testCase.rowSpanning,
      columns: [
        { field: "name" },
        testCase.joins
          ? { field: "team" }
          : { field: "team", rowSpanValueGetter: () => null },
      ],
    });

    const cells = within(table()).getAllByRole("gridcell", { name: "red" });

    expect(cells).toHaveLength(testCase.red);
    expect(cells[0]?.getAttribute("aria-rowspan") === "2").toBe(
      testCase.red === 1,
    );
  });
});

describe("grid selection", () => {
  it("names the checkboxes by what they do and selects every row from the title", async () => {
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    const { user } = renderTable({
      rows: MANY,
      checkboxSelection: true,
      onRowSelectionModelChange,
    });
    expect(rowBox(0)).toBe(
      within(bodyRow(0)).getByRole("checkbox", {
        name: SHELL_LABELS.selectRow,
      }),
    );

    await user.click(
      screen.getByRole("checkbox", { name: SHELL_LABELS.selectAllRows }),
    );

    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith({
      type: "exclude",
      ids: new Set(),
    });
    expect(
      screen.getByText(SHELL_LABELS.selectedRows(30), {
        ignore: "[aria-live]",
      }),
    ).toBeDefined();
    expect(
      within(bodyRow(0)).getByRole("checkbox", {
        name: SHELL_LABELS.unselectRow,
      }),
    ).toBeDefined();

    await user.click(
      screen.getByRole("checkbox", { name: SHELL_LABELS.unselectAllRows }),
    );
    expect(selectedRows()).toEqual([]);
  });

  it.each([
    {
      title: "one row on a plain click",
      props: {},
      clicks: [
        [0, null],
        [1, null],
      ],
      selected: [1],
    },
    {
      title: "nothing on a second click",
      props: {},
      clicks: [
        [0, null],
        [0, null],
      ],
      selected: [],
    },
    {
      title: "two rows with Control",
      props: {},
      clicks: [
        [0, null],
        [2, "Control"],
      ],
      selected: [0, 2],
    },
    {
      title: "a range with Shift",
      props: {},
      clicks: [
        [0, null],
        [2, "Shift"],
      ],
      selected: [0, 1, 2],
    },
    {
      title: "each clicked row with checkboxes",
      props: { checkboxSelection: true },
      clicks: [
        [0, null],
        [1, null],
      ],
      selected: [0, 1],
    },
    {
      title: "nothing with disableRowSelectionOnClick",
      props: { disableRowSelectionOnClick: true },
      clicks: [[0, null]],
      selected: [],
    },
    {
      title: "nothing with rowSelection off",
      props: { rowSelection: false },
      clicks: [[0, null]],
      selected: [],
    },
  ] as const)("selects $title", async ({ props, clicks, selected }) => {
    const { user } = renderTable(props);

    for (const [rowIndex, modifier] of clicks) {
      const name = PEOPLE[rowIndex]?.name ?? "";
      await clickWith(
        user,
        modifier,
        within(bodyRow(rowIndex)).getByText(name),
      );
    }

    expect(selectedRows()).toEqual(selected);
  });

  it("has no checkboxes with rowSelection off", () => {
    renderTable({ checkboxSelection: true, rowSelection: false });

    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("leaves a row that isRowSelectable rejects out of every selection", async () => {
    const { user } = renderTable({
      checkboxSelection: true,
      isRowSelectable: ({ row }) => row.name !== "apple",
    });
    expect(isDisabled(rowBox(1))).toBe(true);

    await user.click(within(bodyRow(1)).getByText("apple"));
    await user.click(rowBox(1));
    expect(selectedRows()).toEqual([]);

    await user.click(
      screen.getByRole("checkbox", { name: SHELL_LABELS.selectAllRows }),
    );
    expect(selectedRows()).toEqual([0, 2, 3]);
    expect(
      screen.getByText(SHELL_LABELS.selectedRows(3), { ignore: "[aria-live]" }),
    ).toBeDefined();
  });

  it("selects the rows of a group with the group and follows them back", async () => {
    const user = userEvent.setup();
    render(
      <DataTable<Person>
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowGroupingModel={GROUPS}
        defaultGroupingExpansionDepth={-1}
        checkboxSelection
      />,
    );
    const rows = () =>
      within(screen.getByRole("treegrid"))
        .getAllByRole("row")
        .filter((row) => within(row).queryAllByRole("gridcell").length > 0);
    const box = (index: number) => {
      const row = rows()[index];
      if (!row) throw new Error(`no row at ${index}`);
      return within(row).getByRole("checkbox");
    };
    const selected = () =>
      rows().map((row) => row.getAttribute("aria-selected") === "true");

    await user.click(box(0));
    expect(selected()).toEqual([true, true, true, false, false, false]);

    await user.click(box(1));
    expect(selected()).toEqual([false, false, true, false, false, false]);
  });
});

describe("grid keyboard", () => {
  it("is one tab stop that keeps the last focused cell", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <DataTable<Person>
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          hideFooter
        />
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    await user.tab();
    expect(focusedPlace()).toEqual([0, 0]);

    await user.keyboard("{ArrowDown}");
    await user.tab();
    expect(document.activeElement).toBe(button("After"));

    await user.tab({ shift: true });
    expect(focusedPlace()).toEqual([1, 0]);
  });

  it("gives the Tab key only to the control in the focused cell", () => {
    const { api } = renderTable({
      columns: [
        {
          field: "name",
          renderCell: (params) => (
            <button type="button" tabIndex={params.tabIndex}>
              Open {params.row.name}
            </button>
          ),
        },
      ],
    });

    act(() => api().setCellFocus(2, "name"));

    expect(document.activeElement).toBe(button("Open apple"));
    expect(button("Open apple").tabIndex).toBe(0);
    expect(button("Open cherry").tabIndex).toBe(-1);
  });

  it.each([
    { keys: "{ArrowRight}", from: [1, 1], to: [1, 2] },
    { keys: "{ArrowLeft}", from: [1, 1], to: [1, 0] },
    { keys: "{ArrowDown}", from: [1, 1], to: [2, 1] },
    { keys: "{ArrowUp}", from: [1, 1], to: [0, 1] },
    { keys: "{Home}", from: [1, 1], to: [1, 0] },
    { keys: "{End}", from: [1, 1], to: [1, 2] },
    { keys: "{Control>}{Home}{/Control}", from: [1, 1], to: [0, 0] },
    { keys: "{Control>}{End}{/Control}", from: [1, 1], to: [3, 2] },
    { keys: "{ArrowLeft}", from: [0, 0], to: [0, 0] },
    { keys: "{ArrowRight}", from: [3, 2], to: [3, 2] },
    { keys: "{ArrowDown}", from: [3, 2], to: [3, 2] },
  ])("moves from $from to $to with $keys", async ({ keys, from, to }) => {
    const { user } = renderTable();
    const [rowIndex = 0, columnIndex = 0] = from;

    await user.click(cell(rowIndex, columnIndex));
    await user.keyboard(keys);

    expect(focusedPlace()).toEqual(to);
  });

  it.each([
    { keys: "{PageDown}", from: 0, direction: 1 },
    { keys: " ", from: 0, direction: 1 },
    { keys: "{PageUp}", from: 3, direction: -1 },
  ])(
    "moves along its column with the key '$keys'",
    async ({ keys, from, direction }) => {
      const { user } = renderTable();

      await user.click(cell(from, 1));
      await user.keyboard(keys);

      const [rowIndex = -1, columnIndex] = focusedPlace();
      expect(columnIndex).toBe(1);
      expect(Math.sign(rowIndex - from)).toBe(direction);
    },
  );

  it("walks from the first row into the titles, along them and back", async () => {
    const { user } = renderTable();
    await user.click(cell(0, 1));

    await user.keyboard("{ArrowUp}");
    expect(hasFocusIn(header("Age"))).toBe(true);
    await user.keyboard("{ArrowRight}");
    expect(hasFocusIn(header("Team"))).toBe(true);
    await user.keyboard("{Home}");
    expect(hasFocusIn(header("Name"))).toBe(true);
    await user.keyboard("{End}");
    expect(hasFocusIn(header("Team"))).toBe(true);
    await user.keyboard("{ArrowLeft}{ArrowDown}");

    expect(focusedPlace()).toEqual([0, 1]);
  });

  it.each([
    { mode: "none", from: [0, "name"], isBack: false, to: "outside" },
    { mode: "content", from: [0, "team"], isBack: false, to: [1, 0] },
    { mode: "content", from: [1, "name"], isBack: true, to: [0, 2] },
    { mode: "content", from: [null, "name"], isBack: false, to: [0, 0] },
    { mode: "header", from: [null, "name"], isBack: false, to: "Age" },
    { mode: "header", from: [1, "age"], isBack: true, to: "Team" },
    { mode: "header", from: [0, "name"], isBack: false, to: "outside" },
    { mode: "all", from: [null, "team"], isBack: false, to: [0, 0] },
    { mode: "all", from: [0, "name"], isBack: true, to: "Team" },
  ] as const)(
    "moves Tab from $from to $to with tabNavigation $mode (back: $isBack)",
    async ({ mode, from, isBack, to }) => {
      const user = userEvent.setup();
      const apiRef = createRef<DataTableApi<Person>>();
      render(
        <>
          <DataTable<Person>
            label="People"
            rows={PEOPLE}
            columns={COLUMNS}
            apiRef={apiRef}
            tabNavigation={mode}
            hideFooter
          />
          <button type="button">After</button>
        </>,
      );
      const [rowIndex, field] = from;
      act(() => {
        if (rowIndex === null) apiRef.current?.setColumnHeaderFocus(field);
        else apiRef.current?.setCellFocus(PEOPLE[rowIndex]?.id ?? 0, field);
      });
      expect(hasFocusIn(table())).toBe(true);

      await user.tab({ shift: isBack });

      if (to === "outside") expect(hasFocusIn(table())).toBe(false);
      else if (typeof to === "string") {
        expect(hasFocusIn(header(to))).toBe(true);
      } else expect(focusedPlace()).toEqual(to);
    },
  );

  it.each([
    { key: "{ArrowLeft}", column: 2 },
    { key: "{ArrowRight}", column: 0 },
  ])(
    "follows what a person sees with $key in a right-to-left page",
    async ({ key, column }) => {
      const user = userEvent.setup();
      render(
        <div dir="rtl">
          <DataTable<Person> label="People" rows={PEOPLE} columns={COLUMNS} />
        </div>,
      );

      await user.click(cell(1, 1));
      await user.keyboard(key);

      expect(focusedPlace()).toEqual([1, column]);
    },
  );
});

describe("grid clicks", () => {
  it("runs onCellClick and then onRowClick with their params", async () => {
    const onCellClick = vi.fn<(params: CellParams<Person>) => void>();
    const onRowClick = vi.fn<(params: RowClickParams<Person>) => void>();
    const { user } = renderTable({ onCellClick, onRowClick });

    await user.click(cell(2, 1));

    expect(onCellClick).toHaveBeenCalledTimes(1);
    expect(onCellClick.mock.lastCall?.[0]).toMatchObject({
      id: 3,
      field: "age",
      value: 2,
      formattedValue: "2",
    });
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.lastCall?.[0].row).toBe(PEOPLE[2]);
    expect(onCellClick.mock.invocationCallOrder[0]).toBeLessThan(
      onRowClick.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it.each([
    { title: "a button in a cell", isPortal: false, cellClicks: 1 },
    { title: "a button in a portal", isPortal: true, cellClicks: 0 },
  ])("treats a click on $title as not a row click", async (testCase) => {
    const onCellClick = vi.fn();
    const onRowClick = vi.fn();
    const onPress = vi.fn();
    const { user } = renderTable({
      onCellClick,
      onRowClick,
      columns: [
        {
          field: "name",
          renderCell: (params) => {
            const control = (
              <button type="button" onClick={onPress}>
                Open {params.row.name}
              </button>
            );
            return testCase.isPortal
              ? createPortal(control, document.body)
              : control;
          },
        },
      ],
    });

    await user.click(button("Open cherry"));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onCellClick).toHaveBeenCalledTimes(testCase.cellClicks);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(selectedRows()).toEqual([]);
  });

  it("does not select the row if onCellClick prevents it", async () => {
    const { user } = renderTable({
      onCellClick: (_params, event) => {
        event.defaultTablePrevented = true;
      },
    });

    await user.click(cell(0, 0));

    expect(selectedRows()).toEqual([]);
  });
});

describe("grid cards", () => {
  it.each([
    { layout: "cards", hasTitle: true },
    { layout: "table", hasTitle: false },
  ] as const)(
    "names the column in each cell only as $layout",
    async ({ layout, hasTitle }) => {
      const { user } = renderTable({ layout });

      expect(cell(0, 1).textContent).toContain("10");
      expect(cell(0, 1).textContent?.includes("Age")).toBe(hasTitle);

      // D3: cards draw no column titles, so sorting happens through the card Sort button.
      if (layout === "table") {
        await user.click(title("Age"));
      } else {
        expect(screen.queryByRole("columnheader")).toBeNull();
        await user.click(
          screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
        );
        await user.click(
          await screen.findByRole("menuitemradio", { name: "Age" }),
        );
      }
      expect(firstCellTexts()).toEqual(
        containing(["Banana", "cherry", "date", "apple"]),
      );
    },
  );
});

describe("grid footer", () => {
  it.each([
    { hideFooterSelectedRowCount: false },
    { hideFooterSelectedRowCount: true },
  ])(
    "shows the selected count unless hidden: $hideFooterSelectedRowCount",
    async ({ hideFooterSelectedRowCount }) => {
      const { user } = renderTable({
        hideFooterSelectedRowCount,
        checkboxSelection: true,
      });

      await user.click(rowBox(0));
      await user.click(rowBox(1));

      const count = screen.queryByText(SHELL_LABELS.selectedRows(2), {
        ignore: "[aria-live]",
      });
      expect(count === null).toBe(hideFooterSelectedRowCount);
    },
  );

  it.each([
    {
      title: "an unknown count",
      hasNextPage: true,
      estimatedRowCount: undefined,
      count: -1,
      estimated: null,
    },
    {
      title: "an estimated count",
      hasNextPage: true,
      estimatedRowCount: 100,
      count: -1,
      estimated: 100,
    },
    {
      title: "the count after the last page",
      hasNextPage: false,
      estimatedRowCount: undefined,
      count: 2,
      estimated: null,
    },
  ])("shows $title of a server", async (testCase) => {
    const onPaginationModelChange = vi.fn<(model: PaginationModel) => void>();
    const { user } = renderTable({
      rows: PEOPLE.slice(0, 2),
      paginationMode: "server",
      rowCount: -1,
      paginationMeta: { hasNextPage: testCase.hasNextPage },
      estimatedRowCount: testCase.estimatedRowCount,
      // T4.2: a smaller option keeps the full footer when the count becomes known at 2.
      paginationModel: { page: 0, pageSize: 2 },
      pageSizeOptions: [1, 2],
      onPaginationModelChange,
    });
    const text = SHELL_LABELS.displayedRows({
      from: 1,
      to: 2,
      count: testCase.count,
      estimated: testCase.estimated,
    });
    expect(screen.getByText(text)).toBeDefined();
    const next = button(SHELL_LABELS.nextPage);
    expect(isDisabled(next)).toBe(!testCase.hasNextPage);

    await user.click(next);

    expect(onPaginationModelChange).toHaveBeenCalledTimes(
      testCase.hasNextPage ? 1 : 0,
    );
  });

  it.each([
    { title: "the number -1", option: -1, name: SHELL_LABELS.allRowsPerPage },
    {
      title: "an own label",
      option: { value: -1, label: "Every row" },
      name: "Every row",
    },
  ])("shows every row with the page size of $title", async (testCase) => {
    const { user } = renderTable({
      rows: MANY,
      pageSizeOptions: [25, testCase.option],
    });

    await user.click(screen.getByLabelText(SHELL_LABELS.rowsPerPage));
    await user.click(
      await screen.findByRole("option", { name: testCase.name }),
    );

    expect(bodyRows()).toHaveLength(30);
  });

  it.each([
    { title: "pagination off", props: { pagination: false }, shown: 30 },
    {
      title: "hideFooterPagination",
      props: { hideFooterPagination: true },
      shown: 25,
    },
  ])("has no page controls with $title", ({ props, shown }) => {
    renderTable({ ...props, rows: MANY });

    expect(bodyRows()).toHaveLength(shown);
    expect(queryButton(SHELL_LABELS.nextPage)).toBeNull();
    expect(screen.queryByLabelText(SHELL_LABELS.rowsPerPage)).toBeNull();
  });
});

function Own() {
  return <p>Own part</p>;
}

function ChoosingFooter() {
  const api = useDataTable();
  const count = useDataTableValue((state) => state.rowSelectionModel.ids.size);
  return (
    <button type="button" onClick={() => api.selectRow(3)}>
      {`${count} chosen`}
    </button>
  );
}

function ColumnMenuOfApp({ field }: { field: string }) {
  return <p>Menu of {field}</p>;
}

describe("grid slots", () => {
  it.each<{
    slot: keyof DataTableSlots;
    props: Partial<DataTableProps<Person>>;
    replaced: () => HTMLElement | null;
  }>([
    {
      slot: "toolbar",
      props: { showToolbar: true, slots: { toolbar: Own } },
      replaced: () => screen.queryByRole("searchbox"),
    },
    {
      slot: "footer",
      props: { slots: { footer: Own } },
      replaced: () => queryButton(SHELL_LABELS.nextPage),
    },
    {
      slot: "noRowsOverlay",
      props: { rows: [], slots: { noRowsOverlay: Own } },
      replaced: () => screen.queryByText(ROWS_LABELS.noRows),
    },
    {
      slot: "noResultsOverlay",
      props: {
        filterModel: { items: [], quickFilterValues: ["zzz"] },
        slots: { noResultsOverlay: Own },
      },
      replaced: () => screen.queryByText(ROWS_LABELS.noResults),
    },
    {
      slot: "noColumnsOverlay",
      props: {
        columnVisibilityModel: { name: false, age: false, team: false },
        slots: { noColumnsOverlay: Own },
      },
      replaced: () => screen.queryByText(ROWS_LABELS.noColumns),
    },
    {
      slot: "emptyPivotOverlay",
      props: {
        pivotActive: true,
        pivotModel: { rows: [], columns: [], values: [] },
        slots: { emptyPivotOverlay: Own },
      },
      replaced: () => screen.queryByText(ROWS_LABELS.emptyPivot),
    },
    {
      slot: "loadingOverlay",
      props: {
        rows: [],
        loading: true,
        loadingVariantWithoutRows: "linear-progress",
        slots: { loadingOverlay: Own },
      },
      replaced: () => screen.queryByRole("progressbar"),
    },
  ])("replaces the part of the slot $slot", ({ props, replaced }) => {
    renderTable(props);

    expect(screen.getByText("Own part")).toBeDefined();
    expect(replaced()).toBeNull();
  });

  it.each<{ slot: "filterPanel" | "columnsPanel" | "pivotPanel" }>([
    { slot: "filterPanel" },
    { slot: "columnsPanel" },
    { slot: "pivotPanel" },
  ])("shows the own $slot while its panel is open", async ({ slot }) => {
    const panels = {
      filterPanel: "filters",
      columnsPanel: "columns",
      pivotPanel: "pivot",
    } as const;
    const slots: DataTableSlots = {};
    slots[slot] = Own;
    const { api } = renderTable({ slots });
    expect(screen.queryByText("Own part")).toBeNull();

    act(() => api().showPanel(panels[slot]));
    expect(await screen.findByText("Own part")).toBeDefined();

    act(() => api().hidePanel());
    await waitFor(() => expect(screen.queryByText("Own part")).toBeNull());
  });

  it("shows the own columnMenu with the field of the open menu", async () => {
    const { api } = renderTable({ slots: { columnMenu: ColumnMenuOfApp } });

    act(() => api().showColumnMenu("age"));

    expect(await screen.findByText("Menu of age")).toBeDefined();
  });

  it("lets an own part read the table and call it", async () => {
    const { user } = renderTable({ slots: { footer: ChoosingFooter } });

    await user.click(button("0 chosen"));

    expect(button("1 chosen")).toBeDefined();
    expect(selectedRows()).toEqual([2]);
  });
});

describe("grid texts", () => {
  // T4.2: pageSizeOptions below the 4-row count keeps the page buttons visible.
  it("replaces single keys of the texts with localeText", () => {
    renderTable({
      checkboxSelection: true,
      pageSizeOptions: [2],
      localeText: { nextPage: "Weiter", selectRow: "Zeile wählen" },
    });

    expect(button("Weiter")).toBeDefined();
    expect(button(SHELL_LABELS.previousPage)).toBeDefined();
    expect(
      within(bodyRow(0)).getByRole("checkbox", { name: "Zeile wählen" }),
    ).toBeDefined();
    expect(queryButton(SHELL_LABELS.nextPage)).toBeNull();
  });

  it("takes localeText from the theme", () => {
    const theme = createTheme({
      components: {
        DataTable: { defaultProps: { localeText: { noRows: "Keine Zeilen" } } },
      },
    });

    render(
      <ThemeProvider theme={theme}>
        <DataTable<Person> label="People" rows={[]} columns={COLUMNS} />
      </ThemeProvider>,
    );

    // The live region repeats the text, so the query for the shown text skips it.
    const shown = screen.getByText("Keine Zeilen", { ignore: "[aria-live]" });
    expect(shown).toBeDefined();
  });
});

function TableWithOwnControls() {
  const apiRef = useDataTableApiRef<Person>();
  return (
    <>
      <button type="button" onClick={() => apiRef.current?.sortColumn("name")}>
        Sort by name
      </button>
      <DataTable<Person>
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        apiRef={apiRef}
      />
    </>
  );
}

describe("grid apiRef", () => {
  it("lets the app change the table through useDataTableApiRef", async () => {
    const user = userEvent.setup();
    render(<TableWithOwnControls />);

    await user.click(button("Sort by name"));

    expect(firstCellTexts()).toEqual(
      containing(["apple", "Banana", "cherry", "date"]),
    );
  });

  it("returns the drawn elements of a cell, a row and a title", () => {
    const { api } = renderTable();

    expect(api().getCellElement(3, "age")).toBe(cell(2, 1));
    expect(api().getRowElement(3)).toBe(bodyRow(2));
    const element = api().getColumnHeaderElement("age");
    expect(element !== null && header("Age").contains(element)).toBe(true);
  });
});

describe("grid server mode", () => {
  it("shows the rows of a data source and asks again after a sort", async () => {
    const getRows = vi.fn<DataSource<Person>["getRows"]>(async () => ({
      rows: PEOPLE.slice(0, 2),
      rowCount: 12,
    }));
    const { user } = renderTable({
      rows: undefined,
      dataSource: { getRows },
      pageSizeOptions: [2],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 2 } },
      },
    });

    await waitFor(() =>
      expect(firstCellTexts()).toEqual(containing(["cherry", "apple"])),
    );
    const text = SHELL_LABELS.displayedRows({
      from: 1,
      to: 2,
      count: 12,
      estimated: null,
    });
    expect(screen.getByText(text)).toBeDefined();

    await user.click(title("Age"));

    await waitFor(() =>
      expect(getRows).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortModel: [{ field: "age", sort: "asc" }] }),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      ),
    );
  });
});
