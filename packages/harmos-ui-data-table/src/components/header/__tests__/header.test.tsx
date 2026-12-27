import { createRef } from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { type AggregationFunction } from "../../../features/aggregation/types";
import { type ColumnGroup } from "../../../features/columns/types";
import { type ComputedColumn } from "../../../features/computed-columns/types";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Person = { id: number; name: string; age: number; city: string };

const ROWS: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", age: 10, city: "Oslo" },
  { id: 2, name: "apple", age: 33, city: "Cebu" },
  { id: 3, name: "banana", age: 2, city: "Lima" },
];

const GIVEN_ORDER = ["cherry", "apple", "banana"];

const NAME: DataTableColumn<Person> = { field: "name", headerName: "Name" };
const AGE: DataTableColumn<Person> = {
  field: "age",
  headerName: "Age",
  type: "number",
};
const CITY: DataTableColumn<Person> = { field: "city", headerName: "City" };
const COLUMNS = [NAME, AGE, CITY];

const FUNCTIONS: Readonly<Record<string, AggregationFunction<Person>>> = {
  total: { label: "Total", apply: ({ values }) => values.length },
  highest: { label: "Highest", apply: ({ values }) => values.length },
};

const DOUBLE: ComputedColumn = {
  field: "double",
  headerName: "Double",
  formula: "=age * 2",
  type: "number",
};

const PERSON_GROUP: ColumnGroup = {
  groupId: "person",
  headerName: "Person",
  children: [{ field: "name" }, { field: "age" }],
};

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      rows={ROWS}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("the table gave no api");
    return apiRef.current;
  };
  return { user, api };
}

const grid = () => screen.getByRole("grid", { name: "People" });

const titleStart = (title: string) => new RegExp(`^${title}\\b`);

const header = (title: string) =>
  screen.getByRole("columnheader", { name: titleStart(title) });

const queryHeader = (title: string) =>
  screen.queryByRole("columnheader", { name: titleStart(title) });

/** The text of the first cell of each row of data, from the top. */
function firstCells() {
  const texts: Array<string> = [];
  for (const row of within(grid()).getAllByRole("row")) {
    const [cell] = within(row).queryAllByRole("gridcell");
    if (cell !== undefined) texts.push(cell.textContent ?? "");
  }
  return texts;
}

const menuButton = (title: string) =>
  screen.getByRole("button", { name: HEADER_LABELS.columnMenu(title) });

async function openMenu(user: UserEvent, title: string) {
  await user.click(menuButton(title));
  return screen.findByRole("menu");
}

const menuItem = (name: string) => screen.getByRole("menuitem", { name });

const menuClosed = () =>
  waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

/** Opens the menu of a column, clicks one item and waits for the menu to close. */
async function choose(user: UserEvent, title: string, item: string) {
  await openMenu(user, title);
  await user.click(menuItem(item));
  await menuClosed();
}

/** A choice in a list, whatever kind of list it is. */
const queryChoice = (name: string) =>
  screen.queryByRole("option", { name }) ??
  screen.queryByRole("menuitemradio", { name }) ??
  screen.queryByRole("menuitem", { name });

async function pickChoice(user: UserEvent, name: string) {
  const choice = await waitFor(() => {
    const element = queryChoice(name);
    if (element == null) throw new Error(`no choice "${name}"`);
    return element;
  });
  await user.click(choice);
}

async function openAggregation(user: UserEvent, title: string) {
  const menu = await openMenu(user, title);
  const name = new RegExp(HEADER_LABELS.aggregation);
  const control =
    within(menu).queryByRole("menuitem", { name }) ??
    within(menu).getByRole("combobox", { name });
  await user.click(control);
}

const queryFilterField = (title: string) => {
  const name = HEADER_LABELS.headerFilter(title);
  return (
    screen.queryByRole("textbox", { name }) ??
    screen.queryByRole("spinbutton", { name }) ??
    screen.queryByRole("searchbox", { name })
  );
};

