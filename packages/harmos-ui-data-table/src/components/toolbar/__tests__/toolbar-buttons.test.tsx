import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable, Toolbar, ToolbarButton } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { ACTIVE_TONE, TOOLBAR_TONE } from "../ToolbarButton";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

const SMALL_SIZE_CLASSES = [
  "min-w-8",
  "[--control-icon:1.125rem]",
  "pointer-coarse:min-h-10",
  "pointer-coarse:min-w-10",
];

const TONE_CLASSES = TOOLBAR_TONE.split(" ");

const FILTERS_BUTTON = new RegExp(`^${PANELS_LABELS.filters}`);

function CustomToneToolbar() {
  return (
    <Toolbar>
      <ToolbarButton variant="contained">Save</ToolbarButton>
      <ToolbarButton color="primary">Reset</ToolbarButton>
    </Toolbar>
  );
}

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      onUndo={() => {}}
      onRedo={() => {}}
      {...props}
    />,
  );
}

describe("toolbar button sizing, grouping and tone", () => {
  it("gives each built-in toolbar button the SMALL_SIZE and TOOLBAR_TONE classes", () => {
    renderTable();

    const group = screen
      .getByRole("toolbar")
      .querySelector<HTMLElement>("[data-toolbar-group]");
    expect(group).not.toBeNull();
    if (group === null) return;

    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(8);
    for (const button of buttons) {
      for (const className of [...SMALL_SIZE_CLASSES, ...TONE_CLASSES]) {
        expect(button.classList.contains(className)).toBe(true);
      }
      expect(button.classList.contains(ACTIVE_TONE)).toBe(false);
    }
  });

  it("splits [data-toolbar-group] into three inner groups for panels, view/export and history", () => {
    renderTable();

    const group = screen
      .getByRole("toolbar")
      .querySelector<HTMLElement>("[data-toolbar-group]");
    expect(group).not.toBeNull();
    if (group === null) return;

    const innerGroups = Array.from(group.children);
    expect(innerGroups).toHaveLength(3);

    const [panels, viewAndExport, history] = innerGroups;
    if (
      panels === undefined ||
      viewAndExport === undefined ||
      history === undefined
    ) {
      throw new Error("expected three inner toolbar groups");
    }

    for (const inner of innerGroups) {
      expect(inner.classList.contains("empty:hidden")).toBe(true);
    }

    for (const name of [
      PANELS_LABELS.columns,
      FILTERS_BUTTON,
      PANELS_LABELS.pivot,
      HEADER_LABELS.addComputedColumn,
    ]) {
      expect(
        within(panels as HTMLElement).getByRole("button", { name }),
      ).toBeDefined();
    }
    for (const name of [PANELS_LABELS.density, PANELS_LABELS.export]) {
      expect(
        within(viewAndExport as HTMLElement).getByRole("button", { name }),
      ).toBeDefined();
    }
    for (const name of [PANELS_LABELS.undo, PANELS_LABELS.redo]) {
      expect(
        within(history as HTMLElement).getByRole("button", { name }),
      ).toBeDefined();
    }
  });

  it("adds ACTIVE_TONE to the filter trigger and closed search button when active", () => {
    renderTable({
      filterModel: {
        items: [{ id: 1, field: "name", operator: "contains", value: "a" }],
        quickFilterValues: ["alice"],
      },
    });

    const filterButton = screen.getByRole("button", { name: FILTERS_BUTTON });
    const searchButton = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    });

    expect(filterButton.classList.contains(ACTIVE_TONE)).toBe(true);
    expect(searchButton.classList.contains(ACTIVE_TONE)).toBe(true);
  });

  it("does not apply TOOLBAR_TONE to filled or custom-colour toolbar buttons", () => {
    renderTable({ slots: { toolbar: CustomToneToolbar } });

    for (const name of ["Save", "Reset"]) {
      const button = screen.getByRole("button", { name });
      for (const className of TONE_CLASSES) {
        expect(button.classList.contains(className)).toBe(false);
      }
    }
  });
});
