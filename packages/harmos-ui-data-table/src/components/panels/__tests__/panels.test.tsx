import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { type AggregationFunction } from "../../../features/aggregation/types";
import {
  type FilterItem,
  type FilterOperator,
} from "../../../features/filtering/types";
import { type PivotModel } from "../../../features/pivoting/types";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type KnownOperator, PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type PanelName } from "../../../types/state";

type Person = {
  id: number;
  name: string;
  age: number;
  joined: Date;
  active: boolean;
  role: string;
  tags: ReadonlyArray<string>;
  nick: string | null;
};

const PEOPLE: ReadonlyArray<Person> = [
  {
    id: 1,
    name: "Alice",
    age: 30,
    joined: new Date(2024, 2, 1),
    active: true,
    role: "adm",
    tags: ["red"],
    nick: "Al",
  },
  {
    id: 2,
    name: "Bob",
    age: 40,
    joined: new Date(2025, 0, 15),
    active: false,
    role: "usr",
    tags: ["blue"],
    nick: null,
  },
  {
    id: 3,
    name: "Carol",
    age: 50,
    joined: new Date(2023, 11, 31),
    active: true,
    role: "gst",
    tags: ["red", "green"],
    nick: "Caz",
  },
];

const NAMES = PEOPLE.map((person) => person.name);

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
  { field: "joined", headerName: "Joined", type: "date" },
  { field: "active", headerName: "Active", type: "boolean" },
  {
    field: "role",
    headerName: "Role",
    type: "singleSelect",
    valueOptions: [
      { value: "adm", label: "Administrator" },
      { value: "usr", label: "Member" },
      { value: "gst", label: "Guest" },
    ],
  },
  {
    field: "tags",
    headerName: "Tags",
    type: "multiSelect",
    valueOptions: ["red", "blue", "green"],
  },
  { field: "nick", headerName: "Nick" },
];

const TITLES = ["Name", "Age", "Joined", "Active", "Role", "Tags", "Nick"];

const FILTERS_BUTTON = new RegExp(`^${PANELS_LABELS.filters}`);

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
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

// A panel loads its code at the first use, so a test waits for its dialog.
const findPanel = (name: string) => screen.findByRole("dialog", { name });

async function renderFilters(
  items: ReadonlyArray<FilterItem> = [],
  props: Partial<DataTableProps<Person>> = {},
) {
  const table = renderTable({
    initialState: {
      filter: { filterModel: { items } },
      openPanel: "filters",
    },
    ...props,
  });
  await findPanel(PANELS_LABELS.filters);
  return table;
}

const shownNames = () =>
  NAMES.filter(
    (name) => screen.queryByRole("gridcell", { name, hidden: true }) !== null,
  );

const queryHeader = (title: string) =>
  screen.queryByRole("columnheader", {
    name: new RegExp(`^${title}`),
    hidden: true,
  });

const queryField = (name: string) =>
  screen.queryByRole("textbox", { name }) ??
  screen.queryByRole("searchbox", { name }) ??
  screen.queryByRole("spinbutton", { name }) ??
  screen.queryByRole("combobox", { name });

const getField = (name: string) => {
  const field = queryField(name);
  if (field === null) throw new Error(`no field ${name}`);
  return field;
};

const queryToggle = (name: string) =>
  screen.queryByRole("checkbox", { name }) ??
  screen.queryByRole("switch", { name });

const getToggle = (name: string) => {
  const toggle = queryToggle(name);
  if (toggle === null) throw new Error(`no toggle ${name}`);
  return toggle;
};

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true" ||
  element.hasAttribute("data-disabled");

const control = (name: string, index = 0) => {
  const found = screen.getAllByRole("combobox", { name })[index];
  if (found === undefined) throw new Error(`no ${name} at ${index}`);
  return found;
};

async function choose(user: UserEvent, field: HTMLElement, option: string) {
  if (field instanceof HTMLSelectElement) {
    await user.selectOptions(field, option);
    return;
  }
  await user.click(field);
  await user.click(await screen.findByRole("option", { name: option }));
}

