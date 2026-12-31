import { type KeyboardEvent, type MouseEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type FocusTarget } from "../types";

interface Mods {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

const ROWS = [
  { id: 1, name: "Ana", age: 30, city: "Cebu" },
  { id: 2, name: "Ben", age: 17, city: "Davao" },
  { id: 3, name: "Cai", age: 40, city: "Iloilo" },
];

const COLUMNS: DataTableProps["columns"] = [
  { field: "name" },
  { field: "age", type: "number" },
  { field: "city" },
];

function setup(props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...props,
  });
  controller.start();
  const { table } = controller;
  return { table, api: table.api };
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

const cell = (id: RowId, field: string): FocusTarget => ({
  kind: "cell",
  id,
  field,
});

const header = (field: string): FocusTarget => ({ kind: "header", field });

/** Puts the focus on a target, presses a key there and returns the event. */
function pressOn(
  { table, api }: Controller,
  target: FocusTarget,
  key: string,
  mods: Mods = {},
) {
  const event = keyEvent(key, mods);
  const preventDefault = vi.spyOn(event, "preventDefault");
  if (target.kind === "cell") {
    api.setCellFocus(target.id, target.field);
    const params = cellParams(api, target.id, target.field);
    table.events.publish("cellKeyDown", { params, event }, event);
  } else {
    api.setColumnHeaderFocus(target.field);
    table.events.publish(
      "headerKeyDown",
      { field: target.field, event },
      event,
    );
  }
  return preventDefault;
}

const focused = (api: DataTableApi) => api.getState().focused;

describe("focus methods", () => {
  it("moves the focus to a cell or a title and reports it", () => {
    const { api, table } = setup();
    const onChange = vi.fn();
    table.events.subscribe("focusChange", onChange);
    expect(focused(api)).toBeNull();
    api.setCellFocus(2, "age");
    expect(focused(api)).toEqual(cell(2, "age"));
    expect(onChange.mock.lastCall?.[0]).toEqual(cell(2, "age"));
    api.setColumnHeaderFocus("city");
    expect(focused(api)).toEqual(header("city"));
    expect(onChange.mock.lastCall?.[0]).toEqual(header("city"));
  });

  it("finds no element before the table is in the page", () => {
    const { api } = setup();
    expect(api.getCellElement(1, "name")).toBeNull();
    expect(api.getRowElement(1)).toBeNull();
    expect(api.getColumnHeaderElement("name")).toBeNull();
  });
});

describe("keyboard focus", () => {
  it.each<[string, Mods, RowId, string]>([
    ["ArrowUp", {}, 1, "age"],
    ["ArrowDown", {}, 3, "age"],
    ["ArrowLeft", {}, 2, "name"],
    ["ArrowRight", {}, 2, "city"],
    ["Home", {}, 2, "name"],
    ["End", {}, 2, "city"],
    ["Home", { ctrlKey: true }, 1, "name"],
    ["End", { ctrlKey: true }, 3, "city"],
    ["End", { metaKey: true }, 3, "city"],
  ])("moves with %s %j", (key, mods, id, field) => {
    const controller = setup();
    pressOn(controller, cell(2, "age"), key, mods);
    expect(focused(controller.api)).toEqual(cell(id, field));
  });

  it.each<[string, RowId, string]>([
    ["ArrowLeft", 1, "name"],
    ["ArrowRight", 3, "city"],
    ["ArrowDown", 3, "city"],
  ])("does not wrap with %s at the edge", (key, id, field) => {
    const controller = setup();
    pressOn(controller, cell(id, field), key);
    expect(focused(controller.api)).toEqual(cell(id, field));
  });

  it("follows the order of the shown rows and columns", () => {
    const controller = setup({
      initialState: {
        columns: { columnVisibilityModel: { age: false } },
        sorting: { sortModel: [{ field: "age", sort: "asc" }] },
      },
    });
    pressOn(controller, cell(2, "name"), "ArrowRight");
    expect(focused(controller.api)).toEqual(cell(2, "city"));
    pressOn(controller, cell(2, "name"), "ArrowDown");
    expect(focused(controller.api)).toEqual(cell(1, "name"));
  });

  it.each<[FocusTarget, string, FocusTarget]>([
    [cell(1, "age"), "ArrowUp", header("age")],
    [header("age"), "ArrowDown", cell(1, "age")],
    [header("age"), "ArrowRight", header("city")],
    [header("age"), "ArrowLeft", header("name")],
  ])("moves from %j with %s", (from, key, to) => {
    const controller = setup();
    pressOn(controller, from, key);
    expect(focused(controller.api)).toEqual(to);
  });

  it("stays put if onCellKeyDown prevents the default", () => {
    const onCellKeyDown = vi.fn<NonNullable<DataTableProps["onCellKeyDown"]>>(
      (_params, event) => {
        event.defaultTablePrevented = true;
      },
    );
    const controller = setup({ onCellKeyDown });
    pressOn(controller, cell(2, "age"), "ArrowDown");
    expect(focused(controller.api)).toEqual(cell(2, "age"));
    expect(onCellKeyDown.mock.lastCall?.[0]).toMatchObject({
      id: 2,
      field: "age",
    });
  });
});

