import { type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { CHECK_FIELD } from "../../../core/fields";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type RowSelectionModel } from "../types";

interface Mods {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

const ROWS = [
  { id: 1, name: "Ana", age: 30, city: "Cebu" },
  { id: 2, name: "Ben", age: 17, city: "Davao" },
  { id: 3, name: "Cai", age: 40, city: "Iloilo" },
  { id: 4, name: "Dee", age: 50, city: "Vigan" },
];

const COLUMNS: DataTableProps["columns"] = [
  { field: "name", editable: true },
  { field: "age", type: "number", editable: true },
  { field: "city" },
];

const TREE_ROWS = [
  { id: "asia", path: ["Asia"] },
  { id: "ph", path: ["Asia", "Philippines"] },
  { id: "jp", path: ["Asia", "Japan"] },
];

function setup(props: Partial<DataTableProps> = {}) {
  const full = { label: "People", rows: ROWS, columns: COLUMNS, ...props };
  const controller = createTable(full);
  controller.start();
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...full, ...next });
  return { ...controller, api: controller.table.api, update };
}

type Controller = ReturnType<typeof setup>;

function baseEvent(type: string) {
  const target = document.createElement("div");
  return {
    type,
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
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    getModifierState: () => false,
  };
}

function mouseFields(type: string) {
  return {
    ...baseEvent(type),
    button: 0,
    buttons: 1,
    clientX: 0,
    clientY: 0,
    movementX: 0,
    movementY: 0,
    pageX: 0,
    pageY: 0,
    screenX: 0,
    screenY: 0,
    relatedTarget: null,
  };
}

function mouseEvent(mods: Mods): MouseEvent & TableDomEvent {
  const nativeEvent = new window.MouseEvent("click", mods);
  return { ...mouseFields("click"), nativeEvent, ...mods };
}

function pointerEvent(mods: Mods): PointerEvent & TableDomEvent {
  return {
    ...mouseFields("pointerdown"),
    nativeEvent: new window.PointerEvent("pointerdown", mods),
    pointerId: 1,
    pressure: 0.5,
    tangentialPressure: 0,
    tiltX: 0,
    tiltY: 0,
    twist: 0,
    width: 1,
    height: 1,
    pointerType: "mouse",
    isPrimary: true,
    ...mods,
  };
}

function keyEvent(key: string, mods: Mods): KeyboardEvent & TableDomEvent {
  return {
    ...baseEvent("keydown"),
    nativeEvent: new window.KeyboardEvent("keydown", { key, ...mods }),
    key,
    code: key,
    charCode: 0,
    keyCode: 0,
    which: 0,
    locale: "",
    location: 0,
    repeat: false,
    ...mods,
  };
}

function cellParams(api: DataTableApi, id: RowId, field: string) {
  const params = api.getCellParams(id, field);
  if (params == null) throw new Error(`no cell ${id} ${field}`);
  return params;
}

function clickRow({ table, api }: Controller, id: RowId, mods: Mods = {}) {
  const row = api.getRow(id);
  if (row == null) throw new Error(`no row ${id}`);
  const event = mouseEvent(mods);
  table.events.publish("rowClick", { params: { id, row, api }, event }, event);
}

function clickCell(
  { table, api }: Controller,
  id: RowId,
  field: string,
  mods: Mods = {},
) {
  const params = cellParams(api, id, field);
  const down = pointerEvent(mods);
  table.events.publish("cellPointerDown", { params, event: down }, down);
  const click = mouseEvent(mods);
  table.events.publish("cellClick", { params, event: click }, click);
}

function press(
  { table, api }: Controller,
  id: RowId,
  field: string,
  key: string,
  mods: Mods = {},
) {
  const params = cellParams(api, id, field);
  const event = keyEvent(key, mods);
  table.events.publish("cellKeyDown", { params, event }, event);
}

function selectedRows({ api }: Controller) {
  return new Set(api.getAllRowIds().filter((id) => api.isRowSelected(id)));
}

function selectedCells({ api }: Controller) {
  return new Set(
    api.getSelectedCellsAsArray().map(({ id, field }) => `${id}:${field}`),
  );
}

