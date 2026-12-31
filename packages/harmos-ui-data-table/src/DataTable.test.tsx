import { createRef } from "react";
import Button from "@romardoinog/harmos-ui/Button";
import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";
import Switch from "@romardoinog/harmos-ui/Switch";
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

import DataTable from "./DataTable";
import { type FilterModel } from "./features/filtering/types";
import { type PaginationModel } from "./features/pagination/types";
import { type RowClickParams } from "./features/rows/types";
import { type RowSelectionModel } from "./features/selection/types";
import { type SortModel } from "./features/sorting/types";
import { PANELS_LABELS } from "./labels/panels";
import { ROWS_LABELS } from "./labels/rows";
import { SHELL_LABELS } from "./labels/shell";
import { type DataTableApi } from "./types/api";
import { type DataTableColumn } from "./types/column";

type Person = {
  id: number;
  name: string;
  age: number | null;
  joined: Date | null | undefined;
};

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", age: 10, joined: new Date(2024, 2, 1) },
  { id: 2, name: "apple", age: null, joined: null },
  { id: 3, name: "Banana", age: 2, joined: new Date(2025, 0, 15) },
  { id: 4, name: "date", age: 33, joined: new Date(2023, 11, 31) },
];

const GIVEN_ORDER = ["cherry", "apple", "Banana", "date"];

const AGED = PEOPLE.filter((person) => person.age !== null);

const MANY: ReadonlyArray<Person> = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  name: `row ${String(index + 1).padStart(2, "0")}`,
  age: index,
  joined: null,
}));

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
  { field: "joined", type: "date" },
];

const search = (...words: ReadonlyArray<string>): FilterModel => ({
  items: [],
  quickFilterValues: words,
});

const include = (...ids: ReadonlyArray<number>): RowSelectionModel => ({
  type: "include",
  ids: new Set(ids),
});

afterEach(cleanup);

/** The live region repeats the text of an empty table, so a query for the shown text skips it. */
const SHOWN = { ignore: "[aria-live]" };

const grid = () => screen.getByRole("grid", { name: "People" });

/** The first row of the grid is the title row. */
const bodyRows = () => within(grid()).getAllByRole("row").slice(1);

const bodyRow = (index: number) => {
  const row = bodyRows()[index];
  if (!row) throw new Error(`no row at ${index}`);
  return row;
};

const expectNames = (names: ReadonlyArray<string>) => {
  const shown = bodyRows().map(
    (row) => within(row).getAllByRole("gridcell")[0]?.textContent ?? "",
  );
  expect(shown).toEqual(names.map((name) => expect.stringContaining(name)));
};

/** A title can hold more than its text, for example the button of its menu. */
const header = (name: string) =>
  within(grid()).getByRole("columnheader", {
    name: new RegExp(`^${name}\\b`),
  });

/** What a person clicks to sort: the text of the title. */
const title = (name: string) => within(header(name)).getByText(name);

const searchbox = () =>
  screen.getByRole("searchbox", { name: PANELS_LABELS.search });

const button = (name: string) => screen.getByRole("button", { name });

const nextPage = () => button(SHELL_LABELS.nextPage);

const previousPage = () => button(SHELL_LABELS.previousPage);

const range = (from: number, to: number, count: number) =>
  SHELL_LABELS.displayedRows({ from, to, count, estimated: null });

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true";

const eitherName = (first: string, second: string) =>
  new RegExp(`^(${first}|${second})$`);

const rowBox = (index: number) =>
  within(bodyRow(index)).getByRole("checkbox", {
    name: eitherName(SHELL_LABELS.selectRow, SHELL_LABELS.unselectRow),
  });

const headerBox = () =>
  screen.getByRole("checkbox", {
    name: eitherName(SHELL_LABELS.selectAllRows, SHELL_LABELS.unselectAllRows),
  });

const checkedState = (box: HTMLElement) =>
  box.getAttribute("aria-checked") ??
  String(box instanceof HTMLInputElement && box.checked);

/** The control in the columns panel that shows or hides one column. */
const columnToggle = (name: string) =>
  screen.queryByRole("switch", { name }) ??
  screen.queryByRole("checkbox", { name });

