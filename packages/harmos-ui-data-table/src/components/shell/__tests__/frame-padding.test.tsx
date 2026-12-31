import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

/** The class that reads the padding of each side of a cell. */
const SIDES_CLASS = "px-[var(--cell-start)_var(--cell-end)]";

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      {...props}
    />,
  );
  return { user: userEvent.setup() };
}

function getGridAndViewport() {
  const grid = screen.getByRole("grid", { name: "People" });
  const viewport = grid.parentElement;
  if (viewport === null) throw new Error("no viewport");
  const gridContainer = viewport.parentElement;
  if (gridContainer === null) throw new Error("no grid container");
  return { grid, viewport, gridContainer };
}

describe("grid from edge to edge", () => {
  it.each<["table" | "cards"]>([["table"], ["cards"]])(
    "puts the grid container straight into the body of the frame, also with an open panel, in %s layout",
    async (layout) => {
      const { user } = renderTable({ layout });

      await user.click(
        screen.getByRole("button", { name: PANELS_LABELS.columns }),
      );
      // The panel loads its code at the first use.
      await screen.findByRole("dialog", { name: PANELS_LABELS.columns });

      const { viewport, gridContainer } = getGridAndViewport();
      const body = gridContainer.parentElement;
      expect(body).not.toBeNull();
      if (body === null) return;
      const frame = body.parentElement;
      expect(frame).not.toBeNull();
      if (frame === null) return;

      expect(frame.classList.contains("rounded-3xl")).toBe(true);
      expect(frame.classList.contains("flex-col")).toBe(true);
      expect(gridContainer.classList.contains("relative")).toBe(true);
      for (const element of [body, gridContainer, viewport]) {
        expect(element.classList.contains("p-2")).toBe(false);
      }

      const panel = screen.getByRole("dialog", { name: PANELS_LABELS.columns });
      expect(frame.contains(panel)).toBe(false);
      expect(document.querySelector("section")).toBeNull();
      expect(panel.querySelector("[data-table-toolbar]")).toBeNull();
      expect(panel.querySelector("[data-table-footer]")).toBeNull();
      expect(body.querySelector("[data-table-toolbar]")).toBeNull();
      expect(body.querySelector("[data-table-footer]")).toBeNull();
    },
  );

  it("rounds the first column title and the first cell of the last row with the frame", () => {
    renderTable({ layout: "table", showToolbar: false, hideFooter: true });

    const [header] = screen.getAllByRole("columnheader");
    if (header === undefined) throw new Error("no column header");
    expect(header.className).toContain("rounded-ss-(--top-corner)");

    const lastRow = screen.getAllByRole("row").at(-1);
    if (lastRow === undefined) throw new Error("no row");
    const [cell] = within(lastRow).getAllByRole("gridcell");
    if (cell === undefined) throw new Error("no cell");
    expect(cell.className).toContain("rounded-es-(--bottom-corner)");
  });

  it("pads the edge cells for the frame and leaves the lines at full width in table layout", () => {
    renderTable({ layout: "table" });

    const headers = screen.getAllByRole("columnheader");
    const cells = screen.getAllByRole("gridcell");
    expect(headers.length).toBeGreaterThan(0);
    expect(cells.length).toBeGreaterThan(0);
    for (const element of [...headers, ...cells]) {
      for (const name of [
        "[--cell-start:var(--cell-padding)]",
        "[--cell-end:var(--cell-padding)]",
        "not-data-control:first:[--cell-start:var(--edge-padding)]",
        "not-data-control:last:[--cell-end:var(--edge-padding)]",
        SIDES_CLASS,
      ]) {
        expect(element.classList.contains(name)).toBe(true);
      }
      expect(element.className).not.toContain("[--cell-padding:");
    }

    const { gridContainer } = getGridAndViewport();
    const body = gridContainer.parentElement;
    if (body === null) throw new Error("no body");
    for (const element of [gridContainer, body]) {
      expect(element.className).not.toMatch(
        /(^|[\s:])!?p[xytrblse]?-|\[padding/,
      );
    }
  });

  it("gives each header filter cell its own padding in table layout", () => {
    renderTable({ layout: "table", headerFilters: true });

    const filterCells = document.querySelectorAll("[data-header-filter]");
    expect(filterCells.length).toBeGreaterThan(0);
    for (const cell of filterCells) {
      for (const name of ["px-2", "first:ps-2.5", "last:pe-2.5"]) {
        expect(cell.classList.contains(name)).toBe(true);
      }
      expect(cell.classList.contains("first:ps-4")).toBe(false);
      expect(cell.classList.contains("last:pe-4")).toBe(false);
      expect(cell.classList.contains(SIDES_CLASS)).toBe(false);
    }
  });

  it.each<{ layout: "table" | "cards"; readsSides: boolean }>([
    { layout: "table", readsSides: true },
    { layout: "cards", readsSides: false },
  ])(
    "pads the open text editor like its cell only in table layout: $layout",
    async ({ layout, readsSides }) => {
      const { user } = renderTable({
        layout,
        columns: [{ field: "name", headerName: "Name", editable: true }],
      });
      const cell = screen
        .getByText("Alice")
        .closest<HTMLElement>('[role="gridcell"]');
      if (cell === null) throw new Error("no cell");

      await user.dblClick(cell);

      expect(within(cell).getByRole("textbox")).toBeDefined();
      const padded = Array.from(cell.querySelectorAll("*")).filter((element) =>
        element.classList.contains(SIDES_CLASS),
      );
      expect(padded.length > 0).toBe(readsSides);
    },
  );

  it("pads each row for the frame in cards layout", () => {
    renderTable({ layout: "cards" });

    const rows = screen
      .getAllByRole("row")
      .filter((row) => within(row).queryAllByRole("gridcell").length > 0);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.classList.contains("px-(--edge-padding)")).toBe(true);
    }
  });

  it("places noRowsOverlay inside the grid container alongside the viewport", () => {
    renderTable({
      rows: [],
      slots: {
        noRowsOverlay: () => <div data-testid="custom-no-rows">Empty</div>,
      },
    });

    const { viewport, gridContainer } = getGridAndViewport();
    const overlay = screen.getByTestId("custom-no-rows");
    expect(gridContainer.contains(viewport)).toBe(true);
    expect(gridContainer.contains(overlay)).toBe(true);
    expect(gridContainer.parentElement?.classList.contains("p-2")).toBe(false);
    expect(
      gridContainer.parentElement?.parentElement?.classList.contains(
        "rounded-3xl",
      ),
    ).toBe(true);
  });
});