async function readChoices(user: UserEvent, field: HTMLElement) {
  if (field instanceof HTMLSelectElement) {
    return [...field.options].map((option) => option.textContent ?? "");
  }
  await user.click(field);
  const options = await screen.findAllByRole("option");
  return options.map((option) => option.textContent ?? "");
}

const items = (api: DataTableApi<Person>) => api.getFilterModel().items;

describe("panels", () => {
  it.each<[PanelName, string | RegExp]>([
    ["columns", PANELS_LABELS.columns],
    ["filters", FILTERS_BUTTON],
    ["pivot", PANELS_LABELS.pivot],
  ])(
    "takes the focus of the %s panel and gives it back on Escape",
    async (panel, name) => {
      const { api, user } = renderTable();
      const trigger = screen.getByRole("button", { name });

      await user.click(trigger);
      expect(api().getState().openPanel).toBe(panel);
      await waitFor(() => {
        const focused = document.activeElement;
        expect(focused).not.toBe(document.body);
        expect(focused).not.toBe(trigger);
        for (const outside of [
          ...screen.queryAllByRole("grid", { hidden: true }),
          ...screen.queryAllByRole("toolbar", { hidden: true }),
        ]) {
          expect(outside.contains(focused)).toBe(false);
        }
      });
      await user.keyboard("{Escape}");

      await waitFor(() => expect(document.activeElement).toBe(trigger));
      expect(api().getState().openPanel).toBeNull();
    },
  );

  it("closes with its trigger and keeps the focus on it", async () => {
    const { api, user } = renderTable();
    const trigger = screen.getByRole("button", { name: PANELS_LABELS.columns });
    await user.click(trigger);

    await user.click(trigger);

    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(api().getState().openPanel).toBeNull();
    await waitFor(() => expect(queryToggle("Name")).toBeNull());
  });

  it("shows one panel at a time, as the state says", async () => {
    const { api } = renderTable({ initialState: { openPanel: "columns" } });
    await findPanel(PANELS_LABELS.columns);
    expect(getToggle("Name")).toBeDefined();

    act(() => api().showPanel("filters"));
    await waitFor(() => expect(queryToggle("Name")).toBeNull());
    expect(
      await screen.findByRole("button", { name: PANELS_LABELS.addFilter }),
    ).toBeDefined();

    act(() => api().hidePanel());
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: PANELS_LABELS.addFilter }),
      ).toBeNull(),
    );
  });

  it("shows the panels of the app in place of its own", () => {
    const { api } = renderTable({
      initialState: { openPanel: "columns" },
      slots: {
        columnsPanel: () => <p>Own columns panel</p>,
        filterPanel: () => <p>Own filter panel</p>,
        pivotPanel: () => <p>Own pivot panel</p>,
      },
    });
    expect(screen.getByText("Own columns panel")).toBeDefined();
    expect(queryToggle("Name")).toBeNull();

    act(() => api().showPanel("filters"));
    expect(screen.getByText("Own filter panel")).toBeDefined();

    act(() => api().showPanel("pivot"));
    expect(screen.getByText("Own pivot panel")).toBeDefined();
  });
});

