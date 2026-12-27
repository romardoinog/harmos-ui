import { type KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

const ROWS = [
  { id: 1, name: "Ana", age: 30 },
  { id: 2, name: "Ben", age: 17 },
  { id: 3, name: "Cai", age: 40 },
];

function setup() {
  const { table, start } = createTable({
    label: "People",
    rows: ROWS,
    columns: [
      { field: "name", editable: true },
      { field: "age", type: "number", editable: true },
    ],
    cellSelection: true,
  });
  start();
  return table;
}

function ctrlKeyDown(key: string): KeyboardEvent<Element> & TableDomEvent {
  let isPrevented = false;
  let isStopped = false;
  return {
    key,
    code: key,
    altKey: false,
    ctrlKey: true,
    metaKey: false,
    shiftKey: false,
    repeat: false,
    charCode: 0,
    keyCode: 0,
    which: 0,
    location: 0,
    locale: "en",
    getModifierState: (modifier) => modifier === "Control",
    detail: 0,
    view: {
      document,
      styleMedia: { type: "screen", matchMedium: () => false },
    },
    nativeEvent: new window.KeyboardEvent("keydown", { key, ctrlKey: true }),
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

function fillDown(table: Table, id: RowId) {
  const params = table.api.getCellParams(id, "age");
  if (params == null) throw new Error(`no cell for row ${String(id)}`);
  const event = ctrlKeyDown("d");
  table.events.publish("cellKeyDown", { params, event }, event);
}

const ages = (table: Table) =>
  ROWS.map(({ id }) => table.api.getCellValue(id, "age"));

describe("the source of a fill", () => {
  it("is the focused cell while only one cell is selected", async () => {
    const table = setup();
    table.api.selectCellRange({ id: 1, field: "age" }, { id: 1, field: "age" });
    table.api.setCellFocus(2, "age");

    fillDown(table, 2);

    await vi.waitFor(() => expect(ages(table)).toEqual([30, 17, 17]));
  });

  it("is the selection if it has more than one cell", async () => {
    const table = setup();
    table.api.selectCellRange({ id: 1, field: "age" }, { id: 2, field: "age" });
    table.api.setCellFocus(3, "age");

    fillDown(table, 3);

    await vi.waitFor(() => expect(ages(table)).toEqual([30, 30, 40]));
  });
});
