import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Person {
  id: number;
  name: string;
  age: number;
  notes: string;
  joined: Date;
  seen: Date;
  active: boolean;
  role: string;
  tags: Array<string>;
  city: string;
  code: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  {
    id: 1,
    name: "Ann",
    age: 31,
    notes: "First",
    joined: new Date(2024, 2, 1),
    seen: new Date(2024, 2, 1, 9, 30),
    active: true,
    role: "dev",
    tags: ["red"],
    city: "Oslo",
    code: "A1",
  },
  {
    id: 2,
    name: "Ben",
    age: 42,
    notes: "Second",
    joined: new Date(2023, 6, 15),
    seen: new Date(2023, 6, 15, 18, 0),
    active: false,
    role: "ops",
    tags: [],
    city: "Rome",
    code: "B2",
  },
  {
    id: 3,
    name: "Cid",
    age: 53,
    notes: "Third",
    joined: new Date(2022, 0, 5),
    seen: new Date(2022, 0, 5, 12, 0),
    active: true,
    role: "dev",
    tags: ["blue"],
    city: "Lima",
    code: "C3",
  },
];

const NAME: DataTableColumn<Person> = {
  field: "name",
  headerName: "Name",
  editable: true,
};

const AGE: DataTableColumn<Person> = {
  field: "age",
  headerName: "Age",
  type: "number",
  editable: true,
};

const ROLES = [
  { value: "dev", label: "Developer" },
  { value: "ops", label: "Operator" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  NAME,
  AGE,
  { field: "notes", headerName: "Notes", type: "longText", editable: true },
  { field: "joined", headerName: "Joined", type: "date", editable: true },
  { field: "seen", headerName: "Seen", type: "dateTime", editable: true },
  { field: "active", headerName: "Active", type: "boolean", editable: true },
  {
    field: "role",
    headerName: "Role",
    type: "singleSelect",
    valueOptions: ROLES,
    editable: true,
  },
  {
    field: "tags",
    headerName: "Tags",
    type: "multiSelect",
    valueOptions: ["red", "blue"],
    editable: true,
  },
  { field: "city", headerName: "City" },
  { field: "code", headerName: "Code", type: "custom", editable: true },
];

afterEach(cleanup);

function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  const processRowUpdate = vi.fn((newRow: Person) => newRow);
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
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

  return { user, api, cell, processRowUpdate };
}

const editor = (title: string) =>
  screen.getByLabelText(EDITING_LABELS.editCell(title));

const queryEditor = (title: string) =>
  screen.queryByLabelText(EDITING_LABELS.editCell(title));

const combobox = (title: string) =>
  screen.getByRole("combobox", { name: EDITING_LABELS.editCell(title) });

function readValue(element: HTMLElement) {
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement
  ) {
    return element.value;
  }
  throw new Error("The editor is not a text field.");
}

const waitForClosed = (title: string) =>
  waitFor(() => expect(queryEditor(title)).toBeNull());

const waitForFocus = (element: () => HTMLElement) =>
  waitFor(() => expect(document.activeElement).toBe(element()));