describe("row selection methods", () => {
  it("adds, removes and resets rows", () => {
    const controller = setup();
    const { api } = controller;
    api.selectRow(1, true);
    api.selectRows([2, 3], true);
    api.selectRow(1, false);
    expect(selectedRows(controller)).toEqual(new Set([2, 3]));
    api.selectRows([2], false);
    api.selectRow(4, true, true);
    expect(selectedRows(controller)).toEqual(new Set([4]));
    api.selectRows([1, 2], true, true);
    expect(new Set(api.getSelectedRows().keys())).toEqual(new Set([1, 2]));
    expect(api.getSelectedRows().get(2)).toBe(ROWS[1]);
  });

  it.each([
    ["downwards", 2, 4],
    ["upwards", 4, 2],
  ])("selects a range %s with both ends", (_name, startId, endId) => {
    const controller = setup();
    controller.api.selectRowRange({ startId, endId }, true);
    expect(selectedRows(controller)).toEqual(new Set([2, 3, 4]));
  });

  it("reads and changes an exclude model", () => {
    const controller = setup();
    const { api } = controller;
    api.setRowSelectionModel({ type: "exclude", ids: new Set([2]) });
    expect(new Set(api.getSelectedRows().keys())).toEqual(new Set([1, 3, 4]));
    api.selectRow(2, true);
    api.selectRow(3, false);
    expect(selectedRows(controller)).toEqual(new Set([1, 2, 4]));
  });

  it("tells the callback and the event about a change", () => {
    const onChange = vi.fn();
    const onEvent = vi.fn();
    const { api, table } = setup({ onRowSelectionModelChange: onChange });
    table.events.subscribe("rowSelectionChange", onEvent);
    api.selectRow(1, true);
    const model = { type: "include", ids: new Set([1]) };
    expect(onChange.mock.lastCall?.[0]).toEqual(model);
    expect(onEvent.mock.lastCall?.[0]).toEqual(model);
  });

  it("leaves a controlled model to the app", () => {
    const onChange = vi.fn();
    const { api, update } = setup({
      rowSelectionModel: { type: "include", ids: new Set() },
      onRowSelectionModelChange: onChange,
    });
    api.selectRow(1, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(api.isRowSelected(1)).toBe(false);
    update({ rowSelectionModel: { type: "include", ids: new Set([1]) } });
    expect(api.isRowSelected(1)).toBe(true);
  });

  it("keeps a row that is not selectable out of every action", () => {
    const controller = setup({ isRowSelectable: ({ id }) => id !== 2 });
    const { api } = controller;
    expect(api.isRowSelectable(2)).toBe(false);
    expect(api.isRowSelectable(1)).toBe(true);
    clickRow(controller, 2);
    press(controller, 2, "name", " ", { shiftKey: true });
    expect(selectedRows(controller)).toEqual(new Set());
    api.selectRowRange({ startId: 1, endId: 3 }, true);
    expect(selectedRows(controller)).toEqual(new Set([1, 3]));
  });
});

describe("row selection by a person", () => {
  it("selects on a click and deselects on the next one", () => {
    const controller = setup();
    clickRow(controller, 1);
    clickRow(controller, 2);
    expect(selectedRows(controller)).toEqual(new Set([2]));
    clickRow(controller, 2);
    expect(selectedRows(controller)).toEqual(new Set());
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Cmd", { metaKey: true }],
  ])("adds and removes one row with %s and a click", (_name, mods) => {
    const controller = setup();
    clickRow(controller, 1);
    clickRow(controller, 3, mods);
    expect(selectedRows(controller)).toEqual(new Set([1, 3]));
    clickRow(controller, 1, mods);
    expect(selectedRows(controller)).toEqual(new Set([3]));
  });

  it("selects from the anchor row with Shift and a click", () => {
    const controller = setup();
    clickRow(controller, 2);
    clickRow(controller, 4, { shiftKey: true });
    expect(selectedRows(controller)).toEqual(new Set([2, 3, 4]));
  });

  it("toggles with Shift+Space and extends with Shift+ArrowDown", () => {
    const controller = setup();
    controller.api.setCellFocus(1, "name");
    press(controller, 1, "name", " ", { shiftKey: true });
    expect(selectedRows(controller)).toEqual(new Set([1]));
    press(controller, 1, "name", "ArrowDown", { shiftKey: true });
    expect(selectedRows(controller)).toEqual(new Set([1, 2]));
    press(controller, 2, "name", " ", { shiftKey: true });
    expect(selectedRows(controller)).toEqual(new Set([1]));
  });

  it.each<[string, Partial<DataTableProps>]>([
    ["rowSelection is false", { rowSelection: false }],
    ["clicks are disabled", { disableRowSelectionOnClick: true }],
    [
      "onRowClick prevents the default",
      {
        onRowClick: (_params, event) => {
          event.defaultTablePrevented = true;
        },
      },
    ],
  ])("selects nothing on a click if %s", (_name, props) => {
    const controller = setup(props);
    clickRow(controller, 1);
    expect(selectedRows(controller)).toEqual(new Set());
  });

  it("holds one row if multiple selection is disabled", () => {
    const controller = setup({ disableMultipleRowSelection: true });
    clickRow(controller, 1);
    clickRow(controller, 2, { ctrlKey: true });
    expect(selectedRows(controller)).toEqual(new Set([2]));
    controller.api.selectRow(3, true);
    expect(selectedRows(controller)).toEqual(new Set([3]));
  });

  it("selects every row with Ctrl+A, also on other pages", () => {
    const controller = setup({
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 2 } },
      },
    });
    press(controller, 1, "name", "a", { ctrlKey: true });
    expect(selectedRows(controller)).toEqual(new Set([1, 2, 3, 4]));
  });

  it("lists every id on select all without the exclude model", () => {
    const controller = setup({ disableRowSelectionExcludeModel: true });
    press(controller, 1, "name", "a", { ctrlKey: true });
    expect(controller.api.getRowSelectionModel()).toEqual({
      type: "include",
      ids: new Set([1, 2, 3, 4]),
    });
  });
});