const openPageSizes = async (user: UserEvent) => {
  const control = screen.getByLabelText(SHELL_LABELS.rowsPerPage);
  await user.click(control);
  const options = await screen.findAllByRole("option");
  const choose = async (size: string) => {
    if (control instanceof HTMLSelectElement) {
      await user.selectOptions(control, size);
    } else {
      await user.click(screen.getByRole("option", { name: size }));
    }
  };
  return { sizes: options.map((option) => option.textContent), choose };
};

describe("DataTable cells", () => {
  it("shows one header per column, one row per row and one cell per value", () => {
    render(<DataTable label="People" rows={PEOPLE} columns={COLUMNS} />);

    expect(within(grid()).getAllByRole("columnheader")).toHaveLength(3);
    expect(header("Name")).toBeDefined();
    expect(header("joined")).toBeDefined();
    expect(bodyRows()).toHaveLength(4);
    expect(within(grid()).getAllByRole("gridcell")).toHaveLength(12);
    expectNames(GIVEN_ORDER);
    expect(grid().getAttribute("aria-busy")).not.toBe("true");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(
      screen.queryByRole("button", { name: PANELS_LABELS.columns }),
    ).toBeNull();
  });

  it("shows renderCell, else valueFormatter, else the value, else an em dash", () => {
    const columns: ReadonlyArray<DataTableColumn<Person>> = [
      {
        field: "name",
        valueFormatter: () => "formatted",
        renderCell: (params) => (
          <strong>{`${params.row.name}:${String(params.value)}`}</strong>
        ),
      },
      {
        field: "score",
        valueGetter: () => 7,
        valueFormatter: (value, row) => `${row.name} has ${String(value)}`,
      },
      {
        field: "upper",
        valueGetter: (_value, row) => row.name.toUpperCase(),
      },
      { field: "zero", valueGetter: () => 0 },
      { field: "age" },
      { field: "joined" },
    ];
    render(
      <DataTable
        label="People"
        rows={[{ id: 1, name: "Ann", age: null, joined: undefined }]}
        columns={columns}
      />,
    );

    const cells = within(bodyRow(0))
      .getAllByRole("gridcell")
      .map((cell) => cell.textContent);

    expect(cells).toEqual(
      ["Ann:Ann", "Ann has 7", "ANN", "0", "—", "—"].map((text) =>
        expect.stringContaining(text),
      ),
    );
    expect(cells[0]).not.toContain("formatted");
    expect(cells[3]).not.toContain("—");
  });
});

describe("DataTable sorting", () => {
  it("cycles a header through ascending, descending and no sort", async () => {
    const user = userEvent.setup();
    const onSortModelChange = vi.fn();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        onSortModelChange={onSortModelChange}
      />,
    );
    expect(header("Name").getAttribute("aria-sort")).toBe("none");

    await user.click(title("Name"));
    expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    expectNames(["apple", "Banana", "cherry", "date"]);
    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "name", sort: "asc" },
    ]);

    await user.click(title("Name"));
    expect(header("Name").getAttribute("aria-sort")).toBe("descending");
    expectNames(["date", "cherry", "Banana", "apple"]);
    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "name", sort: "desc" },
    ]);

    await user.click(title("Name"));
    expect(header("Name").getAttribute("aria-sort")).toBe("none");
    expectNames(GIVEN_ORDER);
    expect(onSortModelChange).toHaveBeenLastCalledWith([]);
  });

  it.each([
    {
      field: "age",
      sort: "asc",
      names: ["apple", "Banana", "cherry", "date"],
    },
    {
      field: "age",
      sort: "desc",
      names: ["date", "cherry", "Banana", "apple"],
    },
    {
      field: "joined",
      sort: "asc",
      names: ["apple", "date", "cherry", "Banana"],
    },
    {
      field: "joined",
      sort: "desc",
      names: ["Banana", "cherry", "date", "apple"],
    },
  ] as const)(
    "sorts $field $sort by value, with empty values first only when ascending",
    ({ field, sort, names }) => {
      render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          sortModel={[{ field, sort }]}
        />,
      );

      expectNames(names);
    },
  );

  it("sorts by the value, not the formatted text", () => {
    const words: Record<number, string> = {
      2: "two",
      10: "ten",
      33: "thirty-three",
    };
    render(
      <DataTable
        label="People"
        rows={AGED}
        columns={[
          { field: "name" },
          {
            field: "age",
            valueFormatter: (value: unknown) => words[Number(value)] ?? "",
          },
        ]}
        sortModel={[{ field: "age", sort: "asc" }]}
      />,
    );

    expectNames(["Banana", "cherry", "date"]);
  });

  it("gives an unsortable column no button and no aria-sort", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={[{ field: "name", sortable: false }]}
        disableColumnMenu
      />,
    );

    expect(within(header("name")).queryByRole("button")).toBeNull();
    expect(header("name").hasAttribute("aria-sort")).toBe(false);
  });

  it("keeps a controlled sort until the prop changes", async () => {
    const user = userEvent.setup();
    const onSortModelChange = vi.fn<(model: SortModel) => void>();
    const { rerender } = render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        sortModel={[{ field: "name", sort: "asc" }]}
        onSortModelChange={onSortModelChange}
      />,
    );

    await user.click(title("Name"));
    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "name", sort: "desc" },
    ]);
    expectNames(["apple", "Banana", "cherry", "date"]);

    rerender(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        sortModel={[]}
        onSortModelChange={onSortModelChange}
      />,
    );
    await user.click(title("Name"));
    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "name", sort: "asc" },
    ]);
    expectNames(GIVEN_ORDER);
  });
});

