import { type KeyboardEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type DataTableProps } from "../../types/props";
import { type TableDomEvent } from "../create-events";
import createTable from "../create-table";
import { type Table } from "../table";

/** The default `rowHeight`. */
const ROW_HEIGHT = 44;
const SCREEN_HEIGHT = 600;
const TABLE_HEIGHT = 440;

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const makeRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `row ${index + 1}`,
  }));

function setup(
  props: Partial<DataTableProps> = {},
  attach: (table: Table) => void = () => {},
) {
  const { table, start } = createTable({
    label: "Items",
    columns: [{ field: "id", type: "number" }, { field: "name" }],
    rows: makeRows(3),
    ...props,
  });
  attach(table);
  cleanUps.push(start());
  return { table, api: table.api };
}

function keyEvent(key: string): KeyboardEvent & TableDomEvent {
  const target = document.createElement("div");
  return {
    type: "keydown",
    target,
    currentTarget: target,
    bubbles: true,
    cancelable: true,
    defaultPrevented: false,
    eventPhase: 3,
    isTrusted: true,
    timeStamp: 0,
    detail: 1,
    view: { styleMedia: {}, document },
    preventDefault: () => {},
    isDefaultPrevented: () => false,
    stopPropagation: () => {},
    isPropagationStopped: () => false,
    persist: () => {},
    altKey: true,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    getModifierState: () => false,
    nativeEvent: new window.KeyboardEvent("keydown", { key, altKey: true }),
    key,
    code: key,
    charCode: 0,
    keyCode: 0,
    which: 0,
    locale: "",
    location: 0,
    repeat: false,
  };
}

type Part = "cell" | "title";

function pressAlt(
  { table, api }: ReturnType<typeof setup>,
  part: Part,
  field: string,
  key: string,
  id = 1,
) {
  const event = keyEvent(key);
  if (part === "title") {
    table.events.publish("headerKeyDown", { field, event }, event);
    return;
  }
  const params = api.getCellParams(id, field);
  if (params == null) throw new Error(`no cell ${id} ${field}`);
  table.events.publish("cellKeyDown", { params, event }, event);
}

describe("rowMoveReject", () => {
  function reorderable(props: Partial<DataTableProps> = {}) {
    const controller = setup({ rowReordering: true, ...props });
    const onReject = vi.fn();
    controller.table.events.subscribe("rowMoveReject", onReject);
    return { ...controller, onReject };
  }

  it.each<[string, number, Partial<DataTableProps>]>([
    ["ArrowUp", 1, {}],
    ["ArrowDown", 3, {}],
    [
      "ArrowDown",
      1,
      {
        initialState: {
          sorting: { sortModel: [{ field: "id", sort: "asc" }] },
        },
      },
    ],
  ])("reports Alt+%s on row %i that cannot move", (key, id, props) => {
    const controller = reorderable(props);

    pressAlt(controller, "cell", "name", key, id);

    expect(controller.onReject).toHaveBeenCalledTimes(1);
    expect(controller.onReject.mock.calls[0]?.[0]).toEqual({ id });
    expect(controller.table.selectors.pageRowIds()).toEqual([1, 2, 3]);
  });

  it.each<[string, number, Array<number>]>([
    ["ArrowDown", 1, [2, 1, 3]],
    ["ArrowUp", 3, [1, 3, 2]],
  ])("stays quiet after Alt+%s moved row %i", (key, id, order) => {
    const controller = reorderable();

    pressAlt(controller, "cell", "name", key, id);

    expect(controller.table.selectors.pageRowIds()).toEqual(order);
    expect(controller.onReject).not.toHaveBeenCalled();
  });
});