/** Waits for what the table still does on its own after a key. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

async function replaceText(user: UserEvent, title: string, text: string) {
  await user.clear(editor(title));
  await user.keyboard(text);
}

describe("editors by column type", () => {
  it.each<{
    field: string;
    title: string;
    role: "textbox" | "checkbox" | "combobox" | null;
  }>([
    { field: "name", title: "Name", role: "textbox" },
    { field: "notes", title: "Notes", role: "textbox" },
    { field: "age", title: "Age", role: null },
    { field: "joined", title: "Joined", role: null },
    { field: "seen", title: "Seen", role: null },
    { field: "active", title: "Active", role: "checkbox" },
    { field: "role", title: "Role", role: "combobox" },
    { field: "tags", title: "Tags", role: "combobox" },
    { field: "code", title: "Code", role: "textbox" },
  ])("opens a named editor in the $field column", async (column) => {
    const { user, cell } = renderPeople();
    expect(queryEditor(column.title)).toBeNull();

    await user.dblClick(cell(1, column.field));

    const found =
      column.role == null
        ? editor(column.title)
        : screen.getByRole(column.role, {
            name: EDITING_LABELS.editCell(column.title),
          });
    expect(found).toBeDefined();
  });

  it.each([
    { field: "name", title: "Name", typed: "Anna", saved: "Anna" },
    {
      field: "notes",
      title: "Notes",
      typed: "Top{Shift>}{Enter}{/Shift}End",
      saved: "Top\nEnd",
    },
    { field: "age", title: "Age", typed: "45", saved: 45 },
    { field: "code", title: "Code", typed: "Z9", saved: "Z9" },
  ])(
    "saves the text typed in the $field column",
    async ({ field, title, typed, saved }) => {
      const { user, cell, processRowUpdate } = renderPeople();

      await user.dblClick(cell(1, field));
      await replaceText(user, title, `${typed}{Enter}`);

      await waitForClosed(title);
      expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({
        [field]: saved,
      });
    },
  );

  it("saves the state of the checkbox of a boolean cell", async () => {
    const { user, cell, processRowUpdate } = renderPeople();

    await user.dblClick(cell(1, "active"));
    await user.click(
      screen.getByRole("checkbox", {
        name: EDITING_LABELS.editCell("Active"),
      }),
    );
    await user.click(cell(2, "city"));

    await waitForClosed("Active");
    expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({
      active: false,
    });
  });

  it.each([
    {
      field: "role",
      title: "Role",
      option: "Operator",
      expected: { role: "ops" },
      opensItself: true,
    },
    {
      field: "tags",
      title: "Tags",
      option: "blue",
      expected: { tags: ["red", "blue"] },
      opensItself: false,
    },
  ])(
    "saves the option picked in the $field column",
    async ({ field, title, option, expected, opensItself }) => {
      const { user, api, cell, processRowUpdate } = renderPeople();

      await user.dblClick(cell(1, field));
      // A second click would close a list that the editor opened on its own.
      if (!opensItself) await user.click(combobox(title));
      await user.click(await screen.findByRole("option", { name: option }));
      act(() => api().stopCellEditMode({ id: 1, field }));

      await waitFor(() =>
        expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject(expected),
      );
    },
  );

  it("offers the options that `valueOptions` returns for the row", async () => {
    const { user, cell } = renderPeople({
      columns: [
        {
          field: "role",
          headerName: "Role",
          type: "singleSelect",
          editable: true,
          valueOptions: ({ row }) =>
            row?.id === 2 ? ["ops", "Analyst"] : ["dev", "Designer"],
        },
      ],
    });

    await user.dblClick(cell(2, "role"));

    expect(
      await screen.findByRole("option", { name: "Analyst" }),
    ).toBeDefined();
    expect(screen.queryByRole("option", { name: "Designer" })).toBeNull();
  });
});

describe("start of an edit", () => {
  it.each([
    { key: "{Enter}", start: "Ann" },
    { key: "{Backspace}", start: "" },
    { key: "{Delete}", start: "" },
    { key: "z", start: "z" },
  ])(
    "starts with the value '$start' after the key $key",
    async ({ key, start }) => {
      const { user, cell } = renderPeople();

      await user.click(cell(1, "name"));
      await user.keyboard(key);

      await waitForFocus(() => editor("Name"));
      expect(readValue(editor("Name"))).toBe(start);
    },
  );

  it("edits only the cell that was double-clicked", async () => {
    const { user, cell } = renderPeople();

    await user.dblClick(cell(1, "name"));

    expect(editor("Name")).toBeDefined();
    expect(queryEditor("Age")).toBeNull();
  });

  it.each<{
    reason: string;
    field: string;
    title: string;
    props: Partial<DataTableProps<Person>>;
  }>([
    {
      reason: "the column is not editable",
      field: "city",
      title: "City",
      props: {},
    },
    {
      reason: "`isCellEditable` refuses the cell",
      field: "name",
      title: "Name",
      props: { isCellEditable: ({ id }) => id !== 1 },
    },
  ])("opens no editor if $reason", async ({ field, title, props }) => {
    const { user, cell } = renderPeople(props);

    await user.dblClick(cell(1, field));
    await user.keyboard("{Enter}");

    expect(queryEditor(title)).toBeNull();
    await user.dblClick(cell(2, "age"));
    expect(editor("Age")).toBeDefined();
  });

  it("shows the editor after `startCellEditMode`", () => {
    const { api } = renderPeople();

    act(() => api().startCellEditMode({ id: 2, field: "name" }));

    expect(readValue(editor("Name"))).toBe("Ben");
  });

  it("shows the editor of a controlled `cellModesModel`", () => {
    renderPeople({ cellModesModel: { 3: { name: { mode: "edit" } } } });

    expect(readValue(editor("Name"))).toBe("Cid");
  });
});

describe("stop of an edit", () => {
  it("throws the text away on Escape and keeps the focus on the cell", async () => {
    const { user, cell, processRowUpdate } = renderPeople();

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna{Escape}");

    await waitForClosed("Name");
    expect(cell(1, "name").textContent).toBe("Ann");
    expect(processRowUpdate).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(readValue(editor("Name"))).toBe("Ann");
  });

  it.each<{
    way: string;
    leave: (user: UserEvent, other: HTMLElement) => Promise<void>;
  }>([
    { way: "Enter", leave: (user) => user.keyboard("{Enter}") },
    { way: "Tab", leave: (user) => user.tab() },
    {
      way: "a click on another cell",
      leave: (user, other) => user.click(other),
    },
  ])("saves the value and closes the editor on $way", async ({ leave }) => {
    const { user, cell, processRowUpdate } = renderPeople();

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna");
    await leave(user, cell(3, "city"));

    await waitForClosed("Name");
    expect(cell(1, "name").textContent).toBe("Anna");
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
  });

  it("moves the focus to the cell below after Enter", async () => {
    const { user, cell } = renderPeople();

    await user.dblClick(cell(1, "name"));
    await user.keyboard("{Enter}");

    await waitForFocus(() => cell(2, "name"));
    expect(queryEditor("Name")).toBeNull();
  });
});

describe("row editing", () => {
  it("opens each editable cell of the row and focuses the clicked one", async () => {
    const { user, cell } = renderPeople({ editMode: "row" });

    await user.dblClick(cell(1, "age"));

    await waitForFocus(() => editor("Age"));
    // `editor` throws for two matches, so no other row has an editor.
    expect(editor("Name")).toBeDefined();
    expect(combobox("Role")).toBeDefined();
    expect(queryEditor("City")).toBeNull();
  });

  it("moves between the editors with Tab and saves the row once on Enter", async () => {
    const { user, cell, processRowUpdate } = renderPeople({ editMode: "row" });

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna");
    await user.tab();

    await waitForFocus(() => editor("Age"));
    expect(processRowUpdate).not.toHaveBeenCalled();
    await replaceText(user, "Age", "45{Enter}");

    await waitForClosed("Name");
    expect(queryEditor("Age")).toBeNull();
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({
      name: "Anna",
      age: 45,
    });
  });

  it("throws the whole row away on Escape", async () => {
    const { user, cell, processRowUpdate } = renderPeople({ editMode: "row" });

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna");
    await replaceText(user, "Age", "45{Escape}");

    await waitForClosed("Name");
    expect(cell(1, "name").textContent).toBe("Ann");
    expect(cell(1, "age").textContent).toBe("31");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("saves the row after a click on another row", async () => {
    const { user, cell, processRowUpdate } = renderPeople({ editMode: "row" });

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna");
    await user.click(cell(3, "city"));

    await waitForClosed("Name");
    expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({ name: "Anna" });
  });
});

describe("a check that fails", () => {
  const MESSAGE = "Name is required";

  it.each<{
    kind: string;
    check: NonNullable<DataTableColumn<Person>["preProcessEditCellProps"]>;
  }>([
    {
      kind: "a check",
      check: ({ props }) => ({
        ...props,
        error: props.value === "" ? MESSAGE : null,
      }),
    },
    {
      kind: "an async check",
      check: ({ props }) =>
        Promise.resolve({
          ...props,
          error: props.value === "" ? MESSAGE : null,
        }),
    },
  ])(
    "shows the message of $kind and saves only a fixed value",
    async ({ check }) => {
      const { user, cell, processRowUpdate } = renderPeople({
        columns: [{ ...NAME, preProcessEditCellProps: check }, AGE],
      });

      await user.dblClick(cell(1, "name"));
      await replaceText(user, "Name", "{Enter}");

      expect(await screen.findByText(MESSAGE)).toBeDefined();
      expect(editor("Name")).toBeDefined();
      expect(processRowUpdate).not.toHaveBeenCalled();

      await user.type(editor("Name"), "Al");
      await waitFor(() => expect(screen.queryByText(MESSAGE)).toBeNull());
      await user.keyboard("{Enter}");

      await waitForClosed("Name");
      expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({ name: "Al" });
    },
  );
});

describe("save", () => {
  it("keeps the editor open after a rejected save and reports the error", async () => {
    const failure = new Error("The server is down.");
    const onProcessRowUpdateError = vi.fn();
    const { user, cell } = renderPeople({
      processRowUpdate: () => Promise.reject(failure),
      onProcessRowUpdateError,
    });

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna{Enter}");

    await waitFor(() =>
      expect(onProcessRowUpdateError).toHaveBeenCalledWith(failure),
    );
    expect(readValue(editor("Name"))).toBe("Anna");

    await user.click(editor("Name"));
    await user.keyboard("{Escape}");
    await waitForClosed("Name");
    expect(cell(1, "name").textContent).toBe("Ann");
  });

  it("shows the row that `processRowUpdate` returns", async () => {
    const { user, cell } = renderPeople({
      processRowUpdate: (newRow) => ({
        ...newRow,
        name: newRow.name.toUpperCase(),
      }),
    });

    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna{Enter}");

    await waitFor(() => expect(cell(1, "name").textContent).toBe("ANNA"));
  });
});

describe("renderEditCell", () => {
  it("gets the draft and the error, and saves what it sets", async () => {
    const column: DataTableColumn<Person> = {
      ...NAME,
      preProcessEditCellProps: ({ props }) => ({
        ...props,
        error: String(props.value).endsWith("!!") ? "Too loud" : null,
      }),
      renderEditCell: ({ id, field, value, error, tabIndex, api }) => (
        <>
          <button
            type="button"
            tabIndex={tabIndex}
            onClick={() => {
              void api.setEditCellValue({ id, field, value: `${value}!` });
            }}
          >
            {`Shout ${String(value)}`}
          </button>
          {error ? <span>{String(error)}</span> : null}
        </>
      ),
    };
    const { user, api, cell, processRowUpdate } = renderPeople({
      columns: [column, AGE],
    });

    await user.dblClick(cell(1, "name"));
    await user.click(screen.getByRole("button", { name: "Shout Ann" }));
    await user.click(screen.getByRole("button", { name: "Shout Ann!" }));
    expect(screen.getByText("Too loud")).toBeDefined();

    act(() =>
      api().stopCellEditMode({
        id: 1,
        field: "name",
        ignoreModifications: true,
      }),
    );
    await user.dblClick(cell(1, "name"));
    await user.click(screen.getByRole("button", { name: "Shout Ann" }));
    act(() => api().stopCellEditMode({ id: 1, field: "name" }));

    await waitFor(() =>
      expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({
        name: "Ann!",
      }),
    );
  });
});

describe("undo and redo of an edit", () => {
  async function renameFirst(table: ReturnType<typeof renderPeople>) {
    const { user, cell } = table;
    await user.dblClick(cell(1, "name"));
    await replaceText(user, "Name", "Anna{Enter}");
    await waitForFocus(() => cell(2, "name"));
  }

  it.each([
    { undo: "{Control>}z{/Control}", redo: "{Control>}y{/Control}" },
    {
      undo: "{Control>}z{/Control}",
      redo: "{Control>}{Shift>}z{/Shift}{/Control}",
    },
    { undo: "{Meta>}z{/Meta}", redo: "{Meta>}{Shift>}z{/Shift}{/Meta}" },
  ])("undoes with $undo and redoes with $redo", async ({ undo, redo }) => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const table = renderPeople({ onUndo, onRedo });
    const { user, cell } = table;
    await renameFirst(table);

    await user.keyboard(undo);
    await waitFor(() => expect(cell(1, "name").textContent).toBe("Ann"));
    await waitFor(() => expect(onUndo).toHaveBeenCalledTimes(1));

    await user.keyboard(redo);
    await waitFor(() => expect(cell(1, "name").textContent).toBe("Anna"));
    await waitFor(() => expect(onRedo).toHaveBeenCalledTimes(1));
  });

  it("does not undo with `historyStackSize` 0", async () => {
    const onUndo = vi.fn();
    const table = renderPeople({ historyStackSize: 0, onUndo });
    await renameFirst(table);

    await table.user.keyboard("{Control>}z{/Control}");
    await settle();

    expect(table.cell(1, "name").textContent).toBe("Anna");
    expect(onUndo).not.toHaveBeenCalled();
  });

  it("leaves the saved rows alone for Ctrl+Z inside of an editor", async () => {
    const onUndo = vi.fn();
    const table = renderPeople({ onUndo });
    const { user, cell } = table;
    await renameFirst(table);

    await user.dblClick(cell(2, "name"));
    await user.keyboard("{Control>}z{/Control}{Escape}");

    await waitForClosed("Name");
    expect(cell(1, "name").textContent).toBe("Anna");
    expect(onUndo).not.toHaveBeenCalled();
  });
});