describe("row selection and the data", () => {
  it.each([
    [false, [1]],
    [true, [1, 2]],
  ])(
    "handles filtered rows with keepNonExistentRowsSelected %s",
    (keepNonExistentRowsSelected, expected) => {
      const controller = setup({ keepNonExistentRowsSelected });
      controller.api.selectRows([1, 2], true);
      controller.api.setFilterModel({
        items: [{ field: "age", operator: ">", value: 18 }],
      });
      expect(selectedRows(controller)).toEqual(new Set(expected));
    },
  );

  it.each([
    [false, [1]],
    [true, [1, 2]],
  ])(
    "handles a deleted row with keepNonExistentRowsSelected %s",
    (keepNonExistentRowsSelected, expected) => {
      const { api } = setup({ keepNonExistentRowsSelected });
      api.selectRows([1, 2], true);
      const removal: { id: number; _action: "delete" } = {
        id: 2,
        _action: "delete",
      };
      api.updateRows([removal]);
      expect(api.getRowSelectionModel().ids).toEqual(new Set(expected));
    },
  );

  it("reports only ids of rows to the callback", () => {
    const onChange = vi.fn();
    const { api } = setup({ onRowSelectionModelChange: onChange });
    api.setRowSelectionModel({ type: "include", ids: new Set([1, 99]) });
    expect(onChange.mock.lastCall?.[0].ids).toEqual(new Set([1]));
  });
});

describe("selection propagation", () => {
  function tree(parents: boolean, descendants: boolean) {
    return setup({
      rows: TREE_ROWS,
      columns: [{ field: "id" }],
      treeData: true,
      getTreeDataPath: (row) => {
        const path: unknown = Reflect.get(row, "path");
        return Array.isArray(path) ? path.map(String) : [];
      },
      rowSelectionPropagation: { parents, descendants },
    });
  }

  it.each([
    [true, ["asia", "ph", "jp"]],
    [false, ["asia"]],
  ])("follows descendants %s from a parent", (descendants, expected) => {
    const controller = tree(false, descendants);
    controller.api.selectRow("asia", true);
    expect(selectedRows(controller)).toEqual(new Set(expected));
    controller.api.selectRow("asia", false);
    expect(selectedRows(controller)).toEqual(new Set());
  });

  it("selects the parent once all its rows are selected", () => {
    const controller = tree(true, false);
    controller.api.selectRow("ph", true);
    expect(controller.api.isRowSelected("asia")).toBe(false);
    controller.api.selectRow("jp", true);
    expect(controller.api.isRowSelected("asia")).toBe(true);
    controller.api.selectRow("ph", false);
    expect(selectedRows(controller)).toEqual(new Set(["jp"]));
  });

  it("propagates a model only on request", () => {
    const controller = tree(true, true);
    const model: RowSelectionModel = {
      type: "include",
      ids: new Set(["asia"]),
    };
    expect(controller.api.getPropagatedRowSelectionModel(model).ids).toEqual(
      new Set(["asia", "ph", "jp"]),
    );
    controller.api.setRowSelectionModel(model);
    expect(selectedRows(controller)).toEqual(new Set(["asia"]));
  });
});

