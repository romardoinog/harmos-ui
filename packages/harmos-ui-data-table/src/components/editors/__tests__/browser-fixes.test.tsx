import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { isEditorFloating } from "../get-editor-kind";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [{ id: 1, name: "Ann", age: 31 }];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", editable: true },
  { field: "age", headerName: "Age", type: "number", editable: true },
];

afterEach(cleanup);

function renderPeople(props: Partial<DataTableProps<Person>>) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
    />,
  );
  const cell = (field: string) => {
    const element = apiRef.current?.getCellElement(1, field) ?? null;
    if (element == null) throw new Error(`There is no cell ${field}.`);
    return element;
  };
  return { user, cell };
}

const editor = (title: string) =>
  screen.getByLabelText(EDITING_LABELS.editCell(title));

const savingMarks = () =>
  screen.queryAllByRole("progressbar", { name: EDITING_LABELS.savingValue });

/** Changes the name of the first row and starts the save with Enter. */
async function saveName({ user, cell }: ReturnType<typeof renderPeople>) {
  await user.dblClick(cell("name"));
  await user.clear(editor("Name"));
  await user.type(editor("Name"), "Anna{Enter}");
}

describe("the circle of a slow save", () => {
  it.each(
    (["cell", "row"] as const).flatMap((editMode) => [
      { editMode, result: "save", fails: false },
      { editMode, result: "failure", fails: true },
    ]),
  )(
    "shows once in $editMode mode and goes away after the $result",
    async ({ editMode, fails }) => {
      let finish: () => void = () => {};
      const processRowUpdate = (newRow: Person) =>
        new Promise<Person>((resolve, reject) => {
          finish = () => {
            if (fails) reject(new Error("The server is down."));
            else resolve(newRow);
          };
        });
      const table = renderPeople({
        editMode,
        processRowUpdate,
        onProcessRowUpdateError: () => {},
      });

      await saveName(table);
      await waitFor(() => expect(savingMarks()).toHaveLength(1));

      await act(async () => finish());

      await waitFor(() => expect(savingMarks()).toHaveLength(0));
    },
  );
});

describe("a failing save of a row", () => {
  it("keeps the row in edit with the typed texts and reports the error", async () => {
    const failure = new Error("The server is down.");
    const onProcessRowUpdateError = vi.fn();
    const { user, cell } = renderPeople({
      editMode: "row",
      processRowUpdate: () => Promise.reject(failure),
      onProcessRowUpdateError,
    });

    await user.dblClick(cell("name"));
    await user.clear(editor("Name"));
    await user.type(editor("Name"), "Anna");
    await user.clear(editor("Age"));
    await user.type(editor("Age"), "40{Enter}");

    await waitFor(() =>
      expect(onProcessRowUpdateError).toHaveBeenCalledWith(failure),
    );
    expect(editor("Name")).toHaveProperty("value", "Anna");
    expect(editor("Age")).toHaveProperty("value", "40");
  });
});

function setup(props: Partial<DataTableProps>) {
  return createTable({
    label: "Notes",
    columns: [
      { field: "notes", type: "longText", editable: true },
      { field: "more", type: "longText", editable: true },
    ],
    rows: [
      { id: 1, notes: "a", more: "b" },
      { id: 2, notes: "c", more: "d" },
    ],
    ...props,
  }).table;
}

describe("isEditorFloating", () => {
  const CELL = { id: 1, field: "notes" };

  it("is true for a long text in a table and false in cards", () => {
    expect(isEditorFloating(setup({}), CELL, "a")).toBe(true);
    expect(isEditorFloating(setup({ layout: "cards" }), CELL, "a")).toBe(false);
  });

  it("is true in row mode only for the cell with the focus", () => {
    const table = setup({ editMode: "row" });
    table.api.setCellFocus(1, "notes");

    expect(isEditorFloating(table, CELL, "a")).toBe(true);
    expect(isEditorFloating(table, { id: 1, field: "more" }, "b")).toBe(false);
    expect(isEditorFloating(table, { id: 2, field: "notes" }, "c")).toBe(false);
  });
});
