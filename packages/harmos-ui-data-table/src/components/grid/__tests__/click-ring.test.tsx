import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Person = { id: number; name: string; city: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", city: "Oslo" },
  { id: 2, name: "Bob", city: "Rome" },
];

/** A column that a person can edit, and one that a person can only read. */
const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", editable: true },
  { field: "city", headerName: "City" },
];

const READ_ONLY: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "city", headerName: "City" },
];

const OUTLINE = "focus:outline-(length:--focus-width)";

// An edit that opens without the code of the formula editor keeps the field for a text.
beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      {...props}
    />,
  );
}

const hasRing = (name: string) =>
  screen.getByRole("gridcell", { name }).hasAttribute("data-click-ring");

const readRings = () => ({
  Alice: hasRing("Alice"),
  Oslo: hasRing("Oslo"),
  Bob: hasRing("Bob"),
  Rome: hasRing("Rome"),
});

describe("outline of a cell after a click", () => {
  it.each<[string, Partial<DataTableProps<Person>>, Array<boolean>]>([
    ["only the cells of an editable column", {}, [true, false, true, false]],
    [
      "no cell that isCellEditable rejects",
      { isCellEditable: ({ id }) => id !== 1 },
      [false, false, true, false],
    ],
    [
      "every cell with cellSelection",
      { cellSelection: true },
      [true, true, true, true],
    ],
    [
      "no cell without editable and cellSelection",
      { columns: READ_ONLY },
      [false, false, false, false],
    ],
  ])("shows on %s", (_case, props, [alice, oslo, bob, rome]) => {
    renderTable(props);

    expect(readRings()).toEqual({
      Alice: alice,
      Oslo: oslo,
      Bob: bob,
      Rome: rome,
    });
  });

  it("does not show on a cell of the list view", () => {
    renderTable({
      listView: true,
      listViewColumn: {
        field: "name",
        renderCell: ({ row }) => row.name,
      },
      cellSelection: true,
    });

    const cells = screen.getAllByRole("gridcell");

    expect(cells).toHaveLength(2);
    for (const cell of cells) {
      expect(cell.hasAttribute("data-click-ring")).toBe(false);
    }
  });

  it("draws the outline for the keyboard, and for a click only with the mark", () => {
    renderTable();

    const cells = screen.getAllByRole("gridcell");

    expect(cells).toHaveLength(4);
    for (const { classList } of cells) {
      expect(
        classList.contains("focus-visible:outline-(length:--focus-width)"),
      ).toBe(true);
      expect(classList.contains(`data-click-ring:${OUTLINE}`)).toBe(true);
      expect(classList.contains(OUTLINE)).toBe(false);
    }
  });

  it("stays on a column title for every focus", () => {
    renderTable();

    const titles = screen.getAllByRole("columnheader");

    expect(titles).toHaveLength(2);
    for (const { classList } of titles) {
      expect(classList.contains(OUTLINE)).toBe(true);
    }
  });
});