describe("columnMoveReject", () => {
  function movable(props: Partial<DataTableProps> = {}) {
    const controller = setup(props);
    const onReject = vi.fn();
    controller.table.events.subscribe("columnMoveReject", onReject);
    const order = () =>
      controller.api.getVisibleColumns().map(({ field }) => field);
    return { ...controller, onReject, order };
  }

  const fixed: Partial<DataTableProps> = {
    columns: [{ field: "id", disableReorder: true }, { field: "name" }],
  };

  it.each<[Part, string, string, Partial<DataTableProps>]>([
    ["title", "ArrowLeft", "id", {}],
    ["title", "ArrowRight", "name", {}],
    ["cell", "ArrowLeft", "id", {}],
    ["title", "ArrowRight", "id", fixed],
  ])(
    "reports Alt on a %s with %s for %s that cannot move",
    (part, key, field, props) => {
      const controller = movable(props);

      pressAlt(controller, part, field, key);

      expect(controller.onReject).toHaveBeenCalledTimes(1);
      expect(controller.onReject.mock.calls[0]?.[0]).toEqual({ field });
      expect(controller.order()).toEqual(["id", "name"]);
    },
  );

  it.each<[Part, string, string]>([
    ["title", "ArrowRight", "id"],
    ["title", "ArrowLeft", "name"],
    ["cell", "ArrowRight", "id"],
  ])("stays quiet after Alt on a %s with %s moved %s", (part, key, field) => {
    const controller = movable();

    pressAlt(controller, part, field, key);

    expect(controller.order()).toEqual(["name", "id"]);
    expect(controller.onReject).not.toHaveBeenCalled();
  });
});

describe("the first page", () => {
  const PAGED: Partial<DataTableProps> = {
    rows: makeRows(30),
    initialState: {
      pagination: { paginationModel: { page: 2, pageSize: 10 } },
    },
  };
  const MODES: ReadonlyArray<[string, Partial<DataTableProps>]> = [
    ["client", {}],
    ["server", { paginationMode: "server", rowCount: 30 }],
  ];
  const CHANGES: ReadonlyArray<[string, (table: Table) => void]> = [
    ["sort", ({ api }) => api.sortColumn("id", "desc")],
    [
      "filter",
      ({ api }) =>
        api.setFilterModel({
          items: [{ field: "id", operator: ">", value: 0 }],
        }),
    ],
    ["search", ({ api }) => api.setQuickFilterValues(["row"])],
  ];

  it.each(
    CHANGES.flatMap(([change, run]) =>
      MODES.map(([mode, props]) => ({ change, run, mode, props })),
    ),
  )("opens after a new $change in the $mode mode", ({ run, props }) => {
    const { table, api } = setup({ ...PAGED, ...props });
    expect(api.getPaginationModel().page).toBe(2);

    run(table);

    expect(api.getPaginationModel()).toEqual({ page: 0, pageSize: 10 });
  });

  it.each<[string, (table: Table) => void]>([
    ["setRows", ({ api }) => api.setRows(makeRows(30))],
    ["a selected row", ({ api }) => api.selectRow(25, true)],
    [
      "a new selection model",
      ({ api }) =>
        api.setRowSelectionModel({ type: "include", ids: new Set([1, 2]) }),
    ],
  ])("does not open after %s", (_case, run) => {
    const { table, api } = setup({ ...PAGED, checkboxSelection: true });

    run(table);

    expect(api.getPaginationModel()).toEqual({ page: 2, pageSize: 10 });
  });
});

/** A `ResizeObserver` that never reports, because the DOM of the tests has no layout. */
class SilentObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function createRect(top: number, bottom: number): DOMRect {
  const box = {
    x: 0,
    y: top,
    width: 800,
    height: bottom - top,
    top,
    bottom,
    left: 0,
    right: 800,
  };
  return { ...box, toJSON: () => box };
}

/**
 * Starts a table with the sizes that a browser would give. Without `height`, the scroll area is as
 * high as all rows and the page scrolls. With it, the scroll area scrolls.
 */
function mountScreen(
  rowCount: number,
  props: Partial<DataTableProps> = {},
  attach: (table: Table) => void = () => {},
) {
  vi.stubGlobal("innerHeight", SCREEN_HEIGHT);
  vi.stubGlobal("ResizeObserver", SilentObserver);
  const total = rowCount * ROW_HEIGHT;
  const hasHeight = props.height != null;
  const height = hasHeight ? TABLE_HEIGHT : total;
  let pageScroll = 0;
  let tableScroll = 0;

  const viewport = document.createElement("div");
  const rows = document.createElement("div");
  viewport.append(rows);
  document.body.append(viewport);
  cleanUps.push(() => viewport.remove());
  Object.defineProperties(viewport, {
    clientHeight: { get: () => height },
    scrollHeight: { get: () => Math.max(total, height) },
    scrollTop: { get: () => tableScroll, set: () => {} },
  });
  vi.spyOn(viewport, "getBoundingClientRect").mockImplementation(() =>
    createRect(-pageScroll, height - pageScroll),
  );
  vi.spyOn(rows, "getBoundingClientRect").mockImplementation(() => {
    const top = -pageScroll - tableScroll;
    return createRect(top, top + total);
  });

  const controller = setup(
    { rows: makeRows(rowCount), pagination: false, ...props },
    (table) => {
      table.elements.viewport = viewport;
      table.elements.rows = rows;
      attach(table);
    },
  );

  function scrollPage(distance: number) {
    pageScroll = distance;
    document.dispatchEvent(new Event("scroll"));
  }
  /** Scrolls what scrolls: the page without `height`, else the table. */
  function scroll(distance: number) {
    if (!hasHeight) {
      scrollPage(distance);
      return;
    }
    tableScroll = distance;
    viewport.dispatchEvent(new Event("scroll"));
  }
  return { ...controller, scroll, scrollPage };
}

