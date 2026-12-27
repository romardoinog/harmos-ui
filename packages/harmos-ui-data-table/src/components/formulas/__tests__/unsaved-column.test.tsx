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
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Item = { id: number; name: string; price: number; qty: number };

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, name: "Apple", price: 10, qty: 3 },
  { id: 2, name: "Pear", price: 7, qty: 5 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
  { field: "price", headerName: "Price", type: "number" },
  { field: "qty", headerName: "Qty", type: "number" },
];

const SUM: ComputedColumn = {
  field: "sum",
  headerName: "Sum",
  formula: "=price*qty",
  type: "number",
};

const OTHER: ComputedColumn = {
  field: "other",
  headerName: "Other",
  formula: "=price+qty",
  type: "number",
};

const NEW = EDITING_LABELS.newComputedColumn;
const EXISTING = EDITING_LABELS.computedColumn;

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

/** The table with a part of the page before it, for a press around the table. */
function renderTable(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  const onChange = vi.fn<(next: ReadonlyArray<ComputedColumn>) => void>();
  render(
    <>
      <p>Around the table</p>
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        showToolbar
        apiRef={apiRef}
        onComputedColumnsChange={onChange}
        disableFormulaAutocomplete
        {...props}
      />
    </>,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user, onChange };
}

const renderWithSum = (model: ReadonlyArray<ComputedColumn> = [SUM]) =>
  renderTable({ initialState: { computedColumns: { model } } });

/** A controlled table whose app passes new column objects on each render. */
function renderControlled() {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  function App() {
    return (
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        showToolbar
        apiRef={apiRef}
        computedColumns={[{ ...SUM }]}
        disableFormulaAutocomplete
      />
    );
  }
  const { rerender } = render(<App />);
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user, renderAgain: () => rerender(<App />) };
}

const queryDialog = (name: string) => screen.queryByRole("dialog", { name });

const findDialog = (name: string) => screen.findByRole("dialog", { name });

const button = (name: string | RegExp) => screen.getByRole("button", { name });

const cell = (name: string) => screen.getByRole("gridcell", { name });

/** Gives a part that would close or open again the time to do so. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

const expectGone = (name: string) =>
  waitFor(() => expect(queryDialog(name)).toBeNull());

const getTrigger = () => button(HEADER_LABELS.addComputedColumn);

const titleField = () =>
  screen.getByRole("textbox", { name: EDITING_LABELS.computedColumnTitle });

const formulaField = () =>
  screen.getByLabelText(EDITING_LABELS.computedColumnFormula, {
    selector: "input, textarea",
  });

const descriptionField = () =>
  screen.getByRole("textbox", {
    name: EDITING_LABELS.computedColumnDescription,
  });

const typeField = () =>
  screen.getByRole("combobox", { name: EDITING_LABELS.computedColumnType });

function textOf(element: HTMLElement) {
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement
  ) {
    return element.value;
  }
  throw new Error("no text field");
}

/** The texts that the three fields of the open editor show. */
const shownTexts = () => ({
  title: textOf(titleField()),
  formula: textOf(formulaField()),
  description: textOf(descriptionField()),
});

const EMPTY_TEXTS = { title: "", formula: "", description: "" };

async function openNew(user: UserEvent) {
  await user.click(getTrigger());
  await findDialog(NEW);
}

async function openExisting(api: () => DataTableApi<Item>, field: string) {
  act(() => api().showComputedColumnEditor(field));
  await findDialog(EXISTING);
}

async function typeNew(user: UserEvent) {
  await user.type(titleField(), "Total");
  await user.type(formulaField(), "=price");
}

async function changeFormula(user: UserEvent, formula: string) {
  await user.clear(formulaField());
  await user.type(formulaField(), formula);
}

async function expectClosed(name: string) {
  await expectGone(name);
  await settle();
}

async function pressCell(user: UserEvent, name: string) {
  await user.click(cell("Apple"));
  await expectClosed(name);
}

