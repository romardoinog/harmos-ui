import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";

function setup() {
  const controller = createTable({
    label: "People",
    rows: [{ id: 1, name: "Ana" }],
    columns: [{ field: "name", editable: true }],
  });
  controller.start();
  return controller.table.api;
}

describe("history.add before updateRows", () => {
  it("keeps the earlier steps", async () => {
    const api = setup();
    const cell = { id: 1, field: "name" };
    api.startCellEditMode(cell);
    await api.setEditCellValue({ ...cell, value: "Anna" });
    api.stopCellEditMode(cell);
    await vi.waitFor(() => expect(api.history.canUndo()).toBe(true));
    const rename = (name: string) => {
      const update = { id: 1, name };
      api.updateRows([update]);
    };

    api.history.add({
      undo: () => rename("Anna"),
      redo: () => rename("Annie"),
      isValid: () => true,
    });
    rename("Annie");

    await expect(api.history.undo()).resolves.toBe(true);
    expect(api.getRow(1)).toMatchObject({ name: "Anna" });
    await expect(api.history.undo()).resolves.toBe(true);
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });
});