const filterField = (title: string) => {
  const field = queryFilterField(title);
  if (field == null) throw new Error(`no header filter for ${title}`);
  return field;
};

const queryResizeHandle = (title: string) => {
  const name = HEADER_LABELS.resizeColumn(title);
  return (
    screen.queryByRole("separator", { name }) ??
    screen.queryByRole("slider", { name }) ??
    screen.queryByRole("button", { name })
  );
};

describe("column titles", () => {
  it("shows the field as the title of a column without a header name", () => {
    renderTable({ columns: [{ field: "city" }] });

    expect(header("city")).toBeTruthy();
  });

  it("draws the title with `renderHeader` in place of the header name", () => {
    renderTable({
      columns: [
        { ...NAME, renderHeader: ({ field }) => <span>Own {field}</span> },
      ],
    });

    expect(screen.getByRole("columnheader", { name: /Own name/ })).toBeTruthy();
  });

  it.each(["table", "cards"] as const)(
    "writes the titles in bold, in the size of the rows, in the %s layout",
    (layout) => {
      renderTable({ layout });

      const { classList } = header("Name");
      expect(classList.contains("text-sm")).toBe(true);
      expect(classList.contains("font-bold")).toBe(true);
      expect(classList.contains("text-xs")).toBe(false);
      expect(classList.contains("font-(weight:--label-weight)")).toBe(false);
    },
  );

  it("makes room for the name of an aggregation below the title", () => {
    renderTable({
      aggregationFunctions: FUNCTIONS,
      initialState: { aggregation: { model: { age: "total" } } },
    });

    const stack = within(header("Age")).getByText("Total").parentElement;
    const line = stack?.firstElementChild;

    expect(line?.textContent).toContain("Age");
    expect(stack?.classList.contains("gap-0.5")).toBe(true);
    expect(line?.classList.contains("not-last:leading-4")).toBe(true);
  });

  it("sorts after a click on the title and says so on the column", async () => {
    const { user } = renderTable();

    await user.click(within(header("Name")).getByText("Name"));

    expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    expect(firstCells()).toEqual(["apple", "banana", "cherry"]);
  });

  it("shows the description of a column in a tooltip", async () => {
    const { user } = renderTable({
      columns: [NAME, { ...AGE, description: "Age in full years" }],
    });

    await user.hover(within(header("Age")).getByText("Age"));

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.textContent).toBe("Age in full years");
  });
});

