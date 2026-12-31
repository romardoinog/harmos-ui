import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

const ROW = { id: 1, name: "a", price: 10 };

function setup(props: Partial<DataTableProps> = {}) {
  const full: DataTableProps = {
    label: "Products",
    rows: [ROW],
    columns: [
      { field: "name", editable: true },
      { field: "price", type: "number", editable: true },
    ],
    ...props,
  };
  const controller = createTable(full);
  stops.push(controller.start());
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...full, ...next });
  return { api: controller.table.api, update };
}

/** Saves a new name. A refused save counts as ended too. */
async function saveName(api: DataTableApi) {
  await api.saveCellValues(1, { name: "b" }).catch(() => null);
}

describe("a row that changes while its edit is saved", () => {
  it("keeps the edit and the newer value of another field", async () => {
    let answer: () => void = () => {};
    const processRowUpdate = vi.fn(
      (newRow: object) =>
        new Promise<object>((resolve) => {
          answer = () => resolve(newRow);
        }),
    );
    const { api } = setup({ processRowUpdate });
    const saving = api.saveCellValues(1, { name: "b" });
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalled());

    const newPrice = { id: 1, price: 12 };
    api.updateRows([newPrice]);
    answer();
    await saving;

    expect(api.getRow(1)).toEqual({ id: 1, name: "b", price: 12 });
  });

  it("shows the old value if the app stored the new one and then answered with the old one", async () => {
    const { api } = setup({
      async processRowUpdate(newRow, oldRow) {
        api.updateRows([newRow]);
        return { ...oldRow };
      },
    });

    await saveName(api);

    expect(api.getRow(1)).toEqual(ROW);
  });

  it("keeps the new value if the app stored it and then answered with only the id", async () => {
    const { api } = setup({
      async processRowUpdate(newRow) {
        api.updateRows([newRow]);
        return { id: 1 };
      },
    });

    await saveName(api);

    expect(api.getRow(1)).toEqual({ ...ROW, name: "b" });
  });
});

describe("an app that stores the new row and then answers with the old row itself", () => {
  /** Saves the score 150. `change` runs after the app stored it and before the app answers. */
  async function saveRefusedScore(change: (api: DataTableApi) => void) {
    let answer: () => void = () => {};
    const processRowUpdate = vi.fn((newRow: object, oldRow: object) => {
      api.updateRows([newRow]);
      return new Promise<object>((resolve) => {
        answer = () => resolve(oldRow);
      });
    });
    const { api }: { api: DataTableApi } = setup({
      rows: [{ id: 1, score: 100 }],
      columns: [
        { field: "score", type: "number", editable: true },
        { field: "price", type: "number", editable: true },
      ],
      processRowUpdate,
    });
    const saving = api.saveCellValues(1, { score: 150 });
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalled());
    expect(api.getCellValue(1, "score")).toBe(150);
    change(api);
    answer();
    await saving;
    return api;
  }

  it("shows the old value again and records no undo step", async () => {
    const api = await saveRefusedScore(() => {});

    expect(api.getRow(1)).toEqual({ id: 1, score: 100 });
    expect(api.history.canUndo()).toBe(false);
  });

  it("shows the old value again and keeps a newer value of another field", async () => {
    const newPrice = { id: 1, price: 12 };

    const api = await saveRefusedScore(({ updateRows }) =>
      updateRows([newPrice]),
    );

    expect(api.getRow(1)).toEqual({ id: 1, score: 100, price: 12 });
  });

  it("keeps a newer value of the same field", async () => {
    const newScore = { id: 1, score: 120 };

    const api = await saveRefusedScore(({ updateRows }) =>
      updateRows([newScore]),
    );

    expect(api.getRow(1)).toEqual({ id: 1, score: 120 });
  });
});

describe("an answer of `processRowUpdate` that is no row", () => {
  it("reports an object without an id once", async () => {
    const onProcessRowUpdateError = vi.fn();
    const { api } = setup({
      processRowUpdate: async () => ({ ok: true }),
      onProcessRowUpdateError,
    });

    await saveName(api);

    expect(onProcessRowUpdateError).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, null])(
    "reports %s once and keeps the value of the row",
    async (answer) => {
      const onProcessRowUpdateError = vi.fn();
      const { api } = setup({
        processRowUpdate: vi.fn().mockResolvedValue(answer),
        onProcessRowUpdateError,
      });

      await saveName(api);

      expect(onProcessRowUpdateError).toHaveBeenCalledTimes(1);
      expect(api.getRow(1)).toEqual(ROW);
    },
  );
});

describe("a mode model that names a row before the row is there", () => {
  const LATE_ROW = { id: 5, name: "e", price: 50 };

  it("opens the cell after the rows arrive", () => {
    const { api, update } = setup({
      rows: [],
      cellModesModel: { 5: { name: { mode: "edit" } } },
    });

    update({ rows: [LATE_ROW] });

    expect(api.getCellMode(5, "name")).toBe("edit");
    expect(api.getCellMode(5, "price")).toBe("view");
  });

  it("opens the row after the rows arrive", () => {
    const { api, update } = setup({
      rows: [],
      editMode: "row",
      rowModesModel: { 5: { mode: "edit" } },
    });

    update({ rows: [LATE_ROW] });

    expect(api.getRowMode(5)).toBe("edit");
    expect(api.getCellMode(5, "name")).toBe("edit");
  });
});
