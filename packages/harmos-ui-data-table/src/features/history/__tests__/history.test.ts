import { type KeyboardEvent } from "react";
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
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
];

function setup(props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "People",
    rows: ROWS,
    columns: [{ field: "name", editable: true }],
    ...props,
  });
  controller.start();
  const { table } = controller;
  return { table, api: table.api };
}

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

function createStep(
  isValid: (direction: "undo" | "redo") => boolean = () => true,
) {
  return { undo: vi.fn(), redo: vi.fn(), isValid };
}

async function editName(api: DataTableApi, value: string) {
  const cell = { id: 1, field: "name" };
  api.startCellEditMode(cell);
  await api.setEditCellValue({ ...cell, value });
  api.stopCellEditMode(cell);
}

describe("undo and redo", () => {
  it("takes the steps back in the reverse order", async () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const undoEvent = vi.fn();
    const redoEvent = vi.fn();
    const { api, table } = setup({ onUndo, onRedo });
    table.events.subscribe("undo", undoEvent);
    table.events.subscribe("redo", redoEvent);
    const first = createStep();
    const second = createStep();
    api.history.add(first);
    api.history.add(second);
    expect(api.history.canUndo()).toBe(true);
    expect(api.history.canRedo()).toBe(false);
    await expect(api.history.undo()).resolves.toBe(true);
    expect(second.undo).toHaveBeenCalledTimes(1);
    expect(first.undo).not.toHaveBeenCalled();
    expect(api.history.canRedo()).toBe(true);
    await expect(api.history.redo()).resolves.toBe(true);
    expect(second.redo).toHaveBeenCalledTimes(1);
    expect(api.history.canRedo()).toBe(false);
    expect(
      [onUndo, undoEvent, onRedo, redoEvent].map((m) => m.mock.calls.length),
    ).toEqual([1, 1, 1, 1]);
  });

  it("does nothing without a step", async () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const { api } = setup({ onUndo, onRedo });
    await expect(api.history.undo()).resolves.toBe(false);
    await expect(api.history.redo()).resolves.toBe(false);
    expect(onUndo).not.toHaveBeenCalled();
    expect(onRedo).not.toHaveBeenCalled();
  });

  it("forgets every step on clear", async () => {
    const { api } = setup();
    api.history.add(createStep());
    api.history.add(createStep());
    await api.history.undo();
    api.history.clear();
    expect(api.history.canUndo()).toBe(false);
    expect(api.history.canRedo()).toBe(false);
  });

  it.each([
    [undefined, 31, 30],
    [2, 3, 2],
    [0, 1, 0],
  ])(
    "keeps the newest steps with historyStackSize %s",
    async (historyStackSize, added, kept) => {
      const { api } = setup({ historyStackSize });
      const steps = Array.from({ length: added }, () => createStep());
      for (const step of steps) api.history.add(step);
      let undone = 0;
      while (api.history.canUndo() && undone <= added) {
        await api.history.undo();
        undone++;
      }
      expect(undone).toBe(kept);
      const called = steps.filter((step) => step.undo.mock.calls.length > 0);
      expect(called).toEqual(steps.slice(added - kept));
    },
  );

  it.each<["rowsSet" | "paginationModelChange"]>([
    ["rowsSet"],
    ["paginationModelChange"],
  ])("drops an invalid step and the older ones after %s", async (eventName) => {
    const { api, table } = setup();
    const older = createStep();
    const stale = createStep((direction) => direction !== "undo");
    api.history.add(older);
    api.history.add(stale);
    if (eventName === "rowsSet") {
      table.events.publish(eventName, { ids: [] });
    } else {
      table.events.publish(eventName, { page: 0, pageSize: 100 });
    }
    expect(api.history.canUndo()).toBe(false);
    await expect(api.history.undo()).resolves.toBe(false);
    expect(stale.undo).not.toHaveBeenCalled();
    expect(older.undo).not.toHaveBeenCalled();
  });

  it("drops an invalid redo step and the newer ones", async () => {
    const { api, table } = setup();
    let isStale = false;
    const older = createStep((direction) => direction !== "redo" || !isStale);
    api.history.add(older);
    api.history.add(createStep());
    await api.history.undo();
    await api.history.undo();
    isStale = true;
    table.events.publish("rowsSet", { ids: [] });
    expect(api.history.canRedo()).toBe(false);
    expect(older.redo).not.toHaveBeenCalled();
  });

  it.each<[string, Mods]>([
    ["z", { ctrlKey: true }],
    ["z", { metaKey: true }],
  ])("undoes on %s %j", async (key, mods) => {
    const { api, table } = setup();
    const step = createStep();
    api.history.add(step);
    const params = cellParams(api, 1, "name");
    const event = keyEvent(key, mods);
    table.events.publish("cellKeyDown", { params, event }, event);
    await vi.waitFor(() => expect(step.undo).toHaveBeenCalledTimes(1));
    expect(step.redo).not.toHaveBeenCalled();
  });

  it.each<[string, Mods]>([
    ["Z", { ctrlKey: true, shiftKey: true }],
    ["y", { ctrlKey: true }],
  ])("redoes on %s %j", async (key, mods) => {
    const { api, table } = setup();
    const step = createStep();
    api.history.add(step);
    await api.history.undo();
    const params = cellParams(api, 1, "name");
    const event = keyEvent(key, mods);
    table.events.publish("cellKeyDown", { params, event }, event);
    await vi.waitFor(() => expect(step.redo).toHaveBeenCalledTimes(1));
    expect(step.undo).toHaveBeenCalledTimes(1);
  });
});

describe("history of edits", () => {
  it("restores the old value and saves it, then redoes the edit", async () => {
    const processRowUpdate = vi.fn((row: object) => row);
    const { api } = setup({ processRowUpdate });
    await editName(api, "Zed");
    await vi.waitFor(() => expect(api.history.canUndo()).toBe(true));
    await expect(api.history.undo()).resolves.toBe(true);
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
    expect(processRowUpdate).toHaveBeenCalledTimes(2);
    await expect(api.history.redo()).resolves.toBe(true);
    expect(api.getRow(1)).toMatchObject({ name: "Zed" });
  });

  it("drops an edit that was changed from outside", async () => {
    const { api } = setup();
    await editName(api, "Zed");
    await vi.waitFor(() => expect(api.history.canUndo()).toBe(true));
    const change: { id: number; name: string } = { id: 1, name: "Out" };
    api.updateRows([change]);
    await expect(api.history.undo()).resolves.toBe(false);
    expect(api.getRow(1)).toMatchObject({ name: "Out" });
  });

  it("adds no step for a cancelled edit", async () => {
    const { api } = setup();
    const cell = { id: 1, field: "name" };
    api.startCellEditMode(cell);
    await api.setEditCellValue({ ...cell, value: "Zed" });
    api.stopCellEditMode({ ...cell, ignoreModifications: true });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(api.history.canUndo()).toBe(false);
  });
});