describe("columns panel", () => {
  async function renderColumns(props: Partial<DataTableProps<Person>> = {}) {
    const table = renderTable({
      initialState: { openPanel: "columns" },
      ...props,
    });
    await findPanel(PANELS_LABELS.columns);
    return table;
  }

  it("has a toggle per column of the app and none for the table", async () => {
    await renderColumns({ checkboxSelection: true });

    for (const title of TITLES) expect(getToggle(title)).toBeDefined();
    expect(queryToggle(SHELL_LABELS.selectionColumn)).toBeNull();
  });

  it("hides and shows a column", async () => {
    const { user } = await renderColumns();

    await user.click(getToggle("Age"));
    expect(queryHeader("Age")).toBeNull();
    expect(queryHeader("Name")).not.toBeNull();

    await user.click(getToggle("Age"));
    expect(queryHeader("Age")).not.toBeNull();
  });

  it("searches the columns and says if none match", async () => {
    const { user } = await renderColumns();
    const search = getField(PANELS_LABELS.searchColumns);

    await user.type(search, "ni");
    await waitFor(() => expect(queryToggle("Age")).toBeNull());
    expect(getToggle("Nick")).toBeDefined();

    await user.type(search, "zzz");
    expect(
      await screen.findByText(PANELS_LABELS.noMatchingColumns),
    ).toBeDefined();
    expect(queryToggle("Nick")).toBeNull();
  });

  it("hides and shows every column, also the ones that the search leaves out", async () => {
    const { user } = await renderColumns();
    await user.type(getField(PANELS_LABELS.searchColumns), "name");
    await waitFor(() => expect(queryToggle("Age")).toBeNull());

    await user.click(getToggle(PANELS_LABELS.showAllColumns));
    for (const title of TITLES) expect(queryHeader(title)).toBeNull();

    await user.click(getToggle(PANELS_LABELS.showAllColumns));
    for (const title of TITLES) expect(queryHeader(title)).not.toBeNull();
  });

  it("keeps a column that is not hideable", async () => {
    const { user } = await renderColumns({
      columns: [
        { field: "name", headerName: "Name", hideable: false },
        { field: "age", headerName: "Age" },
      ],
    });
    const own = queryToggle("Name");
    expect(own === null || isDisabled(own)).toBe(true);

    await user.click(getToggle(PANELS_LABELS.showAllColumns));

    expect(queryHeader("Age")).toBeNull();
    expect(queryHeader("Name")).not.toBeNull();
  });

  it("goes back to the visibility of the start with Reset", async () => {
    const { user } = renderTable({
      initialState: {
        openPanel: "columns",
        columns: { columnVisibilityModel: { age: false } },
      },
    });
    await findPanel(PANELS_LABELS.columns);
    await user.click(getToggle("Age"));
    await user.click(getToggle("Name"));

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.resetColumns }),
    );

    expect(queryHeader("Name")).not.toBeNull();
    expect(queryHeader("Age")).toBeNull();
  });

  it("lists the columns in the order of the table", async () => {
    const { api } = await renderColumns();

    act(() => api().setColumnIndex("age", 0));

    const listed = TITLES.toSorted((first, second) =>
      getToggle(first).compareDocumentPosition(getToggle(second)) &
      Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
    );
    expect(listed).toEqual([
      "Age",
      "Name",
      "Joined",
      "Active",
      "Role",
      "Tags",
      "Nick",
    ]);
  });
});