describe("mark of a pressed cell", () => {
  const getCell = (name: string) => screen.getByRole("gridcell", { name });

  const isPressed = (cell: HTMLElement) => cell.hasAttribute("data-pressed");

  it("takes the outline away only from a pressed cell without a click ring", () => {
    renderTable();

    const cells = screen.getAllByRole("gridcell");

    expect(cells).toHaveLength(4);
    for (const cell of cells) {
      expect(
        cell.classList.contains(
          "data-pressed:not-data-click-ring:outline-none!",
        ),
      ).toBe(true);
      expect(isPressed(cell)).toBe(false);
    }
  });

  it.each(["Alice", "Oslo"])(
    "is set on the cell %s by a press with the mouse",
    (name) => {
      renderTable();

      fireEvent.pointerDown(getCell(name), { pointerType: "mouse" });

      expect(isPressed(getCell(name))).toBe(true);
    },
  );

  it("waits for the end of a press with a finger", () => {
    renderTable();
    const cell = getCell("Oslo");

    fireEvent.pointerDown(cell, { pointerType: "touch" });

    expect(isPressed(cell)).toBe(false);

    fireEvent.pointerUp(cell, { pointerType: "touch" });

    expect(isPressed(cell)).toBe(true);
  });

  it.each<[string, (cell: HTMLElement) => void]>([
    // A key that moves no focus, so only the key press itself can remove the mark.
    [
      "a key press in the cell",
      (cell) => void fireEvent.keyDown(cell, { key: "Shift" }),
    ],
    ["the loss of its focus", (cell) => act(() => cell.blur())],
  ])("goes with %s", (_case, leave) => {
    renderTable();
    const cell = getCell("Oslo");
    act(() => cell.focus());
    fireEvent.pointerDown(cell, { pointerType: "mouse" });
    expect(isPressed(cell)).toBe(true);
    expect(document.activeElement).toBe(cell);

    leave(cell);

    expect(isPressed(cell)).toBe(false);
  });

  it.each(["mouse", "touch"])(
    "stays after a %s press that gives the cell the focus",
    (pointerType) => {
      renderTable();
      const cell = getCell("Oslo");
      const focus = () => act(() => cell.focus());

      fireEvent.pointerDown(cell, { pointerType });
      // A mouse press moves the focus at its start, and a tap only after `pointerup`.
      if (pointerType === "mouse") focus();
      fireEvent.pointerUp(cell, { pointerType });

      expect(isPressed(cell)).toBe(true);

      if (pointerType === "touch") focus();
      fireEvent.click(cell);

      expect(document.activeElement).toBe(cell);
      expect(isPressed(cell)).toBe(true);
    },
  );
});

type Line = { id: number; price: number; total: string | number };

const LINES: ReadonlyArray<Line> = [{ id: 1, price: 10, total: 0 }];

const LINE_COLUMNS: ReadonlyArray<DataTableColumn<Line>> = [
  { field: "price", headerName: "Price", type: "number" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

describe("mark of a cell that a formula picks", () => {
  /** Opens a formula in the total cell. A press on the price cell then leaves the focus there. */
  async function openFormula() {
    const user = userEvent.setup();
    render(
      <DataTable<Line>
        label="Lines"
        rows={LINES}
        columns={LINE_COLUMNS}
        formulaReferencePicking
        disableFormulaAutocomplete
      />,
    );
    const price = screen.getByRole("gridcell", { name: "10" });
    await user.click(screen.getByRole("gridcell", { name: "0" }));
    await user.keyboard("=");
    const getEditor = () =>
      screen.getByLabelText<HTMLInputElement>(
        EDITING_LABELS.editCell("Total"),
        { selector: "input, textarea" },
      );
    await waitFor(() => expect(document.activeElement).toBe(getEditor()));
    return { price, editor: getEditor() };
  }

  const isPressed = (cell: HTMLElement) => cell.hasAttribute("data-pressed");

  it("goes at the end of a press with the mouse", async () => {
    const { price, editor } = await openFormula();

    fireEvent.pointerDown(price, { pointerType: "mouse", button: 0 });

    expect(isPressed(price)).toBe(true);
    expect(document.activeElement).toBe(editor);

    fireEvent.pointerUp(price, { pointerType: "mouse", button: 0 });

    expect(isPressed(price)).toBe(false);

    fireEvent.click(price);

    expect(isPressed(price)).toBe(false);
    expect(document.activeElement).toBe(editor);
    expect(editor.value).toBe("=price");
  });

  it("goes with the click of a tap", async () => {
    const { price, editor } = await openFormula();

    fireEvent.pointerDown(price, { pointerType: "touch", button: 0 });
    fireEvent.pointerUp(price, { pointerType: "touch", button: 0 });
    fireEvent.click(price);

    expect(isPressed(price)).toBe(false);
    expect(document.activeElement).toBe(editor);
    expect(editor.value).toBe("=price");
  });
});