describe("undo of the computed column in the editor", () => {
  const undoByApi = async (api: () => DataTableApi<Item>) => {
    await act(async () => {
      await api().history.undo();
    });
  };

  /** Adds the column as a step for undo, opens its editor, and takes the step back. */
  async function undoEditedColumn() {
    const table = renderTable();
    act(() => table.api().addComputedColumn(SUM, { undoable: true }));
    await openExisting(table.api, "sum");
    await undoByApi(table.api);
    await expectClosed(EXISTING);
    return table;
  }

  function expectNoEditor(api: () => DataTableApi<Item>) {
    expect(queryDialog(EXISTING)).toBeNull();
    expect(queryDialog(NEW)).toBeNull();
    expect(api().getState().computedColumnEditor).toBeNull();
    expect(getTrigger().getAttribute("aria-expanded")).toBe("false");
  }

  it("closes the editor in the state after an undo through the api", async () => {
    const { api } = await undoEditedColumn();

    expect(api().getComputedColumns()).toEqual([]);
    expectNoEditor(api);
  });

  it("closes the editor in the state after a click on Undo, for a column that Save added", async () => {
    const { api, user } = renderTable();
    await openNew(user);
    await user.type(titleField(), "Sum");
    await user.type(formulaField(), "=price*qty");
    await user.click(button(EDITING_LABELS.save));
    await expectClosed(NEW);
    const [added] = api().getComputedColumns();
    if (added === undefined) throw new Error("no computed column");
    await openExisting(api, added.field);

    await user.click(button(PANELS_LABELS.undo));

    await expectClosed(EXISTING);
    expect(api().getComputedColumns()).toEqual([]);
    expectNoEditor(api);
  });

  it("opens the editor of a new column with one click on the trigger after the undo", async () => {
    const { user } = await undoEditedColumn();

    await openNew(user);

    expect(getTrigger().getAttribute("aria-expanded")).toBe("true");
    expect(shownTexts()).toEqual(EMPTY_TEXTS);
  });

  it("brings the column back with a redo and opens no dialog", async () => {
    const { api } = await undoEditedColumn();

    await act(async () => {
      await api().history.redo();
    });
    await settle();

    expect(api().getComputedColumns()).toEqual([SUM]);
    expectNoEditor(api);
  });

  it("keeps the editor of a column open while another computed column is removed", async () => {
    const { api } = renderWithSum([SUM, OTHER]);
    await openExisting(api, "sum");
    const dialog = queryDialog(EXISTING);

    act(() => api().removeComputedColumn("other"));
    await settle();

    expect(queryDialog(EXISTING)).toBe(dialog);
    expect(api().getState().computedColumnEditor?.field).toBe("sum");
    expect(textOf(formulaField())).toBe("=price*qty");
  });
});