describe("cell selection", () => {
  const cells = (props: Partial<DataTableProps> = {}) =>
    setup({ cellSelection: true, ...props });

  it("replaces the model and reports it", () => {
    const onChange = vi.fn();
    const onEvent = vi.fn();
    const controller = cells({ onCellSelectionModelChange: onChange });
    const { api, table } = controller;
    table.events.subscribe("cellSelectionChange", onEvent);
    api.setCellSelectionModel(new Map([[1, new Set(["name"])]]));
    const next = new Map([[2, new Set(["age"])]]);
    api.setCellSelectionModel(next);
    expect(api.isCellSelected(1, "name")).toBe(false);
    expect(api.isCellSelected(2, "age")).toBe(true);
    expect(selectedCells(controller)).toEqual(new Set(["2:age"]));
    expect(onChange.mock.lastCall?.[0]).toEqual(next);
    expect(onEvent.mock.lastCall?.[0]).toEqual(next);
  });

  it("leaves a controlled model to the app", () => {
    const onChange = vi.fn();
    const { api, update } = cells({
      cellSelectionModel: new Map(),
      onCellSelectionModelChange: onChange,
    });
    const next = new Map([[1, new Set(["name"])]]);
    api.setCellSelectionModel(next);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(api.isCellSelected(1, "name")).toBe(false);
    update({ cellSelectionModel: next });
    expect(api.isCellSelected(1, "name")).toBe(true);
  });

  it.each([
    [false, ["2:age", "2:city", "3:age", "3:city"]],
    [true, ["1:name", "2:age", "2:city", "3:age", "3:city"]],
  ])("selects a block and keeps others %s", (keepOther, expected) => {
    const controller = cells();
    const { api } = controller;
    api.setCellSelectionModel(new Map([[1, new Set(["name"])]]));
    api.selectCellRange(
      { id: 3, field: "city" },
      { id: 2, field: "age" },
      keepOther,
    );
    expect(selectedCells(controller)).toEqual(new Set(expected));
  });

  it("selects, adds, removes and ranges with clicks", () => {
    const controller = cells();
    clickCell(controller, 1, "name");
    clickCell(controller, 3, "city", { ctrlKey: true });
    expect(selectedCells(controller)).toEqual(new Set(["1:name", "3:city"]));
    clickCell(controller, 3, "city", { ctrlKey: true });
    expect(selectedCells(controller)).toEqual(new Set(["1:name"]));
    clickCell(controller, 1, "name");
    clickCell(controller, 2, "age", { shiftKey: true });
    expect(selectedCells(controller)).toEqual(
      new Set(["1:name", "1:age", "2:name", "2:age"]),
    );
    clickCell(controller, 4, "city");
    expect(selectedCells(controller)).toEqual(new Set(["4:city"]));
  });

  it("selects a block by dragging", () => {
    const controller = cells();
    const { table, api } = controller;
    const down = pointerEvent({});
    const start = cellParams(api, 1, "name");
    table.events.publish(
      "cellPointerDown",
      { params: start, event: down },
      down,
    );
    const enter = pointerEvent({});
    const end = cellParams(api, 2, "age");
    table.events.publish(
      "cellPointerEnter",
      { params: end, event: enter },
      enter,
    );
    expect(selectedCells(controller)).toEqual(
      new Set(["1:name", "1:age", "2:name", "2:age"]),
    );
  });

  it("selects no cell without cellSelection", () => {
    const controller = setup();
    clickCell(controller, 1, "name");
    expect(controller.api.getCellSelectionModel().size).toBe(0);
  });

  it("toggles the cell, not the row, with Shift+Space", () => {
    const controller = cells();
    controller.api.setCellFocus(2, "age");
    press(controller, 2, "age", " ", { shiftKey: true });
    expect(selectedCells(controller)).toEqual(new Set(["2:age"]));
    expect(selectedRows(controller)).toEqual(new Set());
  });

  it("extends the block with Shift and the arrows", () => {
    const controller = cells();
    controller.api.setCellFocus(1, "name");
    clickCell(controller, 1, "name");
    press(controller, 1, "name", "ArrowRight", { shiftKey: true });
    press(controller, 1, "age", "ArrowDown", { shiftKey: true });
    expect(selectedCells(controller)).toEqual(
      new Set(["1:name", "1:age", "2:name", "2:age"]),
    );
  });

  it("selects the data cells of the page with Ctrl+A", () => {
    const controller = cells({
      checkboxSelection: true,
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 2 } },
      },
    });
    press(controller, 1, "name", "a", { ctrlKey: true });
    expect(controller.api.isCellSelected(1, CHECK_FIELD)).toBe(false);
    expect(selectedCells(controller)).toEqual(
      new Set(["1:name", "1:age", "1:city", "2:name", "2:age", "2:city"]),
    );
    expect(selectedRows(controller)).toEqual(new Set());
  });
});