describe("filter panel inputs", () => {
  it.each<[string, string, string, ReadonlyArray<string>]>([
    ["name", "contains", "ro", ["Carol"]],
    ["age", ">", "35", ["Bob", "Carol"]],
  ])(
    "filters %s while the person types",
    async (field, operator, text, names) => {
      const { user } = await renderFilters([{ id: 1, field, operator }]);
      expect(shownNames()).toEqual(NAMES);

      await user.type(getField(PANELS_LABELS.filterValue), text);

      await waitFor(() => expect(shownNames()).toEqual(names));
    },
  );

  it.each<[string, string, string, ReadonlyArray<string>]>([
    ["role", "is", "Member", ["Bob"]],
    ["tags", "contains", "red", ["Alice", "Carol"]],
  ])(
    "filters %s by a choice of its options",
    async (field, operator, option, names) => {
      const { user } = await renderFilters([{ id: 1, field, operator }]);

      await choose(user, control(PANELS_LABELS.filterValue), option);

      await waitFor(() => expect(shownNames()).toEqual(names));
    },
  );

  it("filters a yes-or-no column and lets the person allow any value", async () => {
    const { user } = await renderFilters([
      { id: 1, field: "active", operator: "is" },
    ]);

    await choose(user, control(PANELS_LABELS.filterValue), ROWS_LABELS.no);
    await waitFor(() => expect(shownNames()).toEqual(["Bob"]));

    const value = control(PANELS_LABELS.filterValue);
    await choose(user, value, PANELS_LABELS.anyValue);
    await waitFor(() => expect(shownNames()).toEqual(NAMES));
  });

  it("takes a day for a date column", async () => {
    const { user } = await renderFilters([
      { id: 1, field: "joined", operator: "before", value: "2024-03-01" },
    ]);
    expect(shownNames()).toEqual(["Carol"]);
    const input = screen.getByLabelText(PANELS_LABELS.filterValue);

    // The field is a date input or a `DatePicker`.
    if (input instanceof HTMLInputElement && input.type === "date") {
      fireEvent.change(input, { target: { value: "2024-03-15" } });
    } else {
      await user.click(input);
      await user.click(
        await screen.findByRole("button", { name: /March 15(th)?, 2024/ }),
      );
    }

    await waitFor(() => expect(shownNames()).toEqual(["Alice", "Carol"]));
  });

  it("takes several options for isAnyOf", async () => {
    const { user } = await renderFilters([
      { id: 1, field: "role", operator: "isAnyOf" },
    ]);

    await choose(user, control(PANELS_LABELS.filterValue), "Member");
    if (screen.queryByRole("option", { name: "Guest" }) === null) {
      await user.click(control(PANELS_LABELS.filterValue));
    }
    await user.click(await screen.findByRole("option", { name: "Guest" }));

    await waitFor(() => expect(shownNames()).toEqual(["Bob", "Carol"]));
  });

  it("has no value field for an operator without a value", async () => {
    const { user } = await renderFilters([
      { id: 1, field: "nick", operator: "contains" },
    ]);

    await choose(
      user,
      control(PANELS_LABELS.filterOperator),
      PANELS_LABELS.operators.isEmpty,
    );

    await waitFor(() => expect(shownNames()).toEqual(["Bob"]));
    expect(queryField(PANELS_LABELS.filterValue)).toBeNull();
  });

  it.each<[string, ReadonlyArray<KnownOperator>]>([
    [
      "name",
      [
        "contains",
        "doesNotContain",
        "equals",
        "doesNotEqual",
        "startsWith",
        "endsWith",
        "isEmpty",
        "isNotEmpty",
        "isAnyOf",
      ],
    ],
    [
      "age",
      ["=", "!=", ">", ">=", "<", "<=", "isEmpty", "isNotEmpty", "isAnyOf"],
    ],
    [
      "joined",
      [
        "is",
        "not",
        "after",
        "onOrAfter",
        "before",
        "onOrBefore",
        "isEmpty",
        "isNotEmpty",
      ],
    ],
    ["role", ["is", "not", "isAnyOf"]],
  ])("offers the operators of the type of %s", async (field, operators) => {
    const [first] = operators;
    if (first === undefined) throw new Error("no operator");
    const { user } = await renderFilters([{ id: 1, field, operator: first }]);

    const choices = await readChoices(
      user,
      control(PANELS_LABELS.filterOperator),
    );

    expect(choices.toSorted()).toEqual(
      operators.map((name) => PANELS_LABELS.operators[name]).toSorted(),
    );
  });

  it("uses the label and the input of an own operator", async () => {
    const atLeast: FilterOperator<Person> = {
      value: "atLeast",
      label: "is at least",
      getApplyFilterFn({ value }) {
        if (typeof value !== "number") return null;
        return (cell) => typeof cell === "number" && cell >= value;
      },
      InputComponent: ({ item, applyValue }) => (
        <button
          type="button"
          onClick={() => applyValue({ ...item, value: 40 })}
        >
          Use forty
        </button>
      ),
    };
    const { api, user } = await renderFilters(
      [{ id: 1, field: "age", operator: "atLeast" }],
      {
        columns: [
          { field: "name", headerName: "Name" },
          {
            field: "age",
            headerName: "Age",
            type: "number",
            filterOperators: [atLeast],
          },
        ],
      },
    );

    await user.click(screen.getByRole("button", { name: "Use forty" }));

    await waitFor(() => expect(shownNames()).toEqual(["Bob", "Carol"]));
    expect(items(api())).toEqual([
      expect.objectContaining({ operator: "atLeast", value: 40 }),
    ]);
    const operator = control(PANELS_LABELS.filterOperator);
    expect(await readChoices(user, operator)).toEqual(["is at least"]);
  });
});

