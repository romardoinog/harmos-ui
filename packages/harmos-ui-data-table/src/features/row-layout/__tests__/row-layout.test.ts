import { type KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type Density, type RowOrderChange } from "../types";

const ROWS = [
  { id: 1, name: "a" },
  { id: 2, name: "b" },
  { id: 3, name: "c" },
  { id: 4, name: "d" },
];

function makeProps(props: Partial<DataTableProps> = {}): DataTableProps {
  return {
    label: "Items",
    rows: ROWS,
    columns: [{ field: "name" }],
    ...props,
  };
}

function setup(props: Partial<DataTableProps> = {}) {
  return createTable(makeProps(props));
}

const heights = (table: Table) => table.selectors.rowPositions().heights;

const order = (table: Table) => table.api.getSortedRowIds();

function keyDown(key: string): KeyboardEvent<Element> & TableDomEvent {
  const nativeEvent = new window.KeyboardEvent("keydown", {
    key,
    altKey: true,
  });
  let isPrevented = false;
  let isStopped = false;
  return {
    key,
    code: key,
    altKey: true,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    repeat: false,
    charCode: 0,
    keyCode: 0,
    which: 0,
    location: 0,
    locale: "en",
    getModifierState: (modifier) => modifier === "Alt",
    detail: 0,
    view: {
      document,
      styleMedia: { type: "screen", matchMedium: () => false },
    },
    nativeEvent,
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

/** Publishes Alt with a key on the cell of a row, as the focus of the table does. */
function pressAlt(table: Table, id: RowId, key: string) {
  const params = table.api.getCellParams(id, "name");
  if (params == null) throw new Error(`no cell for row ${String(id)}`);
  const event = keyDown(key);
  table.events.publish("cellKeyDown", { params, event }, event);
}

describe("row heights", () => {
  it("places rows of 44 pixels one under the other by default", () => {
    const { table } = setup();

    expect(table.api.getDensity()).toBe("standard");
    expect(table.selectors.rowPositions()).toEqual({
      tops: [0, 44, 88, 132],
      heights: [44, 44, 44, 44],
      totalHeight: 176,
    });
  });

  it.each<[Density, number]>([
    ["compact", 70],
    ["standard", 100],
    ["comfortable", 130],
  ])("scales rowHeight for the %s density", (density, height) => {
    const { table } = setup({ rowHeight: 100 });

    table.api.setDensity(density);

    expect(heights(table)).toEqual([height, height, height, height]);
  });

  it("reports a new density to the callback and to densityChange", () => {
    const onDensityChange = vi.fn();
    const { table } = setup({
      initialState: { density: "compact" },
      onDensityChange,
    });
    const published: Array<Density> = [];
    table.events.subscribe("densityChange", (density) => {
      published.push(density);
    });
    expect(table.api.getDensity()).toBe("compact");

    table.api.setDensity("comfortable");

    expect(table.api.getDensity()).toBe("comfortable");
    expect(onDensityChange).toHaveBeenCalledWith("comfortable");
    expect(published).toEqual(["comfortable"]);
  });

  it("changes a controlled density only through the prop", () => {
    const onDensityChange = vi.fn();
    const props = makeProps({
      rowHeight: 100,
      density: "standard",
      onDensityChange,
    });
    const { table, updateProps } = createTable(props);

    table.api.setDensity("compact");
    expect(onDensityChange).toHaveBeenCalledWith("compact");
    expect(table.api.getDensity()).toBe("standard");

    updateProps({ ...props, density: "compact" });
    expect(heights(table)).toEqual([70, 70, 70, 70]);
  });

  it("takes a number of getRowHeight as it is, and rowHeight for null", () => {
    const factors = new Set<number>();
    const { table } = setup({
      rowHeight: 100,
      initialState: { density: "compact" },
      getRowHeight: ({ id, densityFactor }) => {
        factors.add(densityFactor);
        return id === 2 ? 80 : null;
      },
    });

    expect(heights(table)).toEqual([70, 80, 70, 70]);
    expect([...factors]).toEqual([0.7]);
  });

  it("estimates an auto row that is not measured", () => {
    const { table } = setup({
      rowHeight: 60,
      getRowHeight: () => "auto",
      getEstimatedRowHeight: ({ id }) => (id === 1 ? 120 : null),
    });

    expect(heights(table)).toEqual([120, 60, 60, 60]);
  });

  it("asks getRowHeight again after resetRowHeights", () => {
    let height = 60;
    const { table } = setup({ getRowHeight: () => height });
    expect(heights(table)).toEqual([60, 60, 60, 60]);

    height = 90;
    table.api.resetRowHeights();

    expect(heights(table)).toEqual([90, 90, 90, 90]);
  });

  it("adds the spacing of getRowSpacing to each row of the page", () => {
    const { table } = setup({
      rowHeight: 100,
      paginationModel: { page: 0, pageSize: 3 },
      getRowSpacing: ({ isFirstVisible, isLastVisible }) => ({
        top: isFirstVisible ? 0 : 5,
        bottom: isLastVisible ? 0 : 10,
      }),
    });

    expect(table.selectors.rowPositions()).toEqual({
      tops: [0, 110, 225],
      heights: [110, 115, 105],
      totalHeight: 330,
    });
  });
});

describe("space below the last row of a table without a footer", () => {
  // T4.5: EDGE_SPACE is 4 px for both top and end.
  it.each<[string, Partial<DataTableProps>, Array<number>, number]>([
    ["counts with `hideFooter`", { hideFooter: true }, [44, 44, 44, 48], 180],
    ["does not count with a footer", {}, [44, 44, 44, 44], 176],
    [
      "counts on a fixed height of the app",
      { hideFooter: true, getRowHeight: () => 60 },
      [60, 60, 60, 64],
      244,
    ],
  ])("%s", (_case, props, expected, totalHeight) => {
    const { table } = setup(props);

    expect(heights(table)).toEqual(expected);
    expect(table.selectors.rowPositions().totalHeight).toBe(totalHeight);
  });

  it("is not added to a measured height, which has it already", () => {
    const { table } = setup({ hideFooter: true, getRowHeight: () => "auto" });

    table.store.setState({
      measuredRowHeights: new Map(ROWS.map(({ id }) => [id, 70])),
    });

    expect(heights(table)).toEqual([70, 70, 70, 70]);
    expect(table.selectors.rowPositions().totalHeight).toBe(280);
  });
});

describe("detail panels", () => {
  const getDetailPanelContent: NonNullable<
    DataTableProps["getDetailPanelContent"]
  > = ({ id }) => (id === 3 ? null : "panel");

  it.each<[string, Partial<DataTableProps>, number]>([
    ["500 pixels by default", {}, 600],
    ["getDetailPanelHeight", { getDetailPanelHeight: () => 200 }, 300],
  ])("adds %s under an open row with content", (_source, props, height) => {
    const { table } = setup({
      rowHeight: 100,
      getDetailPanelContent,
      initialState: { detailPanel: { expandedRowIds: [1, 3] } },
      ...props,
    });

    expect(heights(table)).toEqual([height, 100, 100, 100]);
  });

  it("opens and closes several panels and reports each change", () => {
    const onDetailPanelExpandedRowIdsChange = vi.fn();
    const { table } = setup({
      getDetailPanelContent,
      onDetailPanelExpandedRowIdsChange,
    });

    table.api.toggleDetailPanel(1);
    table.api.toggleDetailPanel(2);
    table.api.toggleDetailPanel(1);
    expect(table.api.getExpandedDetailPanels()).toEqual(new Set([2]));
    expect(onDetailPanelExpandedRowIdsChange).toHaveBeenCalledTimes(3);
    expect(onDetailPanelExpandedRowIdsChange).toHaveBeenLastCalledWith(
      new Set([2]),
    );

    table.api.setExpandedDetailPanels(new Set([1, 4]));
    expect(table.api.getExpandedDetailPanels()).toEqual(new Set([1, 4]));
  });

  it("changes controlled panels only through the prop", () => {
    const onDetailPanelExpandedRowIdsChange = vi.fn();
    const props = makeProps({
      rowHeight: 100,
      getDetailPanelContent,
      detailPanelExpandedRowIds: new Set<RowId>([2]),
      onDetailPanelExpandedRowIdsChange,
    });
    const { table, updateProps } = createTable(props);

    table.api.toggleDetailPanel(1);
    expect(onDetailPanelExpandedRowIdsChange).toHaveBeenCalledWith(
      new Set([1, 2]),
    );
    expect(table.api.getExpandedDetailPanels()).toEqual(new Set([2]));

    updateProps({ ...props, detailPanelExpandedRowIds: new Set([1]) });
    expect(heights(table)).toEqual([600, 100, 100, 100]);
  });
});

describe("scrolling", () => {
  it("renders every row of the page while the viewport has no size", () => {
    const { table } = setup({
      paginationModel: { page: 0, pageSize: 3 },
      initialState: { scroll: { top: 5000 } },
    });

    expect(table.api.getRenderRange()).toMatchObject({
      firstRowIndex: 0,
      lastRowIndex: 3,
    });
  });

  it("keeps the axis that scroll does not name", () => {
    const { table } = setup({
      initialState: { scroll: { top: 40, start: 5 } },
    });

    table.api.scroll({ top: 100 });

    expect(table.api.getScrollPosition()).toEqual({ top: 100, start: 5 });
  });

  it("does not move for a row index that is out of range", () => {
    const { table } = setup();

    expect(table.api.scrollToIndexes({ rowIndex: 99 })).toBe(false);
  });
});

describe("row reordering", () => {
  it("moves a row to an index and reports the change once", () => {
    const onRowOrderChange = vi.fn();
    const { table } = setup({ rowReordering: true, onRowOrderChange });
    const published: Array<RowOrderChange> = [];
    table.events.subscribe("rowOrderChange", (change) => {
      published.push(change);
    });

    table.api.setRowIndex(1, 2);

    expect(order(table)).toEqual([2, 3, 1, 4]);
    expect(onRowOrderChange).toHaveBeenCalledTimes(1);
    expect(published).toEqual([
      expect.objectContaining({ row: ROWS[0], oldIndex: 0, targetIndex: 2 }),
    ]);
    const change = published[0];
    expect(change?.newParent).toBe(change?.oldParent);
  });

  it.each([
    ["above", [1, 4, 2, 3]],
    ["below", [1, 2, 4, 3]],
  ] as const)("drops a row %s the target", async (position, expected) => {
    const { table } = setup({ rowReordering: true });

    await table.api.setRowPosition(4, 2, position);

    expect(order(table)).toEqual(expected);
  });

  it.each([
    ["ArrowUp", [2, 1, 3, 4]],
    ["ArrowDown", [1, 3, 2, 4]],
    ["Home", [2, 1, 3, 4]],
    ["End", [1, 3, 4, 2]],
  ])("moves the focused row with Alt and %s", (key, expected) => {
    const onRowOrderChange = vi.fn();
    const { table } = setup({ rowReordering: true, onRowOrderChange });

    pressAlt(table, 2, key);

    expect(order(table)).toEqual(expected);
    expect(onRowOrderChange).toHaveBeenCalledTimes(1);
  });

  it("keeps a key press inside of the current page", () => {
    const { table } = setup({
      rowReordering: true,
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 3 } },
      },
    });

    pressAlt(table, 1, "End");

    expect(order(table)).toEqual([2, 3, 1, 4]);
  });

  it("stops Alt and End before the first place that isValidRowReorder rejects", () => {
    const { table } = setup({
      rowReordering: true,
      isValidRowReorder: ({ targetNode }) => targetNode.id !== 3,
    });

    pressAlt(table, 1, "End");

    expect(order(table)).toEqual([2, 1, 3, 4]);
  });

  it.each<[string, Partial<DataTableProps>]>([
    ["without rowReordering", { rowReordering: false }],
    [
      "for a row that isRowReorderable rejects",
      { isRowReorderable: () => false },
    ],
    [
      "while a sort is applied",
      { sortModel: [{ field: "name", sort: "asc" }] },
    ],
  ])("does not move a row %s", (_case, props) => {
    const onRowOrderChange = vi.fn();
    const { table } = setup({
      rowReordering: true,
      onRowOrderChange,
      ...props,
    });

    pressAlt(table, 2, "ArrowDown");

    expect(onRowOrderChange).not.toHaveBeenCalled();
    expect(order(table)).toEqual([1, 2, 3, 4]);
  });
});