describe("DataTable toolbar", () => {
  it("searches the shown text of each cell without case", async () => {
    const user = userEvent.setup();
    const onFilterModelChange = vi.fn<(model: FilterModel) => void>();
    render(
      <DataTable
        label="People"
        rows={AGED}
        columns={[
          { field: "name" },
          {
            field: "age",
            valueFormatter: (value: unknown) =>
              value === 10 ? "ten years" : "other",
          },
        ]}
        showToolbar
        onFilterModelChange={onFilterModelChange}
      />,
    );

    await user.type(searchbox(), "BAN");
    await waitFor(() => expectNames(["Banana"]));
    expect(onFilterModelChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ quickFilterValues: ["BAN"] }),
    );

    await user.clear(searchbox());
    await user.type(searchbox(), "TEN Y");
    await waitFor(() => expectNames(["cherry"]));

    await user.clear(searchbox());
    await user.type(searchbox(), "10");
    expect(await screen.findByText(ROWS_LABELS.noResults, SHOWN)).toBeDefined();
    expect(screen.queryByText(ROWS_LABELS.noRows)).toBeNull();
  });

  it("goes back to the first page on a search", async () => {
    const user = userEvent.setup();
    const onFilterModelChange = vi.fn<(model: FilterModel) => void>();
    render(
      <DataTable
        label="People"
        rows={MANY}
        columns={COLUMNS}
        showToolbar
        onFilterModelChange={onFilterModelChange}
      />,
    );
    await user.click(nextPage());
    expect(screen.getByText(range(26, 30, 30), SHOWN)).toBeDefined();

    await user.type(searchbox(), "row");
    await waitFor(() =>
      expect(onFilterModelChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ quickFilterValues: ["row"] }),
      ),
    );

    expect(screen.getByText(range(1, 25, 30), SHOWN)).toBeDefined();
  });

  it("keeps a controlled search text until the prop changes", async () => {
    const onFilterModelChange = vi.fn<(model: FilterModel) => void>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        showToolbar
        filterModel={search("ban")}
        onFilterModelChange={onFilterModelChange}
      />,
    );
    expectNames(["Banana"]);

    await userEvent.setup().type(searchbox(), "x");

    await waitFor(() =>
      expect(onFilterModelChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ quickFilterValues: ["banx"] }),
      ),
    );
    expectNames(["Banana"]);
  });

  it("hides an unticked column and leaves it out of the search", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={[
          { field: "name", headerName: "Name", hideable: false },
          { field: "age", headerName: "Age" },
          { field: "joined" },
        ]}
        showToolbar
      />,
    );

    await user.click(button(PANELS_LABELS.columns));
    await waitFor(() => expect(columnToggle("Age")).not.toBeNull());
    expect(columnToggle("joined")).not.toBeNull();
    const fixed = columnToggle("Name");
    expect(fixed == null || isDisabled(fixed)).toBe(true);
    const age = columnToggle("Age");
    if (!age) throw new Error("no toggle for Age");
    await user.click(age);
    await user.keyboard("{Escape}");

    expect(
      within(grid()).queryByRole("columnheader", { name: /^Age\b/ }),
    ).toBeNull();
    expect(within(grid()).getAllByRole("gridcell")).toHaveLength(8);

    await user.type(searchbox(), "33");
    expect(await screen.findByText(ROWS_LABELS.noResults, SHOWN)).toBeDefined();
  });
});