describe("filter panel rules", () => {
  const OVER_45: FilterItem = {
    id: 1,
    field: "age",
    operator: ">",
    value: 45,
  };
  const ALI: FilterItem = {
    id: 2,
    field: "name",
    operator: "contains",
    value: "ali",
  };

  it("adds a rule and combines the rules with and or with or", async () => {
    const { api, user } = await renderFilters([OVER_45]);
    expect(shownNames()).toEqual(["Carol"]);

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.addFilter }),
    );
    await choose(user, control(PANELS_LABELS.filterColumnField, 1), "Name");
    await choose(
      user,
      control(PANELS_LABELS.filterOperator, 1),
      PANELS_LABELS.operators.contains,
    );
    const second = screen.getAllByRole("textbox", {
      name: PANELS_LABELS.filterValue,
    });
    const input = second[second.length - 1];
    if (input === undefined) throw new Error("no second value field");
    await user.type(input, "ali");
    await waitFor(() => expect(shownNames()).toEqual([]));

    const logic = screen
      .queryAllByRole("combobox", { name: PANELS_LABELS.filterLogic })
      .find((element) => !isDisabled(element));
    if (logic === undefined) {
      await user.click(
        screen.queryByRole("radio", { name: PANELS_LABELS.or }) ??
          screen.getByRole("button", { name: PANELS_LABELS.or }),
      );
    } else {
      await choose(user, logic, PANELS_LABELS.or);
    }

    await waitFor(() => expect(shownNames()).toEqual(["Alice", "Carol"]));
    expect(api().getFilterModel().logicOperator).toBe("or");
  });

  it.each<[string, ReadonlyArray<string>, ReadonlyArray<string>]>([
    [PANELS_LABELS.removeFilter, ["name"], ["Alice"]],
    [PANELS_LABELS.removeAllFilters, [], NAMES],
  ])("removes rules with %s", async (name, fields, names) => {
    const { api, user } = await renderFilters([OVER_45, ALI]);
    expect(shownNames()).toEqual([]);

    const [first] = screen.getAllByRole("button", { name });
    if (first === undefined) throw new Error(`no button ${name}`);
    await user.click(first);

    await waitFor(() => expect(shownNames()).toEqual(names));
    expect(items(api()).map((item) => item.field)).toEqual(fields);
  });

  it("changes the column of a rule to one of its operators", async () => {
    const { api, user } = await renderFilters([ALI]);

    await choose(user, control(PANELS_LABELS.filterColumnField), "Age");

    await waitFor(() =>
      expect(items(api()).map((item) => item.field)).toEqual(["age"]),
    );
    const [rule] = items(api());
    const numberOperators = ["=", "!=", ">", ">=", "<", "<="];
    expect([...numberOperators, "isEmpty", "isNotEmpty", "isAnyOf"]).toContain(
      rule?.operator,
    );
  });

  it("shows the value that the app sets", async () => {
    const { api } = await renderFilters([ALI]);

    act(() => api().upsertFilterItem({ ...ALI, value: "bob" }));

    await waitFor(() =>
      expect(screen.getByDisplayValue("bob")).toBe(
        getField(PANELS_LABELS.filterValue),
      ),
    );
  });

  it("offers only the columns that a person can filter", async () => {
    const { user } = await renderFilters([ALI], {
      checkboxSelection: true,
      columns: [
        ...COLUMNS,
        { field: "secret", headerName: "Secret", filterable: false },
        { field: "menu", headerName: "Menu", type: "actions" },
      ],
    });

    const choices = await readChoices(
      user,
      control(PANELS_LABELS.filterColumnField),
    );

    expect(choices.toSorted()).toEqual(TITLES.toSorted());
  });

  it("shows a rule of a column that is not filterable without letting a person change it", async () => {
    await renderFilters([ALI], {
      columns: [{ field: "name", headerName: "Name", filterable: false }],
    });

    const value = getField(PANELS_LABELS.filterValue);
    expect(isDisabled(value) || value.hasAttribute("readonly")).toBe(true);
    const remove = screen.queryByRole("button", {
      name: PANELS_LABELS.removeFilter,
    });
    expect(remove === null || isDisabled(remove)).toBe(true);
  });

  it("adds no second rule with disableMultipleColumnsFiltering", async () => {
    await renderFilters([ALI], { disableMultipleColumnsFiltering: true });

    const add = screen.queryByRole("button", { name: PANELS_LABELS.addFilter });
    expect(add === null || isDisabled(add)).toBe(true);
  });
});

