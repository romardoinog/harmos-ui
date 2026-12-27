import { type KeyboardEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type FocusTarget } from "../types";

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const makeRows = (count: number, first = 1) =>
  Array.from({ length: count }, (_, index) => ({
    id: first + index,
    name: `row ${first + index}`,
  }));

function setup(
  props: Partial<DataTableProps>,
  attach: (table: Table) => void = () => {},
) {
  const { table, start } = createTable({
    label: "Items",
    columns: [{ field: "name" }],
    rows: makeRows(6),
    ...props,
  });
  attach(table);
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

function pressKey(table: Table, id: RowId, key: string) {
  const params = table.api.getCellParams(id, "name");
  if (params == null) throw new Error(`no cell for row ${String(id)}`);
  const event = keyDown(key);
  table.events.publish("cellKeyDown", { params, event }, event);
}

const SECOND_PAGE: Partial<DataTableProps> = {
  pageSizeOptions: [2],
  initialState: { pagination: { paginationModel: { page: 1, pageSize: 2 } } },
};

describe("the scroll after an arrow key on the second page", () => {
  it.each<[string, Partial<DataTableProps>]>([
    ["client", {}],
    ["server", { paginationMode: "server", rows: makeRows(2, 3), rowCount: 6 }],
  ])("counts the rows of every page with %s pages", (_mode, props) => {
    const table = setup({ ...SECOND_PAGE, ...props });
    const scroll = vi.spyOn(table.api, "scrollToIndexes");

    pressKey(table, 3, "ArrowDown");

    // Row 4 is the second row of the second page, so it has the index 3 among all rows.
    expect(scroll).toHaveBeenLastCalledWith({ columnIndex: 0, rowIndex: 3 });
  });
});

describe("PageDown in a table with a height", () => {
  it("leaves the titles and the pinned rows out of its step", () => {
    const rowHeight = 44;
    const tableHeight = 440;
    const count = 100;
    // The titles, one pinned row at the top and one at the bottom stay in view.
    const stickyHeight = 3 * rowHeight;
    vi.stubGlobal("innerHeight", 600);
    const viewport = document.createElement("div");
    document.body.append(viewport);
    cleanUps.push(() => viewport.remove());
    Object.defineProperties(viewport, {
      clientHeight: { get: () => tableHeight },
      scrollHeight: { get: () => count * rowHeight + stickyHeight },
    });
    const table = setup(
      {
        rows: makeRows(count),
        pagination: false,
        height: tableHeight,
        pinnedRows: {
          top: [{ id: 1001, name: "top" }],
          bottom: [{ id: 1002, name: "bottom" }],
        },
      },
      (source) => {
        source.elements.viewport = viewport;
      },
    );
    const targets: Array<FocusTarget | null> = [];
    table.events.subscribe("focusChange", (target) => {
      targets.push(target);
    });

    pressKey(table, 1, "PageDown");

    // 308 pixels are left for the rows, which are 7 rows of 44 pixels.
    expect(targets.at(-1)).toEqual({ kind: "cell", id: 8, field: "name" });
  });
});