describe("column menu", () => {
  it("offers each action of a column with the default options", async () => {
    const { user } = renderTable();

    await openMenu(user, "Name");

    for (const name of [
      HEADER_LABELS.sortAscending,
      HEADER_LABELS.sortDescending,
      HEADER_LABELS.pinToStart,
      HEADER_LABELS.pinToEnd,
      HEADER_LABELS.filterColumn,
      HEADER_LABELS.hideColumn,
      HEADER_LABELS.manageColumns,
      HEADER_LABELS.autosizeColumn,
      HEADER_LABELS.groupBy("Name"),
      HEADER_LABELS.addComputedColumn,
    ]) {
      expect(menuItem(name)).toBeTruthy();
    }
    expect(screen.getByText(HEADER_LABELS.aggregation)).toBeTruthy();
  });

  it("sorts ascending, sorts descending and removes the sort", async () => {
    const { user } = renderTable();

    await choose(user, "Name", HEADER_LABELS.sortAscending);
    expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    expect(firstCells()).toEqual(["apple", "banana", "cherry"]);

    await choose(user, "Name", HEADER_LABELS.sortDescending);
    expect(header("Name").getAttribute("aria-sort")).toBe("descending");
    expect(firstCells()).toEqual(["cherry", "banana", "apple"]);

    await choose(user, "Name", HEADER_LABELS.unsort);
    expect(firstCells()).toEqual(GIVEN_ORDER);
  });

  it("pins a column to the start or the end and unpins it", async () => {
    const { user } = renderTable();
    const place = (title: string) =>
      header(title).getAttribute("aria-colindex");

    await choose(user, "City", HEADER_LABELS.pinToStart);
    expect(place("City")).toBe("1");

    await choose(user, "City", HEADER_LABELS.unpin);
    expect(place("City")).toBe("3");

    await choose(user, "Name", HEADER_LABELS.pinToEnd);
    expect(place("Name")).toBe("3");
  });

  it("opens the filter panel with a rule for the column", async () => {
    const { user, api } = renderTable();

    await choose(user, "City", HEADER_LABELS.filterColumn);

    expect(api().getState().openPanel).toBe("filters");
    expect(
      api()
        .getFilterModel()
        .items.map((item) => item.field),
    ).toEqual(["city"]);
  });

  it("hides the column", async () => {
    const { user } = renderTable();

    await choose(user, "Age", HEADER_LABELS.hideColumn);

    expect(queryHeader("Age")).toBeNull();
    expect(header("Name")).toBeTruthy();
  });

  it("opens the columns panel", async () => {
    const { user, api } = renderTable();

    await choose(user, "Name", HEADER_LABELS.manageColumns);

    expect(api().getState().openPanel).toBe("columns");
  });

  it("closes after a person chooses to autosize the column", async () => {
    const { user } = renderTable();

    await choose(user, "Name", HEADER_LABELS.autosizeColumn);

    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("groups the rows by the column and stops grouping", async () => {
    const { user, api } = renderTable();

    await choose(user, "City", HEADER_LABELS.groupBy("City"));
    expect(api().getRowGroupingModel()).toEqual(["city"]);
    expect(screen.getByRole("treegrid", { name: "People" })).toBeTruthy();

    // The grouping column has the same title, so the field names the menu.
    act(() => api().showColumnMenu("city"));
    await screen.findByRole("menu");
    await user.click(menuItem(HEADER_LABELS.stopGroupingBy("City")));
    await menuClosed();
    expect(api().getRowGroupingModel()).toEqual([]);
    expect(grid()).toBeTruthy();
  });

  it("sets an aggregation, names it in the title and removes it", async () => {
    const { user, api } = renderTable({ aggregationFunctions: FUNCTIONS });

    await openAggregation(user, "Age");
    await pickChoice(user, "Total");
    await waitFor(() =>
      expect(api().getAggregationModel()).toEqual({ age: "total" }),
    );
    // A list of choices can stay open after a pick.
    act(() => api().hideColumnMenu());
    await menuClosed();
    expect(within(header("Age")).getByText("Total")).toBeTruthy();

    await openAggregation(user, "Age");
    await pickChoice(user, HEADER_LABELS.noAggregation);
    await waitFor(() => expect(api().getAggregationModel()).toEqual({}));
  });

  it("offers only the aggregation functions that the column allows", async () => {
    const { user } = renderTable({
      aggregationFunctions: FUNCTIONS,
      columns: [NAME, { ...AGE, availableAggregationFunctions: ["total"] }],
    });

    await openAggregation(user, "Age");

    await waitFor(() => expect(queryChoice("Total")).not.toBeNull());
    expect(queryChoice("Highest")).toBeNull();
  });

  it("opens the editor of a new computed column behind the column", async () => {
    const { user, api } = renderTable();

    await choose(user, "Name", HEADER_LABELS.addComputedColumn);

    expect(api().getState().computedColumnEditor).toEqual({
      field: null,
      columnIndex: 1,
    });
  });

  it("opens the editor of a computed column", async () => {
    const { user, api } = renderTable({
      initialState: { computedColumns: { model: [DOUBLE] } },
    });

    await choose(user, "Double", HEADER_LABELS.editComputedColumn);

    expect(api().getState().computedColumnEditor?.field).toBe("double");
  });

  it("deletes a computed column", async () => {
    const { user, api } = renderTable({
      initialState: { computedColumns: { model: [DOUBLE] } },
    });

    await choose(user, "Double", HEADER_LABELS.deleteComputedColumn);

    expect(queryHeader("Double")).toBeNull();
    expect(api().getComputedColumns()).toEqual([]);
  });

  it("offers no delete for a locked computed column", async () => {
    const { user } = renderTable({
      initialState: {
        computedColumns: { model: [{ ...DOUBLE, editable: false }] },
      },
    });

    await openMenu(user, "Double");

    expect(screen.queryByText(HEADER_LABELS.deleteComputedColumn)).toBeNull();
  });

  it("offers no edit and no delete for a column of the app", async () => {
    const { user } = renderTable();

    await openMenu(user, "Name");

    expect(screen.queryByText(HEADER_LABELS.editComputedColumn)).toBeNull();
    expect(screen.queryByText(HEADER_LABELS.deleteComputedColumn)).toBeNull();
  });

  const GATED = [
    HEADER_LABELS.sortAscending,
    HEADER_LABELS.sortDescending,
    HEADER_LABELS.pinToStart,
    HEADER_LABELS.pinToEnd,
    HEADER_LABELS.filterColumn,
    HEADER_LABELS.hideColumn,
    HEADER_LABELS.groupBy("Name"),
    HEADER_LABELS.aggregation,
  ];

  it.each<{
    source: string;
    props: Partial<DataTableProps<Person>>;
    gone: ReadonlyArray<string>;
  }>([
    {
      source: "the options of the column",
      props: {
        columns: [
          {
            ...NAME,
            sortable: false,
            pinnable: false,
            filterable: false,
            hideable: false,
            groupable: false,
            aggregable: false,
          },
          AGE,
        ],
      },
      gone: GATED,
    },
    {
      source: "the props of the table",
      props: {
        disableColumnSorting: true,
        disableColumnPinning: true,
        disableColumnFilter: true,
        disableColumnSelector: true,
        disableRowGrouping: true,
        disableAggregation: true,
        disableComputedColumns: true,
      },
      gone: [
        ...GATED.filter((name) => name !== HEADER_LABELS.hideColumn),
        HEADER_LABELS.manageColumns,
        HEADER_LABELS.addComputedColumn,
      ],
    },
  ])(
    "leaves out the actions that $source turn off",
    async ({ props, gone }) => {
      const { user } = renderTable(props);

      const menu = await openMenu(user, "Name");

      for (const name of gone) {
        expect(within(menu).queryByText(name)).toBeNull();
      }
      expect(menuItem(HEADER_LABELS.autosizeColumn)).toBeTruthy();
    },
  );

  it("has no menu button on a column with `disableColumnMenu`", () => {
    renderTable({ columns: [{ ...NAME, disableColumnMenu: true }, AGE] });

    expect(
      screen.queryByRole("button", {
        name: HEADER_LABELS.columnMenu("Name"),
      }),
    ).toBeNull();
    expect(menuButton("Age")).toBeTruthy();
  });

  it("has no menu button at all with `disableColumnMenu` on the table", () => {
    renderTable({ disableColumnMenu: true });

    expect(header("Name")).toBeTruthy();
    for (const title of ["Name", "Age", "City"]) {
      expect(
        screen.queryByRole("button", {
          name: HEADER_LABELS.columnMenu(title),
        }),
      ).toBeNull();
    }
  });

  it.each([
    { keys: "{Control>}{Enter}{/Control}", name: "Ctrl+Enter" },
    { keys: "{Meta>}{Enter}{/Meta}", name: "Cmd+Enter" },
  ])("opens with $name on a title and does not sort", async ({ keys }) => {
    const { user, api } = renderTable();
    act(() => api().setColumnHeaderFocus("name"));

    await user.keyboard(keys);

    expect(await screen.findByRole("menu")).toBeTruthy();
    expect(api().getSortModel()).toEqual([]);
  });

  it("closes with Escape and gives the focus back to the title", async () => {
    const { user, api } = renderTable();
    act(() => api().setColumnHeaderFocus("name"));
    await user.keyboard("{Control>}{Enter}{/Control}");
    await screen.findByRole("menu");

    await user.keyboard("{Escape}");

    await menuClosed();
    await waitFor(() =>
      expect(header("Name").contains(document.activeElement)).toBe(true),
    );
  });

  it("opens and closes through the methods of the table", async () => {
    const { api } = renderTable();

    act(() => api().showColumnMenu("age"));
    expect(await screen.findByRole("menu")).toBeTruthy();

    act(() => api().hideColumnMenu());
    await menuClosed();
  });

  it("shows the menu of the app from `slots.columnMenu`", async () => {
    function OwnMenu({ field }: { field: string }) {
      return <p>Own menu of {field}</p>;
    }
    const { api } = renderTable({ slots: { columnMenu: OwnMenu } });

    act(() => api().showColumnMenu("name"));

    expect(await screen.findByText("Own menu of name")).toBeTruthy();
  });
});

describe("active filters", () => {
  it.each([1, 2])("shows the number of filters in the title: %i", (count) => {
    const items = [
      { id: 1, field: "name", operator: "contains", value: "a" },
      { id: 2, field: "name", operator: "contains", value: "n" },
    ].slice(0, count);
    renderTable({ initialState: { filter: { filterModel: { items } } } });
    const name = HEADER_LABELS.activeFilters(count);

    expect(within(header("Name")).getByRole("button", { name })).toBeTruthy();
    expect(screen.getAllByRole("button", { name })).toHaveLength(1);
  });

  it("takes the number away with the last filter", () => {
    const { api } = renderTable();
    const name = HEADER_LABELS.activeFilters(1);
    act(() =>
      api().setFilterModel({
        items: [{ field: "name", operator: "contains", value: "a" }],
      }),
    );
    expect(screen.getByRole("button", { name })).toBeTruthy();

    act(() => api().setFilterModel({ items: [] }));

    expect(screen.queryByRole("button", { name })).toBeNull();
  });
});

describe("header filters", () => {
  it("adds no fields without `headerFilters`", () => {
    renderTable();

    expect(header("Name")).toBeTruthy();
    expect(queryFilterField("Name")).toBeNull();
  });

  it("filters a text column while a person types", async () => {
    const { user, api } = renderTable({ headerFilters: true });

    await user.type(filterField("Name"), "an");

    await waitFor(() => expect(firstCells()).toEqual(["banana"]));
    expect(api().getFilterModel().items).toEqual([
      expect.objectContaining({
        field: "name",
        operator: "contains",
        value: "an",
      }),
    ]);
  });

  it("filters a number column with the field under its title", async () => {
    const { user } = renderTable({ headerFilters: true });

    await user.type(filterField("Age"), "10");

    await waitFor(() => expect(firstCells()).toEqual(["cherry"]));
  });

  it("filters with the operator that a person picks", async () => {
    const { user } = renderTable({ headerFilters: true });

    await user.click(
      screen.getByRole("button", {
        name: HEADER_LABELS.headerFilterOperator("Name"),
      }),
    );
    await pickChoice(user, PANELS_LABELS.operators.startsWith);
    await user.type(filterField("Name"), "a");

    await waitFor(() => expect(firstCells()).toEqual(["apple"]));
  });

  it("opens the operators with Ctrl+Enter on the field under a title", async () => {
    const { user, api } = renderTable({ headerFilters: true });
    act(() => api().setColumnHeaderFocus("name"));
    await user.keyboard("{ArrowDown}");

    await user.keyboard("{Control>}{Enter}{/Control}");

    await waitFor(() =>
      expect(queryChoice(PANELS_LABELS.operators.startsWith)).not.toBeNull(),
    );
  });

  it("shows a filter that the app sets", async () => {
    const { api } = renderTable({ headerFilters: true });

    act(() =>
      api().setFilterModel({
        items: [{ field: "name", operator: "contains", value: "app" }],
      }),
    );

    await waitFor(() =>
      expect(filterField("Name")).toHaveProperty("value", "app"),
    );
  });

  it("clears the filter of one column", async () => {
    const { user } = renderTable({
      headerFilters: true,
      initialState: {
        filter: {
          filterModel: {
            items: [{ field: "name", operator: "contains", value: "an" }],
          },
        },
      },
    });
    const name = HEADER_LABELS.clearHeaderFilter("Name");

    const button = screen.queryByRole("button", { name });
    if (button == null) {
      await user.click(
        screen.getByRole("button", {
          name: HEADER_LABELS.headerFilterOperator("Name"),
        }),
      );
      await pickChoice(user, name);
    } else {
      await user.click(button);
    }

    await waitFor(() => expect(firstCells()).toEqual(GIVEN_ORDER));
    expect(filterField("Name")).toHaveProperty("value", "");
  });

  it("gives no field to a column that a person cannot filter", () => {
    renderTable({
      headerFilters: true,
      columns: [NAME, { ...CITY, filterable: false }],
    });

    expect(filterField("Name")).toBeTruthy();
    expect(queryFilterField("City")).toBeNull();
  });

  it("keeps the fields with `disableColumnFilter`", () => {
    renderTable({ headerFilters: true, disableColumnFilter: true });

    expect(filterField("Name")).toBeTruthy();
  });

  it("uses `renderHeaderFilter` and leaves the cell empty for null", () => {
    renderTable({
      headerFilters: true,
      columns: [
        {
          ...NAME,
          renderHeaderFilter: () => <button type="button">Own</button>,
        },
        { ...CITY, renderHeaderFilter: () => null },
      ],
    });

    expect(screen.getByRole("button", { name: "Own" })).toBeTruthy();
    expect(queryFilterField("Name")).toBeNull();
    expect(queryFilterField("City")).toBeNull();
  });
});

describe("titles of column groups", () => {
  it("stands above its columns and counts as a row of titles", () => {
    renderTable({ columnGroupingModel: [PERSON_GROUP] });
    const group = header("Person");

    expect(group.getAttribute("aria-colspan")).toBe("2");
    expect(group.getAttribute("aria-colindex")).toBe("1");
    expect(group.closest('[role="row"]')?.getAttribute("aria-rowindex")).toBe(
      "1",
    );
    expect(
      header("Name").closest('[role="row"]')?.getAttribute("aria-rowindex"),
    ).toBe("2");
    expect(grid().getAttribute("aria-rowcount")).toBe("5");
  });

  it("puts an outer group above the inner one, named by id without a name", () => {
    renderTable({
      columnGroupingModel: [
        { groupId: "everyone", children: [PERSON_GROUP, { field: "city" }] },
      ],
    });
    const rowOf = (title: string) =>
      header(title).closest('[role="row"]')?.getAttribute("aria-rowindex");

    expect(header("everyone").getAttribute("aria-colspan")).toBe("3");
    expect(rowOf("everyone")).toBe("1");
    expect(rowOf("Person")).toBe("2");
    expect(rowOf("Name")).toBe("3");
  });

  it("draws the title with `renderHeaderGroup`", () => {
    renderTable({
      columnGroupingModel: [
        {
          ...PERSON_GROUP,
          renderHeaderGroup: ({ headerName, fields }) => (
            <span>
              {headerName} holds {fields.length}
            </span>
          ),
        },
      ],
    });

    expect(
      screen.getByRole("columnheader", { name: /Person holds 2/ }),
    ).toBeTruthy();
  });

  it("shows the description of a group in a tooltip", async () => {
    const { user } = renderTable({
      columnGroupingModel: [
        { ...PERSON_GROUP, description: "Who the person is" },
      ],
    });

    await user.hover(within(header("Person")).getByText("Person"));

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.textContent).toBe("Who the person is");
  });

  it("repeats over each part of a group that a pin splits", () => {
    renderTable({
      columnGroupingModel: [PERSON_GROUP],
      initialState: { pinnedColumns: { end: ["age"] } },
    });

    expect(
      screen.getAllByRole("columnheader", { name: titleStart("Person") }),
    ).toHaveLength(2);
  });

  it("goes away with its last shown column", () => {
    const { api } = renderTable({ columnGroupingModel: [PERSON_GROUP] });
    expect(header("Person")).toBeTruthy();

    act(() => api().setColumnVisibilityModel({ name: false, age: false }));

    expect(queryHeader("Person")).toBeNull();
  });

  it("takes the focus with the up arrow from a column title", async () => {
    const { user, api } = renderTable({
      columnGroupingModel: [PERSON_GROUP],
    });
    act(() => api().setColumnHeaderFocus("name"));

    await user.keyboard("{ArrowUp}");

    await waitFor(() =>
      expect(header("Person").contains(document.activeElement)).toBe(true),
    );
  });
});

describe("column move by keyboard", () => {
  it.each([
    { away: "ArrowRight", back: "ArrowLeft", position: 2 },
    { away: "End", back: "Home", position: 3 },
  ])(
    "moves a column with Alt and $away, then back, and announces both",
    async ({ away, back, position }) => {
      const onColumnOrderChange = vi.fn();
      const { user, api } = renderTable({ onColumnOrderChange });
      act(() => api().setColumnHeaderFocus("name"));
      const expectAnnounced = async (place: number) => {
        const text = HEADER_LABELS.columnMoved("Name", place, 3);
        const message = await screen.findByText(text);
        expect(message.closest('[aria-live="polite"]')).not.toBeNull();
        expect(header("Name").getAttribute("aria-colindex")).toBe(
          String(place),
        );
      };

      await user.keyboard(`{Alt>}{${away}}{/Alt}`);
      await expectAnnounced(position);
      expect(onColumnOrderChange).toHaveBeenCalledTimes(1);
      expect(onColumnOrderChange).toHaveBeenLastCalledWith({
        field: "name",
        oldIndex: 0,
        targetIndex: position - 1,
      });

      await user.keyboard(`{Alt>}{${back}}{/Alt}`);
      await expectAnnounced(1);
    },
  );

  it.each<{ option: string; props: Partial<DataTableProps<Person>> }>([
    {
      option: "disableColumnReorder",
      props: { disableColumnReorder: true },
    },
    {
      option: "disableReorder",
      props: { columns: [{ ...NAME, disableReorder: true }, AGE, CITY] },
    },
  ])("keeps the column in place with $option", async ({ props }) => {
    const onColumnOrderChange = vi.fn();
    const { user, api } = renderTable({ ...props, onColumnOrderChange });
    act(() => api().setColumnHeaderFocus("name"));
    expect(header("Name").contains(document.activeElement)).toBe(true);

    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");

    expect(header("Name").getAttribute("aria-colindex")).toBe("1");
    expect(onColumnOrderChange).not.toHaveBeenCalled();
    expect(
      screen.queryByText(HEADER_LABELS.columnMoved("Name", 2, 3)),
    ).toBeNull();
  });
});

describe("column resize", () => {
  it("has a named handle on a title", () => {
    renderTable();

    expect(queryResizeHandle("Name")).not.toBeNull();
  });

  it("has no handle on a column with `resizable: false`", () => {
    renderTable({ columns: [{ ...NAME, resizable: false }, AGE] });

    expect(queryResizeHandle("Age")).not.toBeNull();
    expect(queryResizeHandle("Name")).toBeNull();
  });

  it("has no handle with `disableColumnResize`", () => {
    renderTable({ disableColumnResize: true });

    expect(header("Name")).toBeTruthy();
    expect(queryResizeHandle("Name")).toBeNull();
  });
});