describe("a table without height", () => {
  it("draws only the rows near the screen", () => {
    const { api } = mountScreen(100);

    const { firstRowIndex, lastRowIndex } = api.getRenderRange();

    expect(firstRowIndex).toBe(0);
    // 600 pixels show the rows 0 to 13.
    expect(lastRowIndex).toBeGreaterThanOrEqual(14);
    expect(lastRowIndex).toBeLessThan(30);
  });

  it("follows a scroll of the page", async () => {
    const { api, scrollPage } = mountScreen(100);

    scrollPage(2200);

    // The screen now shows the rows 50 to 63.
    await vi.waitFor(() =>
      expect(api.getRenderRange().lastRowIndex).toBeGreaterThanOrEqual(64),
    );
    const { firstRowIndex, lastRowIndex } = api.getRenderRange();
    expect(firstRowIndex).toBeLessThanOrEqual(50);
    expect(firstRowIndex).toBeGreaterThan(20);
    expect(lastRowIndex).toBeLessThan(90);
  });

  it.each([
    ["above", 10_000],
    ["below", -10_000],
  ])("keeps a row while the table is %s the screen", (_side, distance) => {
    const { api, scrollPage } = mountScreen(100);

    scrollPage(distance);

    const { firstRowIndex, lastRowIndex } = api.getRenderRange();
    expect(lastRowIndex - firstRowIndex).toBeGreaterThanOrEqual(1);
    expect(lastRowIndex - firstRowIndex).toBeLessThan(10);
  });
});

describe("rowsScrollEnd", () => {
  function mountReported(rowCount: number, props: Partial<DataTableProps>) {
    const onRowsScrollEnd = vi.fn();
    const onEvent = vi.fn();
    const screen = mountScreen(
      rowCount,
      { ...props, onRowsScrollEnd },
      (table) => {
        table.events.subscribe("rowsScrollEnd", onEvent);
      },
    );
    return { ...screen, onRowsScrollEnd, onEvent };
  }

  it.each<[string, Partial<DataTableProps>, number]>([
    ["the page", {}, 100 * ROW_HEIGHT - SCREEN_HEIGHT],
    ["the table", { height: TABLE_HEIGHT }, 100 * ROW_HEIGHT - TABLE_HEIGHT],
  ])("runs once at the end of a scroll of %s", (_case, props, end) => {
    const { scroll, onRowsScrollEnd, onEvent } = mountReported(100, props);
    scroll(1000);
    expect(onRowsScrollEnd).not.toHaveBeenCalled();

    scroll(end - 40);
    scroll(end);

    expect(onRowsScrollEnd).toHaveBeenCalledTimes(1);
    expect(onRowsScrollEnd).toHaveBeenCalledWith({ visibleRowsCount: 100 });
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent.mock.calls[0]?.[0]).toEqual({ visibleRowsCount: 100 });
  });

  it.each<[string, Partial<DataTableProps>]>([
    ["without height", {}],
    ["with a height", { height: TABLE_HEIGHT }],
  ])(
    "runs once at the start if the rows do not fill a table %s",
    async (_case, props) => {
      const { scroll, onRowsScrollEnd, onEvent } = mountReported(5, props);

      await vi.waitFor(() => expect(onRowsScrollEnd).toHaveBeenCalled());
      scroll(10);

      expect(onRowsScrollEnd).toHaveBeenCalledTimes(1);
      expect(onRowsScrollEnd).toHaveBeenCalledWith({ visibleRowsCount: 5 });
      expect(onEvent).toHaveBeenCalledTimes(1);
    },
  );
});