describe("DataTable pages", () => {
  it("shows 25 rows a page and moves between pages", async () => {
    const user = userEvent.setup();
    const onPaginationModelChange = vi.fn<(model: PaginationModel) => void>();
    render(
      <DataTable
        label="People"
        rows={MANY}
        columns={COLUMNS}
        onPaginationModelChange={onPaginationModelChange}
      />,
    );
    expect(screen.getByText(range(1, 25, 30))).toBeDefined();
    expect(bodyRows()).toHaveLength(25);
    expect(isDisabled(previousPage())).toBe(true);
    expect(isDisabled(nextPage())).toBe(false);

    await user.click(nextPage());

    expect(screen.getByText(range(26, 30, 30), SHOWN)).toBeDefined();
    expect(bodyRows()).toHaveLength(5);
    expect(isDisabled(previousPage())).toBe(false);
    expect(isDisabled(nextPage())).toBe(true);
    expect(onPaginationModelChange).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 25,
    });

    await user.click(previousPage());
    expect(screen.getByText(range(1, 25, 30), SHOWN)).toBeDefined();
  });

  it.each([
    {
      pageSizeOptions: undefined,
      sizes: ["10", "25", "50", "100"],
      size: 10,
    },
    { pageSizeOptions: [5, 25], sizes: ["5", "25"], size: 5 },
  ])(
    "offers the page sizes $sizes and uses the chosen one",
    async ({ pageSizeOptions, sizes, size }) => {
      const user = userEvent.setup();
      const onPaginationModelChange = vi.fn<(model: PaginationModel) => void>();
      render(
        <DataTable
          label="People"
          rows={MANY}
          columns={COLUMNS}
          pageSizeOptions={pageSizeOptions}
          onPaginationModelChange={onPaginationModelChange}
        />,
      );

      const menu = await openPageSizes(user);
      expect(menu.sizes).toHaveLength(sizes.length);
      expect(menu.sizes).toEqual(expect.arrayContaining(sizes));
      await menu.choose(String(size));

      expect(screen.getByText(range(1, size, 30), SHOWN)).toBeDefined();
      expect(bodyRows()).toHaveLength(size);
      expect(onPaginationModelChange).toHaveBeenLastCalledWith({
        page: 0,
        pageSize: size,
      });
    },
  );

  it("goes back to the first page on a new sort", async () => {
    const user = userEvent.setup();
    render(<DataTable label="People" rows={MANY} columns={COLUMNS} />);
    await user.click(nextPage());

    await user.click(title("Name"));

    expect(screen.getByText(range(1, 25, 30))).toBeDefined();
  });

  it("keeps a controlled page until the prop changes", async () => {
    const onPaginationModelChange = vi.fn<(model: PaginationModel) => void>();
    render(
      <DataTable
        label="People"
        rows={MANY}
        columns={COLUMNS}
        paginationModel={{ page: 1, pageSize: 10 }}
        onPaginationModelChange={onPaginationModelChange}
      />,
    );
    expect(screen.getByText(range(11, 20, 30))).toBeDefined();

    await userEvent.setup().click(nextPage());

    expect(onPaginationModelChange).toHaveBeenLastCalledWith({
      page: 2,
      pageSize: 10,
    });
    expect(screen.getByText(range(11, 20, 30))).toBeDefined();
  });

  // T4.2: 0 rows fits the smallest page size, so the footer shows only the count.
  it("shows the empty state without rows", () => {
    render(<DataTable label="People" rows={[]} columns={COLUMNS} />);

    expect(screen.getByText(ROWS_LABELS.noRows, SHOWN)).toBeDefined();
    expect(screen.getByText(SHELL_LABELS.totalRows(0))).toBeDefined();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.previousPage }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeNull();
  });

  it("is busy and shows no empty text while loading without rows", () => {
    render(<DataTable label="People" rows={[]} columns={COLUMNS} loading />);

    expect(grid().getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByText(ROWS_LABELS.noRows)).toBeNull();
  });

  it("has no footer with hideFooter", () => {
    render(
      <DataTable label="People" rows={PEOPLE} columns={COLUMNS} hideFooter />,
    );

    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.previousPage }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
    ).toBeNull();
    expect(screen.queryByLabelText(SHELL_LABELS.rowsPerPage)).toBeNull();
  });
});

