import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const ROWS = [
  { id: 1, name: "Ana", city: "Cebu" },
  { id: 2, name: "Ben", city: "Davao" },
  { id: 3, name: "Cai", city: "Iloilo" },
];

function setup(props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "People",
    rows: ROWS,
    columns: [
      { field: "name", editable: true },
      { field: "city", editable: true },
    ],
    ...props,
  });
  stops.push(controller.start());
  return controller.table.api;
}

const names = (api: DataTableApi) =>
  ROWS.map(({ id }) => api.getCellValue(id, "name"));

/** A `processRowUpdate` that answers at once, except for the save after `holdNext`. */
function createServer() {
  let gate: Promise<void> | null = null;
  const processRowUpdate = vi.fn(async (row: object) => {
    const held = gate;
    gate = null;
    if (held != null) await held;
    return { ...row };
  });
  function holdNext() {
    let release: () => void = () => {};
    gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    return () => release();
  }
  return { processRowUpdate, holdNext };
}

describe("an undo during a save", () => {
  it.each([
    { place: "the same cell", second: { name: "Yan" } },
    { place: "another cell of the row", second: { city: "Vigan" } },
  ])(
    "takes back only the edit that is still saving in $place",
    async ({ second }) => {
      const { processRowUpdate, holdNext } = createServer();
      const api = setup({ processRowUpdate });
      await api.saveCellValues(1, { name: "Zed" });
      const release = holdNext();
      const saving = api.saveCellValues(1, second);
      await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalledTimes(2));

      const undoing = api.history.undo();
      release();
      await saving;

      await expect(undoing).resolves.toBe(true);
      expect(api.getRow(1)).toEqual({ id: 1, name: "Zed", city: "Cebu" });
      await expect(api.history.undo()).resolves.toBe(true);
      expect(api.getRow(1)).toEqual(ROWS[0]);
    },
  );
});

describe("an undo of an edit that hides its row", () => {
  it("gives the old value back", async () => {
    const api = setup({
      filterModel: {
        items: [{ field: "city", operator: "contains", value: "Cebu" }],
      },
    });
    await api.saveCellValues(1, { city: "Vigan" });
    // The row does not match the filter any more.
    expect(api.getFilterState(api.getFilterModel())?.has(1)).toBe(false);

    expect(api.history.canUndo()).toBe(true);
    await expect(api.history.undo()).resolves.toBe(true);

    expect(api.getCellValue(1, "city")).toBe("Cebu");
  });
});

describe("an undo of a paste that the app refuses for one row", () => {
  it("gives every old value back at the second try", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let refusedId: RowId | null = null;
    const api = setup({
      cellSelection: true,
      async processRowUpdate(row, _oldRow, { rowId }) {
        if (rowId === refusedId) throw new Error("offline");
        return row;
      },
      onProcessRowUpdateError: vi.fn(),
    });
    api.selectCellRange({ id: 1, field: "name" }, { id: 3, field: "name" });
    await api.pasteText("P");
    expect(names(api)).toEqual(["P", "P", "P"]);

    refusedId = 2;
    await expect(api.history.undo()).resolves.toBe(false);
    refusedId = null;
    await expect(api.history.undo()).resolves.toBe(true);

    expect(names(api)).toEqual(["Ana", "Ben", "Cai"]);
  });
});

describe("an undo with `throttleRowsMs`", () => {
  it.each([
    { state: "shows already", hasEarlierUpdate: false },
    { state: "still waits", hasEarlierUpdate: true },
  ])(
    "takes an edit that $state back within the interval",
    async ({ hasEarlierUpdate }) => {
      vi.useFakeTimers();
      const api = setup({ throttleRowsMs: 60 });
      // The first update shows at once and starts the interval, so the edit after it waits.
      const earlier = { id: 2, name: "Bo" };
      if (hasEarlierUpdate) api.updateRows([earlier]);
      await api.saveCellValues(1, { name: "Zed" });
      expect(api.getCellValue(1, "name")).toBe(
        hasEarlierUpdate ? "Ana" : "Zed",
      );

      await expect(api.history.undo()).resolves.toBe(true);
      await vi.advanceTimersByTimeAsync(60);

      expect(api.getCellValue(1, "name")).toBe("Ana");
    },
  );
});
