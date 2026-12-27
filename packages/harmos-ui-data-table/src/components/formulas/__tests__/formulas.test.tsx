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

import { type ComputedColumn } from "../../../features/computed-columns/types";
import { type FormulaFunction } from "../../../features/formulas/types";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

interface Item {
  id: number;
  name: string;
  price: number;
  qty: number;
  total: string | number;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 11, name: "Apple", price: 10, qty: 3, total: "=price*qty" },
  { id: 12, name: "Pear", price: 7, qty: 5, total: 0 },
];

const PLAIN_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name", editable: true },
  { field: "price", headerName: "Price", type: "number", editable: true },
  { field: "qty", headerName: "Qty", type: "number" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  ...PLAIN_COLUMNS,
  {
    field: "total",
    headerName: "Total",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const ZED_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  "ZED_ONE",
  "ZED_TWO",
].map((functionName) => ({
  functionName,
  minArgs: 1,
  maxArgs: 1,
  signature: `${functionName}(value)`,
  apply: () => 1,
}));

// An edit that opens without the code of the formula editor keeps the field for a text.
beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderItems(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  const processRowUpdate = vi.fn((newRow: Item) => newRow);
  render(
    <DataTable
      label="Items"
      rows={ITEMS}
      columns={COLUMNS}
      apiRef={apiRef}
      processRowUpdate={processRowUpdate}
      {...props}
    />,
  );

  function api() {
    const { current } = apiRef;
    if (current == null) throw new Error("The table gave no api.");
    return current;
  }

  function cell(id: number, field: string) {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  function header(field: string) {
    const element = api().getColumnHeaderElement(field);
    if (element == null) throw new Error(`There is no title of ${field}.`);
    return element;
  }

  function row(id: number) {
    const element = api().getRowElement(id);
    if (element == null) throw new Error(`There is no row ${id}.`);
    return element;
  }

  return { user, api, cell, header, row, processRowUpdate };
}

const TEXT_FIELD = { selector: "input, textarea" };

const editorName = EDITING_LABELS.editCell("Total");

const editor = () => screen.getByLabelText(editorName, TEXT_FIELD);

const queryEditor = () => screen.queryByLabelText(editorName, TEXT_FIELD);

const bar = () => screen.getByLabelText(EDITING_LABELS.formulaBar, TEXT_FIELD);

// The bar loads its code at the first use, so a test waits for it.
const findEditor = () => screen.findByLabelText(editorName, TEXT_FIELD);

const findBar = () =>
  screen.findByLabelText(EDITING_LABELS.formulaBar, TEXT_FIELD);

function readValue(element: HTMLElement) {
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement
  ) {
    return element.value;
  }
  throw new Error("It is not a text field.");
}

/** Opens the formula editor of the plain total cell and types the rest of a formula. */
async function typeFormula(
  table: ReturnType<typeof renderItems>,
  rest: string,
) {
  const { user, cell } = table;
  await user.click(cell(12, "total"));
  await user.keyboard("=");
  await waitFor(() => expect(document.activeElement).toBe(editor()));
  // `user.keyboard` refuses an empty text.
  if (rest !== "") await user.keyboard(rest);
}

const suggestions = () =>
  screen.findByRole("listbox", {
    name: EDITING_LABELS.formulaSuggestions,
  });

const querySuggestions = () =>
  screen.queryByRole("listbox", {
    name: EDITING_LABELS.formulaSuggestions,
  });

describe("formula cells", () => {
  it("shows the result, edits the source and keeps it without a change", async () => {
    const { user, api, cell } = renderItems({
      disableFormulaAutocomplete: true,
    });
    expect(cell(11, "total").textContent).toBe("30");

    await user.dblClick(cell(11, "total"));
    expect(readValue(await findEditor())).toBe("=price*qty");
    await user.keyboard("{Enter}");

    await waitFor(() => expect(queryEditor()).toBeNull());
    expect(cell(11, "total").textContent).toBe("30");
    expect(api().getRow(11)).toMatchObject({ total: "=price*qty" });
  });

  it("opens the formula editor for `=` in a number cell and saves the source", async () => {
    const table = renderItems({ disableFormulaAutocomplete: true });

    await typeFormula(table, "price+qty");
    expect(readValue(editor())).toBe("=price+qty");
    await table.user.keyboard("{Enter}");

    await waitFor(() => expect(table.cell(12, "total").textContent).toBe("12"));
    expect(table.processRowUpdate.mock.lastCall?.[0]).toMatchObject({
      total: "=price+qty",
    });
  });

  it("shows the source as text with `disableFormulas`", () => {
    const { cell } = renderItems({ disableFormulas: true });

    expect(cell(11, "total").textContent).toBe("=price*qty");
  });
});

describe("autocomplete", () => {
  it.each(["{Enter}", "{Tab}"])(
    "inserts the suggested function with %s and keeps the edit open",
    async (key) => {
      const table = renderItems({ formulaFunctions: ZED_FUNCTIONS });
      await typeFormula(table, "ZED_O");
      const list = await suggestions();
      expect(
        within(list).getByRole("option", { name: /ZED_ONE/ }),
      ).toBeDefined();

      await table.user.keyboard(key);

      expect(readValue(editor())).toBe("=ZED_ONE(");
      expect(table.processRowUpdate).not.toHaveBeenCalled();
    },
  );

  it("inserts the second suggestion after the down arrow", async () => {
    const table = renderItems({ formulaFunctions: ZED_FUNCTIONS });
    await typeFormula(table, "ZED");
    const options = within(await suggestions()).getAllByRole("option");
    const second = options[1]?.textContent ?? "";
    const name = second.includes("ZED_TWO") ? "ZED_TWO" : "ZED_ONE";

    await table.user.keyboard("{ArrowDown}{Enter}");

    expect(readValue(editor())).toBe(`=${name}(`);
  });

  it("inserts a suggested column field", async () => {
    const table = renderItems();
    await typeFormula(table, "pri");
    await suggestions();

    await table.user.keyboard("{Enter}");

    expect(readValue(editor())).toBe("=price");
  });

  it("closes only the list on Escape", async () => {
    const table = renderItems({ formulaFunctions: ZED_FUNCTIONS });
    await typeFormula(table, "ZED");
    await suggestions();

    await table.user.keyboard("{Escape}");

    await waitFor(() => expect(querySuggestions()).toBeNull());
    expect(readValue(editor())).toBe("=ZED");
  });

  it("shows the signature inside of a call", async () => {
    const table = renderItems({ formulaFunctions: ZED_FUNCTIONS });

    await typeFormula(table, "ZED_ONE(2");

    expect(await screen.findByText("ZED_ONE(value)")).toBeDefined();
  });

  it("suggests nothing with `disableFormulaAutocomplete`", async () => {
    const table = renderItems({
      formulaFunctions: ZED_FUNCTIONS,
      disableFormulaAutocomplete: true,
    });

    await typeFormula(table, "ZED");

    expect(readValue(editor())).toBe("=ZED");
    expect(querySuggestions()).toBeNull();
  });
});

describe("formula bar", () => {
  const BAR_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
    ...COLUMNS,
    { field: "note", headerName: "Note" },
  ];

  async function renderBar() {
    const table = renderItems({
      columns: BAR_COLUMNS,
      showFormulaBar: true,
      disableFormulaAutocomplete: true,
    });
    await findBar();
    return table;
  }

  it("shows the source or the value of the focused cell", async () => {
    const { user, cell } = await renderBar();

    await user.click(cell(11, "total"));
    expect(readValue(bar())).toBe("=price*qty");

    await user.click(cell(11, "name"));
    expect(readValue(bar())).toBe("Apple");
  });

  it.each<{
    way: string;
    commit: (user: UserEvent, other: HTMLElement) => Promise<void>;
    focused: [number, string];
  }>([
    {
      way: "Enter, and moves down",
      commit: (user) => user.keyboard("{Enter}"),
      focused: [12, "total"],
    },
    {
      way: "Tab, and moves right",
      commit: (user) => user.keyboard("{Tab}"),
      focused: [11, "note"],
    },
    {
      way: "a click on another cell",
      commit: (user, other) => user.click(other),
      focused: [12, "name"],
    },
  ])("saves the draft with $way", async ({ commit, focused }) => {
    const { user, cell, processRowUpdate } = await renderBar();
    await user.click(cell(11, "total"));
    await user.clear(bar());
    await user.type(bar(), "=price*2");
    expect(processRowUpdate).not.toHaveBeenCalled();

    await commit(user, cell(12, "name"));

    await waitFor(() => expect(cell(11, "total").textContent).toBe("20"));
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.activeElement).toBe(cell(...focused)));
  });

  it("throws the draft away on Escape", async () => {
    const { user, cell, processRowUpdate } = await renderBar();
    await user.click(cell(11, "total"));
    await user.clear(bar());

    await user.type(bar(), "=price*2{Escape}");

    expect(readValue(bar())).toBe("=price*qty");
    expect(cell(11, "total").textContent).toBe("30");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("does not change a cell that is not editable", async () => {
    const { user, cell, processRowUpdate } = await renderBar();
    await user.click(cell(11, "qty"));

    await user.type(bar(), "9");

    expect(readValue(bar())).toBe("3");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("follows what a person types in the cell editor", async () => {
    const { user, cell } = await renderBar();
    await user.dblClick(cell(11, "total"));

    await user.type(await findEditor(), "+1");

    expect(readValue(bar())).toBe("=price*qty+1");
  });

  it.each<{ reason: string; props: Partial<DataTableProps<Item>> }>([
    { reason: "without `showFormulaBar`", props: {} },
    {
      reason: "with `disableFormulas`",
      props: { showFormulaBar: true, disableFormulas: true },
    },
  ])("is not in the page $reason", ({ props }) => {
    const { cell } = renderItems(props);

    expect(cell(11, "name").textContent).toBe("Apple");
    expect(
      screen.queryByLabelText(EDITING_LABELS.formulaBar, TEXT_FIELD),
    ).toBeNull();
  });
});

describe("reference picking", () => {
  it("writes the field of a clicked cell of the same row", async () => {
    const table = renderItems({
      formulaReferencePicking: true,
      disableFormulaAutocomplete: true,
    });
    await typeFormula(table, "");

    await table.user.click(table.cell(12, "price"));

    expect(readValue(editor())).toBe("=price");
  });

  it("ends the edit on a click without `formulaReferencePicking`", async () => {
    const table = renderItems({ disableFormulaAutocomplete: true });
    await typeFormula(table, "");

    await table.user.click(table.cell(12, "price"));

    await waitFor(() => expect(queryEditor()).toBeNull());
  });
});

describe("A1 notation", () => {
  it("shows column letters and row numbers that follow the view", () => {
    const { api, header, row } = renderItems({ formulaA1Notation: true });

    expect(header("name").textContent).toContain("A");
    expect(header("price").textContent).toContain("B");
    expect(header("qty").textContent).toContain("C");
    expect(header("total").textContent).toContain("D");
    expect(within(row(11)).getByText("1")).toBeDefined();
    expect(within(row(12)).getByText("2")).toBeDefined();

    act(() => api().setSortModel([{ field: "price", sort: "asc" }]));

    expect(within(row(12)).getByText("1")).toBeDefined();
    expect(within(row(11)).getByText("2")).toBeDefined();
  });

  it("shows no letters and numbers without `formulaA1Notation`", () => {
    const { header, row } = renderItems();

    expect(header("price").textContent).not.toContain("B");
    expect(within(row(11)).queryByText("1")).toBeNull();
  });

  it("stores `B1` by field and row, and shows `B1` again", async () => {
    const table = renderItems({
      formulaA1Notation: true,
      disableFormulaAutocomplete: true,
    });

    await typeFormula(table, "B1*2{Enter}");
    await waitFor(() => expect(table.cell(12, "total").textContent).toBe("20"));
    expect(table.processRowUpdate.mock.lastCall?.[0]).toMatchObject({
      total: expect.stringMatching(
        /^=REF\(COLUMN\("price"\),\s*ROW\(11\)\)\*2$/,
      ),
    });
    await table.user.dblClick(table.cell(12, "total"));

    expect(readValue(await findEditor())).toBe("=B1*2");
  });
});

describe("computed columns", () => {
  const TOTAL: ComputedColumn = {
    field: "sum",
    headerName: "Sum",
    formula: "=price*qty",
    type: "number",
  };

  function renderComputed(
    props: Partial<DataTableProps<Item>> = {},
    model: ReadonlyArray<ComputedColumn> = [TOTAL],
  ) {
    const onComputedColumnsChange =
      vi.fn<(next: ReadonlyArray<ComputedColumn>) => void>();
    const table = renderItems({
      columns: PLAIN_COLUMNS,
      initialState: { computedColumns: { model } },
      onComputedColumnsChange,
      disableFormulaAutocomplete: true,
      ...props,
    });
    return { ...table, onComputedColumnsChange };
  }

  const openMenu = (user: UserEvent, title: string) =>
    user.click(
      screen.getByRole("button", { name: HEADER_LABELS.columnMenu(title) }),
    );

  async function choose(user: UserEvent, title: string, item: string) {
    await openMenu(user, title);
    await user.click(await screen.findByRole("menuitem", { name: item }));
  }

  const titleField = () =>
    screen.getByLabelText(EDITING_LABELS.computedColumnTitle, TEXT_FIELD);

  // The form loads its code at the first use, so a test waits for its first field.
  const findTitleField = () =>
    screen.findByLabelText(EDITING_LABELS.computedColumnTitle, TEXT_FIELD);

  const formulaField = () =>
    screen.getByLabelText(EDITING_LABELS.computedColumnFormula, TEXT_FIELD);

  const descriptionField = () =>
    screen.getByLabelText(EDITING_LABELS.computedColumnDescription, TEXT_FIELD);

  const saveButton = () =>
    screen.getByRole("button", { name: EDITING_LABELS.save });

  /** Puts text into a field in one input event, avoiding slow per-keystroke re-renders under load. */
  async function fillField(user: UserEvent, field: HTMLElement, text: string) {
    await user.click(field);
    await user.paste(text);
  }

  const queryTitle = (name: string) =>
    screen.queryByRole("columnheader", { name: new RegExp(name) });

  const isDisabled = (element: HTMLElement) =>
    element.hasAttribute("disabled") ||
    element.getAttribute("aria-disabled") === "true";

  it("adds a column after the one of the menu", async () => {
    const { user, api, cell, onComputedColumnsChange } = renderComputed({}, []);

    await choose(user, "Price", HEADER_LABELS.addComputedColumn);
    expect(
      await screen.findByText(EDITING_LABELS.newComputedColumn),
    ).toBeDefined();
    await fillField(user, titleField(), "Sum");
    await fillField(user, formulaField(), "=price*qty");
    await fillField(user, descriptionField(), "Money");
    await user.click(saveButton());

    expect(onComputedColumnsChange.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({
        headerName: "Sum",
        formula: "=price*qty",
        type: "number",
        description: "Money",
      }),
    ]);
    const field = api().getComputedColumns()[0]?.field ?? "";
    expect(api().getColumnIndex(field)).toBe(api().getColumnIndex("price") + 1);
    expect(cell(11, field).textContent).toBe("30");
    expect(queryTitle("Sum")).not.toBeNull();
  });

  it("saves the chosen type with Ctrl+Enter", async () => {
    const { user, api, onComputedColumnsChange } = renderComputed({}, []);
    act(() => api().showComputedColumnEditor());

    await fillField(user, await findTitleField(), "Label");
    // The result of the formula is a number, so the choice has to change the type.
    await fillField(user, formulaField(), "=price");
    await user.click(
      screen.getByRole("combobox", { name: EDITING_LABELS.computedColumnType }),
    );
    await user.click(
      await screen.findByRole("option", {
        name: EDITING_LABELS.computedColumnTypes.string,
      }),
    );
    await user.click(formulaField());
    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(onComputedColumnsChange.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({ headerName: "Label", type: "string" }),
    ]);
    expect(queryTitle("Label")).not.toBeNull();
  });

  it.each<{ way: string; discard: (user: UserEvent) => Promise<void> }>([
    {
      way: "the cancel button",
      discard: (user) =>
        user.click(screen.getByRole("button", { name: EDITING_LABELS.cancel })),
    },
    { way: "Escape", discard: (user) => user.keyboard("{Escape}") },
  ])("throws a new column away with $way", async ({ discard }) => {
    const { user, api, onComputedColumnsChange } = renderComputed({}, []);
    act(() => api().showComputedColumnEditor());
    await fillField(user, await findTitleField(), "Sum");
    await fillField(user, formulaField(), "=price");
    expect(screen.getByText(EDITING_LABELS.newComputedColumn)).toBeDefined();

    await discard(user);

    await waitFor(() =>
      expect(screen.queryByText(EDITING_LABELS.newComputedColumn)).toBeNull(),
    );
    expect(onComputedColumnsChange).not.toHaveBeenCalled();
  });

  it("shows why a formula is wrong and does not save it", async () => {
    const { user, api, onComputedColumnsChange } = renderComputed({}, []);
    const {
      issues: [issue],
    } = await api().validateComputedColumn({
      ...TOTAL,
      formula: "=missing*2",
    });
    if (issue === undefined) throw new Error("The engine found no issue.");
    act(() => api().showComputedColumnEditor());

    await fillField(user, await findTitleField(), "Sum");
    await fillField(user, formulaField(), "=missing*2");

    expect(
      await screen.findAllByText(issue.message, { exact: false }),
    ).not.toHaveLength(0);
    expect(isDisabled(saveButton())).toBe(true);
    expect(onComputedColumnsChange).not.toHaveBeenCalled();
  });

  it("changes a column from its menu", async () => {
    const { user, cell, onComputedColumnsChange } = renderComputed();

    await choose(user, "Sum", HEADER_LABELS.editComputedColumn);
    expect(readValue(await findTitleField())).toBe("Sum");
    expect(readValue(formulaField())).toBe("=price*qty");
    await user.clear(formulaField());
    await fillField(user, formulaField(), "=price+qty");
    await user.click(saveButton());

    expect(cell(11, "sum").textContent).toBe("13");
    expect(onComputedColumnsChange.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({ field: "sum", formula: "=price+qty" }),
    ]);
  });

  it("deletes a column from its menu and brings it back with Ctrl+Z", async () => {
    const { user, cell, onComputedColumnsChange } = renderComputed();

    await choose(user, "Sum", HEADER_LABELS.deleteComputedColumn);
    expect(queryTitle("Sum")).toBeNull();
    expect(onComputedColumnsChange).toHaveBeenLastCalledWith([]);

    await user.click(cell(11, "name"));
    await user.keyboard("{Control>}z{/Control}");

    await waitFor(() => expect(queryTitle("Sum")).not.toBeNull());
    expect(cell(11, "sum").textContent).toBe("30");
  });

  it("offers no delete for a column with `editable: false`", async () => {
    const { user } = renderComputed({}, [{ ...TOTAL, editable: false }]);

    await openMenu(user, "Sum");

    expect(await screen.findByRole("menu")).toBeDefined();
    expect(
      screen.queryByRole("menuitem", {
        name: HEADER_LABELS.deleteComputedColumn,
      }),
    ).toBeNull();
  });

  it("has no computed column and no way to add one with `disableComputedColumns`", async () => {
    const { user } = renderComputed({ disableComputedColumns: true });
    expect(queryTitle("Sum")).toBeNull();

    await openMenu(user, "Price");

    expect(await screen.findByRole("menu")).toBeDefined();
    expect(
      screen.queryByRole("menuitem", {
        name: HEADER_LABELS.addComputedColumn,
      }),
    ).toBeNull();
  });
});
