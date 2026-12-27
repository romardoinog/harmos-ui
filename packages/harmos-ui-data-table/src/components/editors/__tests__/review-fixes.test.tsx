import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../use-formula-editor-preload";

interface Person {
  id: number;
  name: string;
  age: number;
}

const PEOPLE: ReadonlyArray<Person> = [{ id: 1, name: "Ann", age: 31 }];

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

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

/** Renders the table with a button outside of it, for a click elsewhere. */
function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <>
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={[NAME, AGE]}
        apiRef={apiRef}
        {...props}
      />
      <button type="button">Elsewhere</button>
    </>,
  );

  function api() {
    const { current } = apiRef;
    if (current == null) throw new Error("The table gave no api.");
    return current;
  }

  function cell(field: string) {
    const element = api().getCellElement(1, field);
    if (element == null) throw new Error(`There is no cell ${field}.`);
    return element;
  }

  const elsewhere = () => screen.getByRole("button", { name: "Elsewhere" });

  return { user, api, cell, elsewhere };
}

const editor = (title: string) =>
  screen.getByLabelText<HTMLInputElement>(EDITING_LABELS.editCell(title));

const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("an editor while its save runs", () => {
  it.each([
    { editMode: "cell" as const, title: "Name", saved: "abc" },
    { editMode: "row" as const, title: "Name", saved: "abc" },
    { editMode: "row" as const, title: "Age", saved: "31" },
  ])(
    "takes no text in the $title editor with editMode $editMode",
    async ({ editMode, title, saved }) => {
      let finish = () => {};
      const processRowUpdate = vi.fn(
        (newRow: Person) =>
          new Promise<Person>((resolve) => {
            finish = () => resolve(newRow);
          }),
      );
      const { user, cell } = renderPeople({ editMode, processRowUpdate });
      await user.dblClick(cell("name"));
      await user.clear(editor("Name"));
      await user.keyboard("abc{Enter}");
      await waitFor(() => expect(processRowUpdate).toHaveBeenCalled());

      await user.type(editor(title), "9");

      expect(editor(title).value).toBe(saved);
      await act(async () => finish());
    },
  );
});

/** An editor with a list. It closes the list when the focus leaves, as a `Select` does. */
const LIST_EDITOR: DataTableColumn<Person> = {
  ...NAME,
  renderEditCell: () => (
    <button
      type="button"
      aria-expanded="true"
      onBlur={({ currentTarget }) => {
        queueMicrotask(() =>
          currentTarget.setAttribute("aria-expanded", "false"),
        );
      }}
    >
      Pick a name
    </button>
  ),
};

describe("an edit that ends because the focus left", () => {
  const openList = () => screen.getByRole("button", { name: "Pick a name" });

  const WAYS = [
    {
      way: "an open list",
      column: LIST_EDITOR,
      async enter(_user: UserEvent) {
        await waitFor(() => expect(document.activeElement).toBe(openList()));
      },
    },
    {
      way: "the formula bar",
      column: NAME,
      async enter(user: UserEvent) {
        await user.click(
          await screen.findByLabelText(EDITING_LABELS.formulaBar, {
            selector: "textarea",
          }),
        );
      },
    },
  ];

  const MODES = [
    { editMode: "cell" as const, reason: "cellFocusOut" },
    { editMode: "row" as const, reason: "rowFocusOut" },
  ];

  const CASES = WAYS.flatMap((way) =>
    MODES.map((mode) => ({ ...way, ...mode })),
  );

  it.each(CASES)(
    "reports $reason from $way, so the app can keep the edit open",
    async ({ column, enter, editMode, reason }) => {
      const onStop = vi.fn(
        (
          params: { reason: string },
          event: { defaultTablePrevented?: boolean } | null,
        ) => {
          if (params.reason === reason && event != null) {
            event.defaultTablePrevented = true;
          }
        },
      );
      const { user, api, cell, elsewhere } = renderPeople({
        columns: [column, AGE],
        editMode,
        showFormulaBar: true,
        onCellEditStop: onStop,
        onRowEditStop: onStop,
      });
      await user.dblClick(cell("name"));
      await enter(user);

      await user.click(elsewhere());
      await settle();

      expect(onStop.mock.lastCall?.[0]).toMatchObject({ reason });
      expect(onStop.mock.lastCall?.[1]).not.toBeNull();
      expect(api().getCellMode(1, "name")).toBe("edit");
    },
  );
});