describe("copy and fill", () => {
  const AGE_TEXT: DataTableProps["columns"] = [
    { field: "name" },
    { field: "age", valueFormatter: (value) => `${String(value)}y` },
  ];

  it.each([
    ["a tab", undefined, "Ana\t30y\nBen\t17y"],
    ["the given delimiter", ";", "Ana;30y\nBen;17y"],
  ])("copies the block with %s", async (_name, delimiter, text) => {
    const onClipboardCopy = vi.fn();
    const onEvent = vi.fn();
    const controller = setup({
      columns: AGE_TEXT,
      cellSelection: true,
      clipboardCopyCellDelimiter: delimiter,
      onClipboardCopy,
    });
    controller.table.events.subscribe("clipboardCopy", onEvent);
    controller.api.selectCellRange(
      { id: 1, field: "name" },
      { id: 2, field: "age" },
    );
    press(controller, 1, "name", "c", { ctrlKey: true });
    await vi.waitFor(() => expect(onClipboardCopy).toHaveBeenCalled());
    expect(onClipboardCopy.mock.lastCall?.[0]).toBe(text);
    expect(onEvent.mock.lastCall?.[0]).toBe(text);
  });

  it("fills down with Ctrl+D and skips a locked cell", async () => {
    const processRowUpdate = vi.fn((newRow: object) => newRow);
    const controller = setup({
      cellSelection: true,
      cellSelectionFillHandle: true,
      isCellEditable: ({ id }) => id !== 2,
      processRowUpdate,
    });
    const { api } = controller;
    api.selectCellRange({ id: 1, field: "age" }, { id: 3, field: "age" });
    press(controller, 1, "age", "d", { ctrlKey: true });
    await vi.waitFor(() => expect(api.getRow(3)).toMatchObject({ age: 30 }));
    expect(api.getRow(2)).toMatchObject({ age: 17 });
    expect(api.getRow(4)).toMatchObject({ age: 50 });
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
  });

  it("copies into the cell below with Ctrl+D on one cell", async () => {
    const controller = setup({
      cellSelection: true,
      cellSelectionFillHandle: true,
    });
    const { api } = controller;
    api.selectCellRange({ id: 1, field: "name" }, { id: 1, field: "name" });
    press(controller, 1, "name", "d", { ctrlKey: true });
    await vi.waitFor(() =>
      expect(api.getRow(2)).toMatchObject({ name: "Ana" }),
    );
    expect(api.getRow(3)).toMatchObject({ name: "Cai" });
  });

  it("copies to the right with Ctrl+R and moves the selection", async () => {
    const controller = setup({
      columns: [
        { field: "name", editable: true },
        { field: "city", editable: true },
      ],
      cellSelection: true,
      cellSelectionFillHandle: true,
    });
    const { api } = controller;
    api.selectCellRange({ id: 2, field: "name" }, { id: 2, field: "name" });
    press(controller, 2, "name", "r", { ctrlKey: true });
    await vi.waitFor(() =>
      expect(api.getRow(2)).toMatchObject({ city: "Ben" }),
    );
    expect(selectedCells(controller)).toEqual(new Set(["2:city"]));
  });
});
