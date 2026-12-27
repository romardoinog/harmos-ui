import { type KeyboardEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

import { runInNewContext } from "node:vm";

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

/** Rows 1 and 2 have the same team, so their cells join in a table. */
function setup(props: Partial<DataTableProps>) {
  const { table, start } = createTable({
    label: "People",
    columns: [{ field: "name" }, { field: "team" }],
    rows: [
      { id: 1, name: "Ann", team: "red" },
      { id: 2, name: "Ben", team: "red" },
      { id: 3, name: "Cai", team: "blue" },
    ],
    ...props,
  });
  cleanUps.push(start());
  return table;
}

function keyDown(key: string): KeyboardEvent<Element> & TableDomEvent {
  let isPrevented = false;
  let isStopped = false;
  return {
    key,
    code: key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    repeat: false,
    charCode: 0,
    keyCode: 0,
    which: 0,
    location: 0,
    locale: "en",
    getModifierState: () => false,
    detail: 0,
    view: {
      document,
      styleMedia: { type: "screen", matchMedium: () => false },
    },
    nativeEvent: new window.KeyboardEvent("keydown", { key }),
    currentTarget: document.body,
    target: document.body,
    bubbles: true,
    cancelable: true,
    defaultPrevented: false,
    eventPhase: 3,
    isTrusted: true,
    timeStamp: 0,
    type: "keydown",
    preventDefault: () => {
      isPrevented = true;
    },
    isDefaultPrevented: () => isPrevented,
    stopPropagation: () => {
      isStopped = true;
    },
    isPropagationStopped: () => isStopped,
    persist: () => {},
  };
}

/** Puts the focus on a cell, presses a key there and returns where the focus is then. */
function pressOn(table: Table, id: RowId, field: string, key: string) {
  table.api.setCellFocus(id, field);
  const params = table.api.getCellParams(id, field);
  if (params == null) throw new Error(`no cell ${String(id)} ${field}`);
  const event = keyDown(key);
  table.events.publish("cellKeyDown", { params, event }, event);
  return table.api.getState().focused;
}

const SPANNED_CARDS: Partial<DataTableProps> = {
  layout: "cards",
  rowSpanning: true,
  tabNavigation: "content",
};

describe("engine-7: cards draw every cell, so no cell covers another", () => {
  it.each([
    { key: "ArrowRight", from: 2, field: "name", to: 2 },
    { key: "ArrowDown", from: 1, field: "team", to: 2 },
    { key: "Tab", from: 2, field: "name", to: 2 },
  ])("reaches the team of card $to with $key", ({ key, from, field, to }) => {
    const table = setup(SPANNED_CARDS);

    const focused = pressOn(table, from, field, key);

    expect(focused).toEqual({ kind: "cell", id: to, field: "team" });
  });

  it("drops the spans when the table gets narrow enough for cards", () => {
    const table = setup({ rowSpanning: true });
    expect(table.selectors.spans().getOrigin(2, "team")).not.toBeNull();

    table.store.setState({ viewportWidth: 320 });

    expect(table.selectors.spans().getOrigin(2, "team")).toBeNull();
    expect(table.selectors.spans().getSpan(1, "team")).toBeNull();
  });

  it("reaches a cell that a colSpan would cover in a table", () => {
    const table = setup({
      layout: "cards",
      columns: [{ field: "name", colSpan: 2 }, { field: "team" }],
    });

    const focused = pressOn(table, 1, "name", "ArrowRight");

    expect(focused).toEqual({ kind: "cell", id: 1, field: "team" });
  });

  it("joins no cells of the list view", () => {
    const table = setup({
      rowSpanning: true,
      listView: true,
      listViewColumn: { field: "team", renderCell: () => null },
    });

    const focused = pressOn(table, 1, "team", "ArrowDown");

    expect(focused).toEqual({ kind: "cell", id: 2, field: "team" });
  });
});

/**
 * Runs a function with a time limit. A loop that never ends then throws, so the test fails and the
 * runner goes on.
 */
function runWithLimit<Result>(run: () => Result): Result {
  return runInNewContext("run()", { run }, { timeout: 3000 });
}

describe("a column width that is not a number", () => {
  const WIDTH_COLUMNS = [{ field: "name" }, { field: "team" }];

  function widthsOf(table: Table) {
    return table.api.getVisibleColumns().map((column) => column.computedWidth);
  }

  it.each(['"abc"', "{}"])(
    "gives each column 100 pixels for the width %s in initialState",
    (width) => {
      const widths = runWithLimit(() =>
        widthsOf(
          setup({
            columns: WIDTH_COLUMNS,
            initialState: JSON.parse(
              `{"columns":{"widths":{"name":${width}}}}`,
            ),
          }),
        ),
      );

      expect(widths).toEqual([100, 100]);
    },
  );

  it('gives each column 100 pixels for the width "abc" in restoreState', () => {
    const widths = runWithLimit(() => {
      const table = setup({ columns: WIDTH_COLUMNS });
      table.api.restoreState(
        JSON.parse('{"columns":{"widths":{"name":"abc"}}}'),
      );
      return widthsOf(table);
    });

    expect(widths).toEqual([100, 100]);
  });

  it("gives each column 100 pixels after setColumnWidth with NaN", () => {
    const widths = runWithLimit(() => {
      const table = setup({ columns: WIDTH_COLUMNS });
      table.api.setColumnWidth("name", Number.NaN);
      return widthsOf(table);
    });

    expect(widths).toEqual([100, 100]);
  });

  it("gives each column 100 pixels for a column with the width NaN", () => {
    const widths = runWithLimit(() =>
      widthsOf(
        setup({
          columns: [{ field: "name", width: Number.NaN }, { field: "team" }],
        }),
      ),
    );

    expect(widths).toEqual([100, 100]);
  });

  it.each([
    { saved: "250", expected: [250, 100] },
    // JSON stores NaN as null.
    { saved: "null", expected: [100, 100] },
  ])("keeps the stored width $saved as before", ({ saved, expected }) => {
    const table = setup({
      columns: WIDTH_COLUMNS,
      initialState: JSON.parse(`{"columns":{"widths":{"name":${saved}}}}`),
    });

    expect(widthsOf(table)).toEqual(expected);
  });
});

describe("reusing row spans on column width resize", () => {
  it("performs zero new rowSpanValueGetter calls on width-only resize of 10,000 rows and recalculates on row or column changes", () => {
    const rowCount = 10_000;
    const rows = Array.from({ length: rowCount }, (_, index) => ({
      id: index + 1,
      group: `G${Math.floor(index / 5)}`,
    }));
    const rowSpanValueGetter = vi.fn((value: unknown) => value);
    const base: DataTableProps = {
      label: "SpansResize",
      rows,
      columns: [{ field: "group", width: 120, rowSpanValueGetter }],
      rowSpanning: true,
      pagination: false,
    };
    const controller = createTable(base);
    cleanUps.push(controller.start());
    const { table } = controller;

    // Initial span read populates the page span cache.
    expect(table.selectors.spans().getSpan(1, "group")?.rows).toBe(5);
    expect(rowSpanValueGetter).toHaveBeenCalledTimes(rowCount);

    rowSpanValueGetter.mockClear();

    // Width-only resize keeps the span lookup and updates the column width.
    table.api.setColumnWidth("group", 240);
    expect(table.api.getColumn("group")?.computedWidth).toBe(240);
    expect(table.selectors.spans().getSpan(1, "group")?.rows).toBe(5);
    expect(rowSpanValueGetter).toHaveBeenCalledTimes(0);

    // Updating a row invalidates and updates the spans.
    const changed = { id: 2, group: "OTHER" };
    table.api.updateRows([changed]);
    expect(table.selectors.spans().getSpan(1, "group")).toBeNull();
    expect(rowSpanValueGetter.mock.calls.length).toBeGreaterThan(0);

    // Updating the column definition recalculates spans.
    rowSpanValueGetter.mockClear();
    const nextGetter = vi.fn(() => "ALL");
    controller.updateProps({
      ...base,
      columns: [{ field: "group", width: 240, rowSpanValueGetter: nextGetter }],
    });
    expect(table.selectors.spans().getSpan(1, "group")?.rows).toBe(rowCount);
    expect(nextGetter).toHaveBeenCalledTimes(rowCount);
  });
});