describe("unsaved text of the computed column editor", () => {
  it("shows the typed texts of a new column again after a press on a cell", async () => {
    const { user, onChange } = renderTable();
    await openNew(user);
    await typeNew(user);
    await user.type(descriptionField(), "Money");

    await pressCell(user, NEW);
    await openNew(user);

    expect(shownTexts()).toEqual({
      title: "Total",
      formula: "=price",
      description: "Money",
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each<{ way: string; close: (user: UserEvent) => Promise<void> }>([
    {
      way: "a press around the table",
      close: (user) => user.click(screen.getByText("Around the table")),
    },
    {
      way: "a second click on the trigger",
      close: (user) => user.click(getTrigger()),
    },
    { way: "Escape", close: (user) => user.keyboard("{Escape}") },
  ])("keeps the texts of a new column after $way", async ({ close }) => {
    const { user, onChange } = renderTable();
    await openNew(user);
    await typeNew(user);
    await user.type(descriptionField(), "Money");

    await close(user);
    await expectClosed(NEW);
    await openNew(user);

    expect(shownTexts()).toEqual({
      title: "Total",
      formula: "=price",
      description: "Money",
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    { action: "Cancel", label: EDITING_LABELS.cancel },
    { action: "Save", label: EDITING_LABELS.save },
  ])(
    "drops the restored texts of a new column with $action",
    async ({ label }) => {
      const { user } = renderTable();
      await openNew(user);
      await typeNew(user);
      await pressCell(user, NEW);
      await openNew(user);
      expect(textOf(titleField())).toBe("Total");

      await user.click(button(label));
      await expectClosed(NEW);
      await openNew(user);

      expect(shownTexts()).toEqual(EMPTY_TEXTS);
    },
  );

  it("keeps a changed formula of a column until Cancel", async () => {
    const { api, user, onChange } = renderWithSum();
    await openExisting(api, "sum");
    await changeFormula(user, "=price+qty");
    await pressCell(user, EXISTING);

    await openExisting(api, "sum");
    expect(textOf(formulaField())).toBe("=price+qty");

    await user.click(button(EDITING_LABELS.cancel));
    await expectClosed(EXISTING);
    await openExisting(api, "sum");

    expect(textOf(formulaField())).toBe("=price*qty");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps the text of a new column and of an existing one apart", async () => {
    const { api, user } = renderWithSum();
    await openNew(user);
    await typeNew(user);
    await pressCell(user, NEW);

    await openExisting(api, "sum");
    expect(shownTexts()).toEqual({
      title: "Sum",
      formula: "=price*qty",
      description: "",
    });
    await changeFormula(user, "=price+qty");
    await pressCell(user, EXISTING);

    await openNew(user);
    expect(shownTexts()).toEqual({
      title: "Total",
      formula: "=price",
      description: "",
    });
    await pressCell(user, NEW);

    await openExisting(api, "sum");
    expect(shownTexts()).toEqual({
      title: "Sum",
      formula: "=price+qty",
      description: "",
    });
  });

  it("keeps the text of one column out of the editor of another column", async () => {
    const { api, user } = renderWithSum([SUM, OTHER]);
    await openExisting(api, "sum");
    await changeFormula(user, "=price-qty");
    await pressCell(user, EXISTING);

    await openExisting(api, "other");
    expect(textOf(formulaField())).toBe("=price+qty");
    await pressCell(user, EXISTING);
    await openExisting(api, "sum");

    expect(textOf(formulaField())).toBe("=price-qty");
  });

  it("keeps the picked type of a new column", async () => {
    const { user } = renderTable();
    await openNew(user);
    await user.click(typeField());
    await user.click(
      await screen.findByRole("option", {
        name: EDITING_LABELS.computedColumnTypes.string,
      }),
    );
    await settle();

    await pressCell(user, NEW);
    await openNew(user);

    expect(typeField().textContent).toBe(
      EDITING_LABELS.computedColumnTypes.string,
    );
  });

  it("shows the saved formula if the column has changed since the text was typed", async () => {
    const { api, user } = renderWithSum();
    await openExisting(api, "sum");
    await changeFormula(user, "=price+qty");
    await pressCell(user, EXISTING);

    act(() => api().updateComputedColumn("sum", { formula: "=price-qty" }));
    await openExisting(api, "sum");

    expect(textOf(formulaField())).toBe("=price-qty");
  });

  it("saves the restored texts of a new column", async () => {
    const { user, onChange } = renderTable();
    await openNew(user);
    await typeNew(user);
    await pressCell(user, NEW);
    await openNew(user);

    await user.click(button(EDITING_LABELS.save));
    await expectClosed(NEW);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({ headerName: "Total", formula: "=price" }),
    ]);
  });

  it("saves the restored formula of an existing column", async () => {
    const { api, user, onChange } = renderWithSum();
    await openExisting(api, "sum");
    await changeFormula(user, "=price+qty");
    await pressCell(user, EXISTING);
    await openExisting(api, "sum");

    const dialog = within(await findDialog(EXISTING));
    await user.click(dialog.getByRole("button", { name: EDITING_LABELS.save }));
    await expectClosed(EXISTING);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({ headerName: "Sum", formula: "=price+qty" }),
    ]);
  });

  it("keeps a changed formula while the app passes new column objects with the same content", async () => {
    const { api, user, renderAgain } = renderControlled();
    await openExisting(api, "sum");
    await changeFormula(user, "=price+qty");
    await pressCell(user, EXISTING);

    renderAgain();
    await openExisting(api, "sum");

    expect(textOf(formulaField())).toBe("=price+qty");
  });

  it("shows the formula that changed while the editor was open, after typing only a description", async () => {
    const { api, user } = renderWithSum();
    await openExisting(api, "sum");

    act(() => api().updateComputedColumn("sum", { formula: "=price-qty" }));
    await user.type(descriptionField(), "Money");
    await pressCell(user, EXISTING);
    await openExisting(api, "sum");

    expect(textOf(formulaField())).toBe("=price-qty");
  });
});