describe("Tab key", () => {
  const BACK = { shiftKey: true };

  it.each<[DataTableProps["tabNavigation"], FocusTarget, Mods, FocusTarget]>([
    ["content", cell(1, "name"), {}, cell(1, "age")],
    ["content", cell(1, "city"), {}, cell(2, "name")],
    ["content", cell(2, "name"), BACK, cell(1, "city")],
    ["content", header("city"), {}, cell(1, "name")],
    ["header", header("name"), {}, header("age")],
    ["header", cell(2, "age"), BACK, header("city")],
    ["all", cell(1, "city"), {}, cell(2, "name")],
    ["all", header("name"), {}, header("age")],
  ])(
    "walks with tabNavigation %s from %j %j",
    (tabNavigation, from, mods, to) => {
      const controller = setup({ tabNavigation });
      const preventDefault = pressOn(controller, from, "Tab", mods);
      expect(focused(controller.api)).toEqual(to);
      expect(preventDefault).toHaveBeenCalled();
    },
  );

  it.each<[DataTableProps["tabNavigation"], FocusTarget]>([
    [undefined, cell(1, "name")],
    ["none", cell(1, "name")],
    ["none", header("name")],
    ["header", cell(1, "name")],
  ])(
    "leaves Tab to the page with tabNavigation %s on %j",
    (tabNavigation, from) => {
      const controller = setup({ tabNavigation });
      const preventDefault = pressOn(controller, from, "Tab");
      expect(focused(controller.api)).toEqual(from);
      expect(preventDefault).not.toHaveBeenCalled();
    },
  );
});

describe("click callbacks", () => {
  it.each<
    ["cellClick" | "cellDoubleClick", "onCellClick" | "onCellDoubleClick"]
  >([
    ["cellClick", "onCellClick"],
    ["cellDoubleClick", "onCellDoubleClick"],
  ])("runs the callback for %s", (eventName, propName) => {
    const callback = vi.fn();
    const { api, table } = setup({ [propName]: callback });
    const params = cellParams(api, 1, "name");
    const event = mouseEvent({});
    table.events.publish(eventName, { params, event }, event);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(params, event);
  });

  it.each<["rowClick" | "rowDoubleClick", "onRowClick" | "onRowDoubleClick"]>([
    ["rowClick", "onRowClick"],
    ["rowDoubleClick", "onRowDoubleClick"],
  ])("runs the callback for %s", (eventName, propName) => {
    const callback = vi.fn();
    const { api, table } = setup({ [propName]: callback });
    const row = api.getRow(1);
    if (row == null) throw new Error("no row");
    const params = { id: 1, row, api, isAutoGeneratedRow: false as const };
    const event = mouseEvent({});
    table.events.publish(eventName, { params, event }, event);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(params, event);
  });
});
