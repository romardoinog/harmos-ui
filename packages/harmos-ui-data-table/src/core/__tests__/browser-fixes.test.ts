import { afterEach, describe, expect, it, vi } from "vitest";

import { type DataTableProps } from "../../types/props";
import createSelector from "../create-selector";
import createTable from "../create-table";
import { type Table } from "../table";
import getScrollArea from "../utils/get-scroll-area";

const ROW_HEIGHT = 44;
const ROW_COUNT = 100;
const SCREEN_HEIGHT = 600;
const PARENT_HEIGHT = 300;

const makeRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `row ${index + 1}`,
  }));

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function createRect(top: number, height: number): DOMRect {
  const box = {
    x: 0,
    y: top,
    width: 800,
    height,
    top,
    bottom: top + height,
    left: 0,
    right: 800,
  };
  return { ...box, toJSON: () => box };
}

/** An element with the sizes of a browser. It records each call of `scrollBy`. */
function createBox(overflow: string, clientHeight: number, height: number) {
  const element = document.createElement("div");
  element.style.overflowY = overflow;
  let position = 0;
  const scrollBy = vi.fn((options: ScrollToOptions) => {
    position += options.top ?? 0;
  });
  Object.defineProperties(element, {
    clientHeight: { get: () => clientHeight },
    scrollHeight: { get: () => height },
    scrollTop: { get: () => position, set: () => {} },
    scrollBy: { value: scrollBy },
  });
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    createRect(0, clientHeight),
  );
  return { element, scrollBy };
}

function attachToPage(element: HTMLElement) {
  document.body.append(element);
  cleanUps.push(() => element.remove());
}

describe("getScrollArea", () => {
  it("scrolls the nearest parent that scrolls, not an outer one", () => {
    const outer = createBox("auto", 500, 2000);
    const nearest = createBox("scroll", PARENT_HEIGHT, 2000);
    const short = createBox("auto", 400, 400);
    const viewport = document.createElement("div");
    short.element.append(viewport);
    nearest.element.append(short.element);
    outer.element.append(nearest.element);
    attachToPage(outer.element);
    vi.stubGlobal("innerHeight", SCREEN_HEIGHT);

    const area = getScrollArea(viewport);
    const hasMoved = area.scrollBy(10);

    expect(area).toMatchObject({ top: 0, bottom: PARENT_HEIGHT });
    expect(hasMoved).toBe(true);
    expect(nearest.scrollBy).toHaveBeenCalledWith(
      expect.objectContaining({ top: 10 }),
    );
    expect(outer.scrollBy).not.toHaveBeenCalled();
    expect(short.scrollBy).not.toHaveBeenCalled();
  });

  it("scrolls the window without a parent that scrolls", () => {
    const viewport = document.createElement("div");
    attachToPage(viewport);
    vi.stubGlobal("innerHeight", SCREEN_HEIGHT);
    const scrollWindow = vi
      .spyOn(window, "scrollBy")
      .mockImplementation(() => {});

    const area = getScrollArea(viewport);
    area.scrollBy(10);

    expect(area).toMatchObject({ top: 0, bottom: SCREEN_HEIGHT });
    expect(scrollWindow).toHaveBeenCalledWith(
      expect.objectContaining({ top: 10 }),
    );
  });
});

/** Starts a table without height: it is as high as all rows, and something around it scrolls. */
function mountInParent(hasParent: boolean) {
  const total = ROW_COUNT * ROW_HEIGHT;
  const parent = createBox("auto", PARENT_HEIGHT, total);
  const viewport = createBox("visible", total, total).element;
  const rows = document.createElement("div");
  vi.spyOn(rows, "getBoundingClientRect").mockReturnValue(createRect(0, total));
  viewport.append(rows);
  if (hasParent) {
    parent.element.append(viewport);
    attachToPage(parent.element);
  } else {
    attachToPage(viewport);
  }
  vi.stubGlobal("innerHeight", SCREEN_HEIGHT);
  const scrollWindow = vi
    .spyOn(window, "scrollBy")
    .mockImplementation(() => {});

  const { table, start } = createTable({
    label: "Items",
    columns: [{ field: "name" }],
    rows: makeRows(ROW_COUNT),
    pagination: false,
  });
  table.elements.viewport = viewport;
  table.elements.rows = rows;
  cleanUps.push(start());
  return { api: table.api, parent, scrollWindow };
}

describe("api scroll of a table without height", () => {
  // The row at index 50 ends 51 rows below the start of the rows.
  const END_OF_ROW_50 = 51 * ROW_HEIGHT;

  it("scrolls the parent with scrollToIndexes and scroll", () => {
    const { api, parent, scrollWindow } = mountInParent(true);

    api.scrollToIndexes({ rowIndex: 50 });
    expect(parent.scrollBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ top: END_OF_ROW_50 - PARENT_HEIGHT }),
    );

    api.scroll({ top: 100 });
    expect(parent.scrollBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ top: 100 }),
    );
    expect(scrollWindow).not.toHaveBeenCalled();
  });

  it("scrolls the window without a parent", () => {
    const { api, scrollWindow } = mountInParent(false);

    api.scrollToIndexes({ rowIndex: 50 });

    expect(scrollWindow).toHaveBeenLastCalledWith(
      expect.objectContaining({ top: END_OF_ROW_50 - SCREEN_HEIGHT }),
    );
  });
});

function setup(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "Items",
    columns: [{ field: "name" }],
    rows: makeRows(3),
    ...props,
  }).table;
}

describe("createSelector", () => {
  it("reads the input again only after a change of the state", () => {
    const readInput = vi.fn((table: Table) => ({
      density: table.api.getDensity(),
    }));
    const select = createSelector(readInput, ({ density }) => ({ density }));
    const table = setup();

    const first = select(table);
    expect(select(table)).toBe(first);
    expect(readInput).toHaveBeenCalledTimes(1);

    table.api.setDensity("compact");

    expect(select(table)).toEqual({ density: "compact" });
    expect(readInput).toHaveBeenCalledTimes(2);
  });

  it("gives new row positions after resetRowHeights", () => {
    let height = 30;
    const table = setup({ getRowHeight: () => height });
    const before = table.selectors.rowPositions();
    height = 60;
    expect(table.selectors.rowPositions()).toBe(before);

    table.api.resetRowHeights();

    expect(table.selectors.rowPositions().heights).toEqual([60, 60, 60]);
  });
});
