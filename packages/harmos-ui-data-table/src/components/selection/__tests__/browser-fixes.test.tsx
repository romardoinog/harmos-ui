import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { GROUPING_FIELD } from "../../../features/tree/types";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import getCellSelectionClass from "../get-cell-selection-class";

type Person = { id: number; first: string; second: string; city: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, first: "Ann", second: "Nan", city: "Oslo" },
  { id: 2, first: "Ben", second: "Neb", city: "Rome" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "first", headerName: "First" },
  { field: "second", headerName: "Second" },
  { field: "city", headerName: "City" },
];

afterEach(cleanup);

function setup(props: Partial<DataTableProps> = {}) {
  const { table, start } = createTable({
    label: "People",
    rows: PEOPLE,
    columns: [{ field: "first" }, { field: "second" }, { field: "city" }],
    cellSelection: true,
    ...props,
  });
  start();
  return table;
}

describe("the look of a selection", () => {
  it("gives the cards of a range side lines, and one line at each end", () => {
    const table = setup({ layout: "cards" });
    table.api.selectCellRange(
      { id: 1, field: "first" },
      { id: 1, field: "city" },
    );

    const lines = ["first", "second", "city"].map((field) => {
      const classes = getCellSelectionClass(table, 1, field).split(" ");
      return {
        sides: classes.includes("after:border-x-2"),
        top: classes.includes("after:border-t-2"),
        bottom: classes.includes("after:border-b-2"),
      };
    });

    expect(lines).toEqual([
      { sides: true, top: true, bottom: false },
      { sides: true, top: false, bottom: false },
      { sides: true, top: false, bottom: true },
    ]);
  });

  it("dashes the lines of a fill preview", () => {
    const table = setup();
    table.api.selectCellRange(
      { id: 1, field: "first" },
      { id: 1, field: "first" },
    );
    table.store.setState({ fillPreview: new Map([[2, new Set(["first"])]]) });
    const classesOf = (id: number) =>
      getCellSelectionClass(table, id, "first").split(" ");

    expect(classesOf(2)).toContain("after:border-dashed");
    expect(classesOf(1)).not.toContain("after:border-dashed");
  });

  it("keeps the tint and drops the outline of one cell that lost the focus", () => {
    const table = setup();
    const cell = { id: 1, field: "first" };
    table.api.selectCellRange(cell, cell);
    table.api.setCellFocus(1, "first");
    expect(getCellSelectionClass(table, 1, "first")).toContain(
      "after:border-accent",
    );

    table.api.setCellFocus(2, "first");

    const classes = getCellSelectionClass(table, 1, "first");
    expect(classes).toContain("var(--color-accent)_9%");
    expect(classes).not.toContain("after:");
  });
});

function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  const onClipboardCopy = vi.fn<(text: string) => void>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      cellSelection
      disableRowSelectionOnClick
      onClipboardCopy={onClipboardCopy}
      {...props}
    />,
  );
  const cell = (id: number, field: string) => {
    const element = apiRef.current?.getCellElement(id, field) ?? null;
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  };
  const copy = async () => {
    await user.keyboard("{Control>}c{/Control}");
    await vi.waitFor(() => expect(onClipboardCopy).toHaveBeenCalled());
    return onClipboardCopy.mock.lastCall?.[0];
  };
  return { user, cell, copy };
}

describe("copy with cell selection", () => {
  it("takes the focused cell after an arrow key", async () => {
    const { user, cell, copy } = renderPeople();
    await user.click(cell(1, "first"));

    await user.keyboard("{ArrowDown}");

    expect(await copy()).toBe("Ben");
  });

  it("takes the selected cell while the focus is on a checkbox", async () => {
    const { user, cell, copy } = renderPeople({ checkboxSelection: true });
    await user.click(cell(1, "second"));

    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    // The focus left the data cells for the column of the checkboxes.
    const focused = document.activeElement?.closest("[data-cell-field]");
    expect(focused).toBeDefined();
    expect(["first", "second", "city"]).not.toContain(
      focused?.getAttribute("data-cell-field"),
    );
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);

    expect(await copy()).toBe("Nan");
  });

  it("copies a focused cell of the grouping column", async () => {
    const { user, copy } = renderPeople({
      rowGroupingModel: ["city"],
    });
    const group = screen
      .getByText("Oslo")
      .closest<HTMLElement>(`[data-cell-field="${GROUPING_FIELD}"]`);
    if (group == null) throw new Error("no cell of the group");

    await user.click(group);

    expect(await copy()).toBe("Oslo");
  });
});