describe("DataTable selection", () => {
  it.each([
    { title: "row.id", getRowId: undefined, id: 1 },
    {
      title: "getRowId",
      getRowId: (row: Person) => `p-${row.name}`,
      id: "p-cherry",
    },
  ])("selects and clears a row by $title", async ({ getRowId, id }) => {
    const user = userEvent.setup();
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        getRowId={getRowId}
        checkboxSelection
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );

    await user.click(rowBox(0));
    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith({
      type: "include",
      ids: new Set([id]),
    });
    expect(checkedState(rowBox(0))).toBe("true");
    expect(checkedState(headerBox())).toBe("mixed");

    await user.click(rowBox(0));
    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include());
    expect(checkedState(rowBox(0))).toBe("false");
  });

  it("selects only the current page from the header and keeps it across pages", async () => {
    const user = userEvent.setup();
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    render(
      <DataTable
        label="People"
        rows={MANY}
        columns={COLUMNS}
        checkboxSelection
        checkboxSelectionVisibleOnly
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    const lastModel = () => onRowSelectionModelChange.mock.lastCall?.[0];
    const lastIds = () => [...(lastModel()?.ids ?? [])];

    await user.click(headerBox());
    expect(lastModel()?.type).toBe("include");
    expect(lastIds()).toHaveLength(25);
    expect(lastIds()).toContain(1);
    expect(lastIds()).toContain(25);
    expect(lastIds()).not.toContain(26);
    expect(checkedState(headerBox())).toBe("true");

    await user.click(nextPage());
    expect(checkedState(headerBox())).toBe("false");
    await user.click(headerBox());
    expect(lastIds()).toHaveLength(30);
    expect(lastIds()).toContain(1);
    expect(lastIds()).toContain(30);

    await user.click(previousPage());
    expect(checkedState(rowBox(0))).toBe("true");
  });

  it("keeps a controlled selection until the prop changes", async () => {
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        checkboxSelection
        rowSelectionModel={include(3)}
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    expect(checkedState(rowBox(2))).toBe("true");
    expect(checkedState(rowBox(0))).toBe("false");

    await userEvent.setup().click(rowBox(0));

    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include(1, 3));
    expect(checkedState(rowBox(0))).toBe("false");
  });

  it("drops the id of a removed row from the selection", async () => {
    const user = userEvent.setup();
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    const { rerender } = render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        checkboxSelection
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    await user.click(rowBox(0));
    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include(1));

    rerender(
      <DataTable
        label="People"
        rows={PEOPLE.slice(1)}
        columns={COLUMNS}
        checkboxSelection
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    await user.click(rowBox(0));

    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include(2));
  });

  it("leaves the id of a missing row out of a controlled selection", async () => {
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE.slice(1)}
        columns={COLUMNS}
        checkboxSelection
        rowSelectionModel={include(1)}
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );

    await userEvent.setup().click(rowBox(0));

    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include(2));
  });

  it("keeps a selected row that the search hides with keepNonExistentRowsSelected", async () => {
    const user = userEvent.setup();
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        showToolbar
        checkboxSelection
        keepNonExistentRowsSelected
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    await user.click(rowBox(0));

    await user.type(searchbox(), "date");
    // The first cell of a row holds its checkbox here, so read the text of the whole row.
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(bodyRow(0).textContent).toContain("date");
    await user.click(rowBox(0));

    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include(1, 4));
  });

  it("keeps the ids of other pages in server mode with keepNonExistentRowsSelected", async () => {
    const user = userEvent.setup();
    const onRowSelectionModelChange =
      vi.fn<(model: RowSelectionModel) => void>();
    const { rerender } = render(
      <DataTable
        label="People"
        paginationMode="server"
        rows={PEOPLE.slice(0, 2)}
        rowCount={4}
        columns={COLUMNS}
        checkboxSelection
        keepNonExistentRowsSelected
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    await user.click(rowBox(0));

    rerender(
      <DataTable
        label="People"
        paginationMode="server"
        rows={PEOPLE.slice(2)}
        rowCount={4}
        columns={COLUMNS}
        checkboxSelection
        keepNonExistentRowsSelected
        onRowSelectionModelChange={onRowSelectionModelChange}
      />,
    );
    await user.click(rowBox(0));

    expect(onRowSelectionModelChange).toHaveBeenLastCalledWith(include(1, 3));
  });
});