type Sale = {
  id: number;
  region: string;
  product: string;
  sales: number;
  day: Date;
  note: string;
};

const SALES: ReadonlyArray<Sale> = [
  {
    id: 1,
    region: "North",
    product: "Tea",
    sales: 5,
    day: new Date(2025, 0, 1),
    note: "a",
  },
  {
    id: 2,
    region: "South",
    product: "Coffee",
    sales: 7,
    day: new Date(2025, 5, 1),
    note: "b",
  },
];

const SALE_COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "region", headerName: "Region" },
  { field: "product", headerName: "Product" },
  {
    field: "sales",
    headerName: "Sales",
    type: "number",
    availableAggregationFunctions: ["total", "highest"],
  },
  { field: "day", headerName: "Day", type: "date" },
  { field: "note", headerName: "Note", pivotable: false },
];

const NO_PIVOT: PivotModel = { rows: [], columns: [], values: [] };

const countValues = ({ values }: { values: ReadonlyArray<unknown> }) =>
  values.length;

const FUNCTIONS: Readonly<Record<string, AggregationFunction<Sale>>> = {
  total: { label: "Total", apply: countValues },
  highest: { label: "Highest", apply: countValues },
  lowest: { label: "Lowest", apply: countValues },
};

async function renderPivot(model: Partial<PivotModel> = {}) {
  const apiRef = createRef<DataTableApi<Sale>>();
  render(
    <DataTable
      label="Sales"
      rows={SALES}
      columns={SALE_COLUMNS}
      showToolbar
      apiRef={apiRef}
      aggregationFunctions={FUNCTIONS}
      initialState={{
        openPanel: "pivot",
        pivoting: { model: { ...NO_PIVOT, ...model } },
      }}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  const fields = (area: keyof PivotModel) =>
    api()
      .getPivotModel()
      [area].map((entry) => entry.field);
  await findPanel(PANELS_LABELS.pivot);
  return { api, fields, user: userEvent.setup() };
}

const queryMenuItem = (name: string) =>
  screen.queryByRole("menuitem", { name }) ??
  screen.queryByRole("menuitemradio", { name }) ??
  screen.queryByRole("menuitemcheckbox", { name });

const queryFieldMenus = (title: string) =>
  screen.queryAllByRole("button", {
    name: PANELS_LABELS.pivotFieldMenu(title),
  });

/** A field can stand in the list and in an area. Uses the menu that offers the action. */
async function pickFromFieldMenu(
  user: UserEvent,
  title: string,
  action: string,
) {
  for (const trigger of queryFieldMenus(title)) {
    await user.click(trigger);
    await screen.findByRole("menu");
    const item = queryMenuItem(action);
    if (item !== null && !isDisabled(item)) {
      await user.click(item);
      return;
    }
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  }
  throw new Error(`no ${action} for ${title}`);
}

describe("pivot panel", () => {
  it("turns the pivot table on and off", async () => {
    const { api, user } = await renderPivot({
      rows: [{ field: "region" }],
      values: [{ field: "sales", aggFunc: "total" }],
    });

    await user.click(getToggle(PANELS_LABELS.usePivot));
    expect(api().isPivotActive()).toBe(true);
    expect(queryHeader("Product")).toBeNull();

    await user.click(getToggle(PANELS_LABELS.usePivot));
    expect(api().isPivotActive()).toBe(false);
    expect(queryHeader("Product")).not.toBeNull();
  });

  it("says that each empty area has no fields", async () => {
    await renderPivot();

    expect(screen.getAllByText(PANELS_LABELS.emptyPivotArea)).toHaveLength(3);
  });

  it.each<[keyof PivotModel, string, string, string]>([
    ["rows", PANELS_LABELS.addToRows, "Region", "region"],
    ["columns", PANELS_LABELS.addToColumns, "Product", "product"],
    ["values", PANELS_LABELS.addToValues, "Sales", "sales"],
  ])("adds a field to the %s", async (area, action, title, field) => {
    const { fields, user } = await renderPivot();

    await pickFromFieldMenu(user, title, action);

    expect(fields(area)).toEqual([field]);
  });

  it.each<[string, string]>([
    [PANELS_LABELS.moveUp, "Product"],
    [PANELS_LABELS.moveDown, "Region"],
  ])("changes the order of the fields with %s", async (action, title) => {
    const { fields, user } = await renderPivot({
      rows: [{ field: "region" }, { field: "product" }],
    });

    await pickFromFieldMenu(user, title, action);

    expect(fields("rows")).toEqual(["product", "region"]);
  });

  it("moves a field to another area and removes it", async () => {
    const { fields, user } = await renderPivot({
      rows: [{ field: "product" }],
    });

    await pickFromFieldMenu(user, "Product", PANELS_LABELS.addToColumns);
    expect(fields("rows")).toEqual([]);
    expect(fields("columns")).toEqual(["product"]);

    await pickFromFieldMenu(user, "Product", PANELS_LABELS.removeField);
    expect(fields("columns")).toEqual([]);
  });

  it("lists the fields that can pivot, with the year and the quarter of a date", async () => {
    await renderPivot();

    for (const title of ["Region", "Day (Year)", "Day (Quarter)"]) {
      expect(queryFieldMenus(title)).not.toHaveLength(0);
    }
    expect(queryFieldMenus("Note")).toHaveLength(0);
  });

  it("searches the fields", async () => {
    const { user } = await renderPivot();

    await user.type(getField(PANELS_LABELS.searchFields), "regi");

    await waitFor(() => expect(queryFieldMenus("Product")).toHaveLength(0));
    expect(queryFieldMenus("Region")).not.toHaveLength(0);
  });

  it("sorts a column field from the last value to the first", async () => {
    const { api, user } = await renderPivot({
      columns: [{ field: "product" }],
    });

    // The control is a button for the new or the current direction, or a menu item.
    const sort =
      screen.queryByRole("button", { name: HEADER_LABELS.sortDescending }) ??
      screen.queryByRole("button", { name: HEADER_LABELS.sortAscending });
    if (sort === null) {
      await pickFromFieldMenu(user, "Product", HEADER_LABELS.sortDescending);
    } else {
      await user.click(sort);
    }

    expect(api().getPivotModel().columns).toEqual([
      expect.objectContaining({ field: "product", sort: "desc" }),
    ]);
  });

  it("changes the function of a value among the ones of its column", async () => {
    const { api, user } = await renderPivot({
      values: [{ field: "sales", aggFunc: "total" }],
    });
    const name = new RegExp(HEADER_LABELS.aggregation, "i");
    const picker =
      screen.queryByRole("combobox", { name }) ??
      screen.getByRole("button", { name });

    if (!(picker instanceof HTMLSelectElement)) await user.click(picker);
    const choices = await waitFor(() => {
      const found = [
        ...screen.queryAllByRole("option"),
        ...screen.queryAllByRole("menuitem"),
        ...screen.queryAllByRole("menuitemradio"),
      ];
      expect(found).not.toHaveLength(0);
      return found;
    });
    expect(choices.map((choice) => choice.textContent).toSorted()).toEqual([
      "Highest",
      "Total",
    ]);
    const highest = choices.find((choice) => choice.textContent === "Highest");
    if (highest === undefined) throw new Error("no Highest");
    if (picker instanceof HTMLSelectElement) {
      await user.selectOptions(picker, highest);
    } else {
      await user.click(highest);
    }

    expect(api().getPivotModel().values).toEqual([
      expect.objectContaining({ field: "sales", aggFunc: "highest" }),
    ]);
  });
});
