import { createRef } from "react";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Person {
  id: number;
  first: string;
  second: string;
  age: number;
  city: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, first: "Ann", second: "Nan", age: 31, city: "Oslo" },
  { id: 2, first: "Ben", second: "Neb", age: 42, city: "Rome" },
  { id: 3, first: "Cid", second: "Dic", age: 53, city: "Lima" },
];

const PINNED: Person = {
  id: 9,
  first: "Zed",
  second: "Dez",
  age: 1,
  city: "Bern",
};

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "first", headerName: "First", editable: true },
  { field: "second", headerName: "Second", editable: true },
  { field: "age", headerName: "Age", type: "number", editable: true },
  { field: "city", headerName: "City" },
];

afterEach(cleanup);

function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      cellSelection
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("The table gave no api.");
    return apiRef.current;
  };
  const cell = (id: number, field: string) => {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  };
  const selectedRows = () => [...api().getSelectedRows().keys()];
  const selectedCells = () =>
    api()
      .getSelectedCellsAsArray()
      .map(({ id, field }) => `${id}:${field}`)
      .toSorted();
  const focusedCell = () => {
    const { focused } = api().getState();
    return focused?.kind === "cell" ? `${focused.id}:${focused.field}` : null;
  };
  return { user, api, cell, selectedRows, selectedCells, focusedCell };
}

describe("a click on a cell with `cellSelection`", () => {
  it.each([
    { name: "a click", key: null, checkboxSelection: false },
    { name: "a Control click", key: "Control", checkboxSelection: false },
    { name: "a Shift click", key: "Shift", checkboxSelection: false },
    { name: "a click beside checkboxes", key: null, checkboxSelection: true },
  ])("selects no row with $name", async ({ key, checkboxSelection }) => {
    const { user, cell, selectedRows } = renderPeople({ checkboxSelection });
    await user.click(cell(1, "first"));

    if (key != null) await user.keyboard(`{${key}>}`);
    await user.click(cell(2, "second"));
    if (key != null) await user.keyboard(`{/${key}}`);

    expect(selectedRows()).toEqual([]);
  });

  it("copies only the clicked cell with Ctrl+C", async () => {
    const onClipboardCopy = vi.fn<(text: string) => void>();
    const { user, cell } = renderPeople({ onClipboardCopy });
    await user.click(cell(2, "second"));

    await user.keyboard("{Control>}c{/Control}");

    expect(onClipboardCopy.mock.lastCall?.[0]).toBe("Neb");
  });

  it("pastes into the clicked cell with Ctrl+V", async () => {
    const { user, cell } = renderPeople();
    await navigator.clipboard.writeText("Zoe");
    await user.click(cell(2, "second"));

    await user.keyboard("{Control>}v{/Control}");

    await waitFor(() => expect(cell(2, "second").textContent).toBe("Zoe"));
    expect(cell(2, "first").textContent).toBe("Ben");
  });

  it("still selects the row with its checkbox, and keeps it", async () => {
    const { user, cell, selectedRows } = renderPeople({
      checkboxSelection: true,
    });
    const row = cell(2, "first").closest<HTMLElement>('[role="row"]');
    if (row == null) throw new Error("The cell has no row.");

    await user.click(
      within(row).getByRole("checkbox", { name: SHELL_LABELS.selectRow }),
    );
    expect(selectedRows()).toEqual([2]);

    await user.click(cell(1, "first"));
    expect(selectedRows()).toEqual([2]);
  });
});

describe("a Shift click on a pinned row", () => {
  it.each([
    {
      edge: "bottom",
      pinnedRows: { bottom: [PINNED] },
      from: 1,
      rows: [1, 2, 3, 9],
    },
    { edge: "top", pinnedRows: { top: [PINNED] }, from: 2, rows: [9, 1, 2] },
  ])(
    "grows the range to the $edge row, or changes nothing",
    async ({ pinnedRows, from, rows }) => {
      const table = renderPeople({
        pinnedRows,
        disableRowSelectionOnClick: true,
      });
      const { user, cell, selectedCells, focusedCell } = table;
      await user.click(cell(from, "first"));

      await user.keyboard("{Shift>}");
      await user.click(cell(9, "second"));
      await user.keyboard("{/Shift}");

      const start = `${from}:first`;
      const grown = rows.flatMap((id) => [`${id}:first`, `${id}:second`]);
      expect([
        { selected: [start], focus: start },
        { selected: grown.toSorted(), focus: "9:second" },
      ]).toContainEqual({ selected: selectedCells(), focus: focusedCell() });
    },
  );
});

const handles = () => screen.queryAllByLabelText(EDITING_LABELS.fillHandle);

const handlesIn = (element: HTMLElement) =>
  within(element).queryAllByLabelText(EDITING_LABELS.fillHandle);

function renderFill() {
  return renderPeople({
    cellSelectionFillHandle: true,
    disableRowSelectionOnClick: true,
  });
}

describe("the fill handle after an arrow key", () => {
  it("stands at the focused cell", async () => {
    const { user, cell } = renderFill();
    await user.click(cell(1, "first"));

    await user.keyboard("{ArrowDown}");

    expect(handlesIn(cell(2, "first"))).toHaveLength(1);
    expect(handles()).toHaveLength(1);
  });

  it("goes away at a cell that cannot be edited", async () => {
    const { user, cell } = renderFill();
    await user.click(cell(1, "age"));

    await user.keyboard("{ArrowRight}");

    expect(handles()).toHaveLength(0);
  });

  it("stays at a selected block while the focus moves", async () => {
    const { user, cell } = renderFill();
    await user.click(cell(1, "first"));

    await user.keyboard("{Shift>}{ArrowDown}{/Shift}{ArrowUp}");

    expect(handlesIn(cell(2, "first"))).toHaveLength(1);
    expect(handles()).toHaveLength(1);
  });

  it("fills with the value of the focused cell when dragged", async () => {
    const { user, cell } = renderFill();
    await user.click(cell(1, "first"));
    await user.keyboard("{ArrowDown}");
    const [handle] = handlesIn(cell(2, "first"));
    if (handle === undefined) throw new Error("No handle at the focused cell.");

    await user.pointer([
      { keys: "[MouseLeft>]", target: handle },
      { target: cell(3, "first") },
      { keys: "[/MouseLeft]" },
    ]);

    await waitFor(() => expect(cell(3, "first").textContent).toBe("Ben"));
  });
});
