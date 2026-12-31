import { type KeyboardEvent } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { GROUPING_FIELD } from "../../tree/types";
import { type FocusTarget } from "../types";

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

function setup(props: Partial<DataTableProps>) {
  const { table, start } = createTable({
    label: "People",
    columns: [{ field: "team" }, { field: "name" }],
    rows: [
      { id: 1, team: "a", name: "Ann" },
      { id: 2, team: "b", name: "Ben" },
    ],
    ...props,
  });
  cleanUps.push(start());
  return table;
}

function keyDown(
  key: string,
  shiftKey: boolean,
): KeyboardEvent<Element> & TableDomEvent {
  let isPrevented = false;
  let isStopped = false;
  return {
    key,
    code: key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey,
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
    nativeEvent: new window.KeyboardEvent("keydown", { key, shiftKey }),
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

const cell = (id: RowId, field: string): FocusTarget => ({
  kind: "cell",
  id,
  field,
});

/** Puts the focus on a cell, presses a key there and returns where the focus is then. */
function pressOn(
  table: Table,
  id: RowId,
  field: string,
  key: string,
  { shiftKey = false } = {},
) {
  table.api.setCellFocus(id, field);
  const params = table.api.getCellParams(id, field);
  if (params == null) throw new Error(`no cell ${String(id)} ${field}`);
  const event = keyDown(key, shiftKey);
  table.events.publish("cellKeyDown", { params, event }, event);
  return {
    focused: table.api.getState().focused,
    isUsed: event.isDefaultPrevented(),
  };
}

function groupIds(table: Table): [RowId, RowId] {
  const [first, second] = table.api.getRowNode(ROOT_ROW_ID)?.children ?? [];
  if (first === undefined || second === undefined) {
    throw new Error("there are no two groups");
  }
  return [first, second];
}

const GROUPED_CARDS: Partial<DataTableProps> = {
  layout: "cards",
  rowGroupingModel: ["team"],
};

describe("engine-4: Tab past the card of a group", () => {
  it.each(["content", "all"] as const)(
    "goes to the next card with tabNavigation %s",
    (tabNavigation) => {
      const table = setup({ ...GROUPED_CARDS, tabNavigation });
      const [first, second] = groupIds(table);

      const { focused } = pressOn(table, first, GROUPING_FIELD, "Tab");

      expect(focused).toEqual(cell(second, GROUPING_FIELD));
    },
  );

  it("leaves the key to the page after the last shown cell", () => {
    const table = setup({ ...GROUPED_CARDS, tabNavigation: "content" });
    const [, last] = groupIds(table);

    const { focused, isUsed } = pressOn(table, last, GROUPING_FIELD, "Tab");

    expect(isUsed).toBe(false);
    expect(focused).toEqual(cell(last, GROUPING_FIELD));
  });
});

const spanned = (teams: ReadonlyArray<string>): Partial<DataTableProps> => ({
  rowSpanning: true,
  rowHeight: 40,
  rows: teams.map((team, index) => ({
    id: index + 1,
    team,
    name: `row ${index + 1}`,
  })),
});

describe("engine-5: PageDown, PageUp and space onto a cell that does not show", () => {
  it("goes to the cell that covers the one a view further down", () => {
    const table = setup(spanned(["a", "b", "b", "c"]));
    // Two rows of 40 pixels fit, so one view from row 1 ends at row 3.
    table.store.setState({ viewportHeight: 100 });

    const { focused } = pressOn(table, 1, "team", "PageDown");

    expect(focused).toEqual(cell(2, "team"));
  });

  it.each([
    { key: "PageDown", from: 1, to: 4 },
    { key: " ", from: 1, to: 4 },
    { key: "PageUp", from: 4, to: 1 },
  ])(
    "passes a span with '$key' from row $from to row $to",
    ({ key, from, to }) => {
      const table = setup(spanned(["a", "a", "a", "b"]));

      const { focused } = pressOn(table, from, "team", key);

      expect(focused).toEqual(cell(to, "team"));
    },
  );

  it.each([
    { key: "PageDown", from: 1 },
    { key: "PageUp", from: 2 },
  ])(
    "takes a shown cell of a group card that has no $key cell",
    ({ key, from }) => {
      const table = setup({
        ...GROUPED_CARDS,
        defaultGroupingExpansionDepth: -1,
      });
      // The rows are: group a, row 1, group b, row 2.
      const [, second] = groupIds(table);

      const { focused } = pressOn(table, from, "name", key);

      expect(focused).toEqual(cell(second, GROUPING_FIELD));
    },
  );
});

const LIST: Partial<DataTableProps> = {
  listView: true,
  listViewColumn: { field: "summary", renderCell: () => null },
};

describe("engine-6: the list view has no titles to focus", () => {
  it.each<[string, Partial<DataTableProps>, string]>([
    ["a listViewColumn", LIST, "summary"],
    ["listView alone", { listView: true }, "name"],
  ])(
    "keeps the cell on ArrowUp in the first row with %s",
    (_c, props, field) => {
      const table = setup(props);

      const { focused, isUsed } = pressOn(table, 1, field, "ArrowUp");

      expect(focused).toEqual(cell(1, field));
      expect(isUsed).toBe(false);
    },
  );

  it("leaves Shift+Tab on the first cell to the page", () => {
    const table = setup({ ...LIST, tabNavigation: "all" });

    const { focused, isUsed } = pressOn(table, 1, "summary", "Tab", {
      shiftKey: true,
    });

    expect(focused).toEqual(cell(1, "summary"));
    expect(isUsed).toBe(false);
  });
});
