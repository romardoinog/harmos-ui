import { type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { type TableDomEvent } from "../../../core/create-events";
import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

interface Mods {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

const ROWS = [
  { id: 1, name: "Ana", age: 30, city: "Cebu" },
  { id: 2, name: "Ben", age: 17, city: "Davao" },
];

const COLUMNS: DataTableProps["columns"] = [
  { field: "name", editable: true },
  { field: "age", type: "number", editable: true },
  { field: "city" },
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

function doubleClick({ table, api }: Controller, id: RowId, field: string) {
  const params = cellParams(api, id, field);
  const event: MouseEvent & TableDomEvent = {
    ...mouseFields("dblclick"),
    nativeEvent: new window.MouseEvent("dblclick"),
  };
  table.events.publish("cellDoubleClick", { params, event }, event);
}

function blur({ table, api }: Controller, id: RowId, field: string) {
  const params = cellParams(api, id, field);
  const event: FocusEvent & TableDomEvent = {
    ...baseEvent("blur"),
    nativeEvent: new window.FocusEvent("blur"),
    relatedTarget: null,
  };
  table.events.publish("cellBlur", { params, event }, event);
}

const draft = (api: DataTableApi, field: string) =>
  api.getState().editRows[1]?.[field];

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const NAME = { id: 1, field: "name" };

async function editName(api: DataTableApi, value: unknown) {
  api.startCellEditMode(NAME);
  await api.setEditCellValue({ ...NAME, value });
}

describe("starting a cell edit", () => {
  it.each([
    ["column that is editable", "name", true, true],
    ["column that is not editable", "city", true, false],
    ["cell that isCellEditable rejects", "name", false, false],
  ])("handles a %s", (_name, field, allows, expected) => {
    const controller = setup({ isCellEditable: () => allows });
    expect(controller.api.isCellEditable(1, field)).toBe(expected);
    doubleClick(controller, 1, field);
    expect(controller.api.getCellMode(1, field)).toBe(
      expected ? "edit" : "view",
    );
  });

  it("starts from the api and reports it", () => {
    const onStart = vi.fn();
    const onModes = vi.fn();
    const onEvent = vi.fn();
    const { api, table } = setup({
      onCellEditStart: onStart,
      onCellModesModelChange: onModes,
    });
    table.events.subscribe("cellEditStart", onEvent);
    api.startCellEditMode(NAME);
    expect(api.getCellMode(1, "name")).toBe("edit");
    expect(draft(api, "name")?.value).toBe("Ana");
    expect(onStart.mock.lastCall?.[0]).toMatchObject({
      ...NAME,
      reason: "api",
    });
    expect(onEvent.mock.lastCall?.[0]).toMatchObject({ reason: "api" });
    expect(onModes.mock.lastCall?.[0]).toMatchObject({
      1: { name: { mode: "edit" } },
    });
  });

  it("takes the initial value as the draft", () => {
    const { api } = setup();
    api.startCellEditMode({ ...NAME, initialValue: "Q" });
    expect(draft(api, "name")?.value).toBe("Q");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });

  it.each([
    ["Enter", "enterKeyDown", ["Ana"]],
    ["x", "printableKeyDown", ["x"]],
    ["7", "printableKeyDown", ["7"]],
    ["Backspace", "deleteKeyDown", ["", null]],
    ["Delete", "deleteKeyDown", ["", null]],
  ])("starts on the %s key", (key, reason, drafts) => {
    const onStart = vi.fn();
    const controller = setup({ onCellEditStart: onStart });
    press(controller, 1, "name", key);
    expect(controller.api.getCellMode(1, "name")).toBe("edit");
    expect(onStart.mock.lastCall?.[0]).toMatchObject({ reason });
    expect(drafts).toContain(draft(controller.api, "name")?.value);
  });

  it.each<[string, Mods]>([
    ["Shift", { shiftKey: true }],
    ["ArrowDown", {}],
    ["Tab", {}],
    ["Escape", {}],
    ["b", { ctrlKey: true }],
    ["b", { metaKey: true }],
    [" ", { shiftKey: true }],
  ])("does not start on the key %j %j", (key, mods) => {
    const controller = setup();
    press(controller, 1, "name", key, mods);
    expect(controller.api.getCellMode(1, "name")).toBe("view");
  });

  it("stays in view mode if onCellEditStart prevents it", () => {
    const controller = setup({
      onCellEditStart: (_params, event) => {
        if (event != null) event.defaultTablePrevented = true;
      },
    });
    doubleClick(controller, 1, "name");
    expect(controller.api.getCellMode(1, "name")).toBe("view");
  });
});

describe("stopping a cell edit", () => {
  it("saves the draft and reports it", async () => {
    const onStop = vi.fn();
    const onSaved = vi.fn();
    const { api, table } = setup({ onCellEditStop: onStop });
    table.events.subscribe("rowUpdateSaved", onSaved);
    await editName(api, "Zed");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
    api.stopCellEditMode(NAME);
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(api.getCellMode(1, "name")).toBe("view");
    expect(api.getRow(1)).toMatchObject({ name: "Zed", age: 30 });
    expect(onStop.mock.lastCall?.[0]).toMatchObject({ reason: "api" });
    expect(onSaved.mock.lastCall?.[0]).toMatchObject({
      id: 1,
      oldRow: { name: "Ana" },
      newRow: { name: "Zed" },
    });
  });

  it("throws the draft away with ignoreModifications", async () => {
    const processRowUpdate = vi.fn((row: object) => row);
    const { api } = setup({ processRowUpdate });
    await editName(api, "Zed");
    api.stopCellEditMode({ ...NAME, ignoreModifications: true });
    await flush();
    expect(api.getCellMode(1, "name")).toBe("view");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it.each([
    ["Escape", {}, "escapeKeyDown", "Ana"],
    ["Enter", {}, "enterKeyDown", "Zed"],
    ["Tab", {}, "tabKeyDown", "Zed"],
    ["Tab", { shiftKey: true }, "shiftTabKeyDown", "Zed"],
  ])("stops on %s %j", async (key, mods, reason, name) => {
    const onStop = vi.fn();
    const controller = setup({ onCellEditStop: onStop });
    const { api } = controller;
    await editName(api, "Zed");
    press(controller, 1, "name", key, mods);
    await vi.waitFor(() => expect(api.getCellMode(1, "name")).toBe("view"));
    expect(api.getRow(1)).toMatchObject({ name });
    expect(onStop.mock.lastCall?.[0]).toMatchObject({ reason });
  });

  it("saves when the focus leaves the cell", async () => {
    const onStop = vi.fn();
    const controller = setup({ onCellEditStop: onStop });
    const { api } = controller;
    await editName(api, "Zed");
    blur(controller, 1, "name");
    await vi.waitFor(() =>
      expect(api.getRow(1)).toMatchObject({ name: "Zed" }),
    );
    expect(api.getCellMode(1, "name")).toBe("view");
    expect(onStop.mock.lastCall?.[0]).toMatchObject({
      reason: "cellFocusOut",
    });
  });

  it("moves the focus to the cell below after Enter", async () => {
    const controller = setup();
    const { api } = controller;
    api.setCellFocus(1, "name");
    await editName(api, "Zed");
    press(controller, 1, "name", "Enter");
    await vi.waitFor(() =>
      expect(api.getState().focused).toEqual({
        kind: "cell",
        id: 2,
        field: "name",
      }),
    );
  });

  it("stays in edit mode if onCellEditStop prevents it", async () => {
    const controller = setup({
      onCellEditStop: (_params, event) => {
        if (event != null) event.defaultTablePrevented = true;
      },
    });
    const { api } = controller;
    await editName(api, "Zed");
    blur(controller, 1, "name");
    await flush();
    expect(api.getCellMode(1, "name")).toBe("edit");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });
});

describe("drafts, parsing and validation", () => {
  it("parses the entered value and builds the row with valueSetter", async () => {
    const { api } = setup({
      columns: [
        {
          field: "name",
          editable: true,
          valueSetter: (value, row) => ({ ...row, label: `${value}!` }),
        },
        { field: "age", editable: true, valueParser: (value) => Number(value) },
      ],
    });
    api.startCellEditMode({ id: 1, field: "age" });
    await api.setEditCellValue({ id: 1, field: "age", value: "41" });
    expect(draft(api, "age")?.value).toBe(41);
    api.stopCellEditMode({ id: 1, field: "age" });
    await editName(api, "Zed");
    api.stopCellEditMode(NAME);
    await vi.waitFor(() =>
      expect(api.getRow(1)).toMatchObject({ age: 41, label: "Zed!" }),
    );
  });

  it("returns the row with its drafts", async () => {
    const { api } = setup();
    await editName(api, "Zed");
    expect(api.getRowWithUpdatedValues(1)).toMatchObject({
      name: "Zed",
      age: 30,
    });
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
    expect(api.getRowWithUpdatedValues(99)).toBeNull();
  });

  it("delays the draft by debounceMs", async () => {
    vi.useFakeTimers();
    try {
      const { api } = setup();
      api.startCellEditMode(NAME);
      const done = api.setEditCellValue({
        ...NAME,
        value: "Zed",
        debounceMs: 200,
      });
      await vi.advanceTimersByTimeAsync(199);
      expect(draft(api, "name")?.value).toBe("Ana");
      await vi.advanceTimersByTimeAsync(1);
      await expect(done).resolves.toBe(true);
      expect(draft(api, "name")?.value).toBe("Zed");
    } finally {
      vi.useRealTimers();
    }
  });

  it("refuses to save a value with an error", async () => {
    const processRowUpdate = vi.fn((row: object) => row);
    const { api } = setup({
      processRowUpdate,
      columns: [
        {
          field: "age",
          editable: true,
          preProcessEditCellProps: ({ props }) => ({
            ...props,
            error: Number(props.value) < 0,
          }),
        },
      ],
    });
    const cell = { id: 1, field: "age" };
    api.startCellEditMode(cell);
    await expect(api.setEditCellValue({ ...cell, value: -1 })).resolves.toBe(
      false,
    );
    api.stopCellEditMode(cell);
    await flush();
    expect(api.getCellMode(1, "age")).toBe("edit");
    expect(api.getRow(1)).toMatchObject({ age: 30 });
    expect(processRowUpdate).not.toHaveBeenCalled();
    await expect(api.setEditCellValue({ ...cell, value: 5 })).resolves.toBe(
      true,
    );
    api.stopCellEditMode(cell);
    await vi.waitFor(() => expect(api.getRow(1)).toMatchObject({ age: 5 }));
  });

  it("marks the draft while an async check runs", async () => {
    let finish = () => {};
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const { api } = setup({
      columns: [
        {
          field: "name",
          editable: true,
          preProcessEditCellProps: async ({ props }) => {
            await gate;
            return { ...props, value: "other", error: "Taken" };
          },
        },
      ],
    });
    api.startCellEditMode(NAME);
    const done = api.setEditCellValue({ ...NAME, value: "Zed" });
    await vi.waitFor(() =>
      expect(draft(api, "name")?.isProcessingProps).toBe(true),
    );
    finish();
    await expect(done).resolves.toBe(false);
    expect(draft(api, "name")).toMatchObject({ value: "Zed", error: "Taken" });
    expect(draft(api, "name")?.isProcessingProps).not.toBe(true);
  });
});

describe("saving a row", () => {
  it("stores what processRowUpdate returns", async () => {
    const processRowUpdate = vi.fn((newRow: object, _oldRow: object) => ({
      ...newRow,
      city: "Bohol",
    }));
    const { api } = setup({ processRowUpdate });
    await editName(api, "Zed");
    api.stopCellEditMode(NAME);
    await vi.waitFor(() =>
      expect(api.getRow(1)).toMatchObject({ name: "Zed", city: "Bohol" }),
    );
    expect(processRowUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Zed" }),
      ROWS[0],
      { rowId: 1 },
    );
  });

  it.each<[string, (error: Error) => Promise<object>]>([
    ["rejects", (error) => Promise.reject(error)],
    [
      "throws",
      (error) => {
        throw error;
      },
    ],
  ])("stays in edit mode if processRowUpdate %s", async (_name, fail) => {
    const error = new Error("offline");
    const onError = vi.fn();
    const { api } = setup({
      processRowUpdate: () => fail(error),
      onProcessRowUpdateError: onError,
    });
    await editName(api, "Zed");
    api.stopCellEditMode(NAME);
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(error));
    expect(api.getCellMode(1, "name")).toBe("edit");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });

  it("ends the edit without a change if the old row comes back", async () => {
    const { api } = setup({ processRowUpdate: (_newRow, oldRow) => oldRow });
    await editName(api, "Zed");
    api.stopCellEditMode(NAME);
    await vi.waitFor(() => expect(api.getCellMode(1, "name")).toBe("view"));
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });

  it("stores the object itself for a replace result", async () => {
    const replacement = { id: 1, name: "Yva" };
    const { api } = setup({
      processRowUpdate: () => ({ _action: "replace", row: replacement }),
    });
    await editName(api, "Zed");
    api.stopCellEditMode(NAME);
    await vi.waitFor(() => expect(api.getRow(1)).toBe(replacement));
  });

  it("saves values directly with saveCellValues", async () => {
    const processRowUpdate = vi.fn((row: object) => row);
    const { api } = setup({ processRowUpdate });
    const result = await api.saveCellValues(1, { name: "Zed", age: 44 });
    expect(result.oldRow).toMatchObject({ name: "Ana", age: 30 });
    expect(result.newRow).toMatchObject({ name: "Zed", age: 44 });
    expect(api.getRow(1)).toMatchObject({ name: "Zed", age: 44 });
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
  });

  it("rejects saveCellValues if the save fails", async () => {
    const { api } = setup({
      processRowUpdate: () => Promise.reject(new Error("offline")),
    });
    await expect(api.saveCellValues(1, { name: "Zed" })).rejects.toThrow(
      "offline",
    );
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });
});

describe("controlled edit models", () => {
  it.each([
    [false, "Zed"],
    [true, "Ana"],
  ])(
    "follows cellModesModel, with ignoreModifications %s",
    async (ignoreModifications, name) => {
      const { api, update } = setup({ cellModesModel: {} });
      api.startCellEditMode(NAME);
      expect(api.getCellMode(1, "name")).toBe("view");
      update({ cellModesModel: { 1: { name: { mode: "edit" } } } });
      expect(api.getCellMode(1, "name")).toBe("edit");
      await api.setEditCellValue({ ...NAME, value: "Zed" });
      update({
        cellModesModel: {
          1: { name: { mode: "view", ignoreModifications } },
        },
      });
      await vi.waitFor(() => expect(api.getRow(1)).toMatchObject({ name }));
      expect(api.getCellMode(1, "name")).toBe("view");
    },
  );

  it("keeps edit mode if the cell leaves the model", () => {
    const { api, update } = setup({ cellModesModel: {} });
    update({ cellModesModel: { 1: { name: { mode: "edit" } } } });
    update({ cellModesModel: {} });
    expect(api.getCellMode(1, "name")).toBe("edit");
  });

  it("follows rowModesModel", () => {
    const onChange = vi.fn();
    const { api, update } = setup({
      editMode: "row",
      rowModesModel: {},
      onRowModesModelChange: onChange,
    });
    api.startRowEditMode({ id: 1 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ 1: { mode: "edit" } });
    expect(api.getRowMode(1)).toBe("view");
    update({ rowModesModel: { 1: { mode: "edit" } } });
    expect(api.getRowMode(1)).toBe("edit");
  });
});

describe("row editing", () => {
  const rows = (props: Partial<DataTableProps> = {}) =>
    setup({ editMode: "row", ...props });

  it("starts the whole row from a double click", () => {
    const onStart = vi.fn();
    const controller = rows({ onRowEditStart: onStart });
    const { api } = controller;
    doubleClick(controller, 1, "age");
    expect(api.getRowMode(1)).toBe("edit");
    expect(api.getCellMode(1, "name")).toBe("edit");
    expect(api.getCellMode(1, "city")).toBe("view");
    expect(api.getRowMode(2)).toBe("view");
    expect(onStart.mock.lastCall?.[0]).toMatchObject({
      id: 1,
      reason: "cellDoubleClick",
    });
  });

  it("saves all drafts of the row at once", async () => {
    const processRowUpdate = vi.fn((row: object) => row);
    const onStart = vi.fn();
    const onStop = vi.fn();
    const { api, table } = rows({ processRowUpdate });
    table.events.subscribe("rowEditStart", onStart);
    table.events.subscribe("rowEditStop", onStop);
    api.startRowEditMode({ id: 1, fieldToFocus: "age" });
    expect(api.getState().focused).toEqual({
      kind: "cell",
      id: 1,
      field: "age",
    });
    await api.setEditCellValue({ ...NAME, value: "Zed" });
    await api.setEditCellValue({ id: 1, field: "age", value: 44 });
    api.stopRowEditMode({ id: 1 });
    await vi.waitFor(() => expect(api.getRowMode(1)).toBe("view"));
    expect(api.getRow(1)).toMatchObject({ name: "Zed", age: 44 });
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(onStart.mock.lastCall?.[0]).toMatchObject({ reason: "api" });
    expect(onStop.mock.lastCall?.[0]).toMatchObject({ id: 1, reason: "api" });
  });

  it.each([
    ["Escape", "escapeKeyDown", "Ana"],
    ["Enter", "enterKeyDown", "Zed"],
  ])("stops the row on %s", async (key, reason, name) => {
    const onStop = vi.fn();
    const controller = rows({ onRowEditStop: onStop });
    const { api } = controller;
    api.startRowEditMode({ id: 1 });
    await api.setEditCellValue({ ...NAME, value: "Zed" });
    press(controller, 1, "name", key);
    await vi.waitFor(() => expect(api.getRowMode(1)).toBe("view"));
    expect(api.getRow(1)).toMatchObject({ name });
    expect(onStop.mock.lastCall?.[0]).toMatchObject({ reason });
  });

  it("checks every column again and keeps an invalid row open", async () => {
    const checkAge = vi.fn(
      ({
        props,
        otherFieldsProps,
      }: {
        props: { value: unknown };
        hasChanged: boolean;
        otherFieldsProps: Readonly<Record<string, { value: unknown }>>;
      }) => ({
        ...props,
        error: otherFieldsProps.name?.value === "",
      }),
    );
    const { api } = rows({
      columns: [
        { field: "name", editable: true },
        { field: "age", editable: true, preProcessEditCellProps: checkAge },
      ],
    });
    api.startRowEditMode({ id: 1 });
    await api.setEditCellValue({ ...NAME, value: "" });
    expect(checkAge.mock.lastCall?.[0]).toMatchObject({
      hasChanged: false,
      otherFieldsProps: { name: { value: "" } },
    });
    api.stopRowEditMode({ id: 1 });
    await flush();
    expect(api.getRowMode(1)).toBe("edit");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });
});