describe("DataTable row click", () => {
  it("runs onRowClick with the row on a click and on Enter", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn<(params: RowClickParams<Person>) => void>();
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        apiRef={apiRef}
        onRowClick={onRowClick}
      />,
    );

    await user.click(within(bodyRow(0)).getByText("cherry"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.lastCall?.[0].row).toBe(PEOPLE[0]);

    act(() => apiRef.current?.setCellFocus(3, "name"));
    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick.mock.lastCall?.[0].row).toBe(PEOPLE[2]);
  });

  it("does not run onRowClick from a checkbox", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        checkboxSelection
        onRowClick={onRowClick}
      />,
    );

    await user.click(rowBox(0));
    await user.keyboard("{Enter}");
    await user.click(headerBox());

    expect(onRowClick).not.toHaveBeenCalled();
  });
});

describe("DataTable server mode", () => {
  it("shows the given rows and takes the total from rowCount", async () => {
    const onPaginationModelChange = vi.fn<(model: PaginationModel) => void>();
    const rows = MANY.slice(0, 10).reverse();
    render(
      <DataTable
        label="People"
        paginationMode="server"
        sortingMode="server"
        filterMode="server"
        rows={rows}
        rowCount={100}
        columns={COLUMNS}
        sortModel={[{ field: "name", sort: "asc" }]}
        filterModel={search("no such row")}
        paginationModel={{ page: 1, pageSize: 10 }}
        onPaginationModelChange={onPaginationModelChange}
      />,
    );
    expectNames(rows.map((row) => row.name));
    expect(screen.getByText(range(11, 20, 100))).toBeDefined();

    await userEvent.setup().click(nextPage());

    expect(onPaginationModelChange).toHaveBeenLastCalledWith({
      page: 2,
      pageSize: 10,
    });
  });

  it("reports sort and search changes without changing the rows", async () => {
    const user = userEvent.setup();
    const onSortModelChange = vi.fn<(model: SortModel) => void>();
    const onFilterModelChange = vi.fn<(model: FilterModel) => void>();
    render(
      <DataTable
        label="People"
        paginationMode="server"
        sortingMode="server"
        filterMode="server"
        rows={PEOPLE}
        rowCount={4}
        columns={COLUMNS}
        showToolbar
        onSortModelChange={onSortModelChange}
        onFilterModelChange={onFilterModelChange}
      />,
    );

    await user.click(title("Name"));
    await user.type(searchbox(), "ban");

    expect(onSortModelChange).toHaveBeenLastCalledWith([
      { field: "name", sort: "asc" },
    ]);
    await waitFor(() =>
      expect(onFilterModelChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ quickFilterValues: ["ban"] }),
      ),
    );
    expectNames(GIVEN_ORDER);
  });
});

describe("DataTable row click from a control that renderCell returns", () => {
  const renderControls = () => {
    const onRowClick = vi.fn<(params: RowClickParams<Person>) => void>();
    const onArchive = vi.fn();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={[
          { field: "name", headerName: "Name" },
          {
            field: "actions",
            renderCell: () => (
              <Menu trigger={<Button>Actions</Button>}>
                <MenuItem onClick={onArchive}>Archive</MenuItem>
              </Menu>
            ),
          },
          {
            field: "active",
            renderCell: (params) => (
              <Switch aria-label={`Active ${params.row.name}`} />
            ),
          },
        ]}
        onRowClick={onRowClick}
      />,
    );
    return { onRowClick, onArchive, user: userEvent.setup() };
  };

  it("runs onRowClick from plain cell text", async () => {
    const { onRowClick, user } = renderControls();

    await user.click(within(bodyRow(0)).getByText("cherry"));

    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.lastCall?.[0].row).toBe(PEOPLE[0]);
  });

  it("does not run onRowClick from a menu item in a portal", async () => {
    const { onRowClick, onArchive, user } = renderControls();
    await user.click(
      within(bodyRow(0)).getByRole("button", { name: "Actions" }),
    );

    await user.click(await screen.findByRole("menuitem", { name: "Archive" }));

    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("does not run onRowClick from a switch", async () => {
    const { onRowClick, user } = renderControls();
    const toggle = within(bodyRow(0)).getByRole("switch", {
      name: "Active cherry",
    });

    await user.click(toggle);

    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(onRowClick).not.toHaveBeenCalled();
  });
});
