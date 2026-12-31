import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

const ANA = { id: 1, name: "Ana", age: 30 };
const BEN = { id: 2, name: "Ben", age: 17 };
const ROWS = [ANA, BEN];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name", editable: true },
  { field: "age", type: "number", editable: true },
];

const NAME = { id: 1, field: "name" };

function setup(props: Partial<DataTableProps> = {}) {
  const full: DataTableProps = {
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...props,
  };
  const controller = createTable(full);
  controller.start();
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...full, ...next });
  return { api: controller.table.api, update };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function editName(api: DataTableApi, value: unknown) {
  api.startCellEditMode(NAME);
  await api.setEditCellValue({ ...NAME, value });
}

describe("a check that throws", () => {
  const COLUMNS_THAT_THROW: ReadonlyArray<DataTableColumn> = [
    {
      field: "name",
      editable: true,
      preProcessEditCellProps: ({ props }) => {
        if (props.value === null) throw new TypeError("There is no text.");
        return props;
      },
    },
  ];

  /** Opens the cell, clears it and saves, which makes the check throw. */
  async function saveClearedCell() {
    const { api } = setup({ columns: COLUMNS_THAT_THROW });
    api.startCellEditMode(NAME);
    await api.setEditCellValue({ ...NAME, value: null }).catch(() => false);
    api.stopCellEditMode(NAME);
    await flush();
    expect(api.getCellMode(1, "name")).toBe("edit");
    return api;
  }

  it("saves a valid value that follows", async () => {
    const api = await saveClearedCell();

    await api.setEditCellValue({ ...NAME, value: "Zed" });
    api.stopCellEditMode(NAME);
    await flush();

    expect(api.getCellMode(1, "name")).toBe("view");
    expect(api.getRow(1)).toMatchObject({ name: "Zed" });
  });

  it("closes the editor with ignoreModifications", async () => {
    const api = await saveClearedCell();

    api.stopCellEditMode({ ...NAME, ignoreModifications: true });
    await flush();

    expect(api.getCellMode(1, "name")).toBe("view");
    expect(api.getRow(1)).toMatchObject({ name: "Ana" });
  });
});

describe("a save that ends after its row left the table", () => {
  /** A `processRowUpdate` that answers when the test says so. */
  function createPendingSave() {
    const answer = { resolve: () => {}, reject: () => {} };
    const processRowUpdate = vi.fn(
      (newRow: object) =>
        new Promise<object>((resolve, reject) => {
          answer.resolve = () => resolve(newRow);
          answer.reject = () => reject(new Error("offline"));
        }),
    );
    return { answer, processRowUpdate };
  }

  it.each([
    {
      editMode: "cell" as const,
      start: (api: DataTableApi) => api.startCellEditMode(NAME),
      stop: (api: DataTableApi) => api.stopCellEditMode(NAME),
      mode: (api: DataTableApi) => api.getCellMode(1, "name"),
    },
    {
      editMode: "row" as const,
      start: (api: DataTableApi) => api.startRowEditMode({ id: 1 }),
      stop: (api: DataTableApi) => api.stopRowEditMode({ id: 1 }),
      mode: (api: DataTableApi) => api.getRowMode(1),
    },
  ])(
    "opens the $editMode again after a failed save",
    async ({ editMode, start, stop, mode }) => {
      const { answer, processRowUpdate } = createPendingSave();
      const { api, update } = setup({
        editMode,
        processRowUpdate,
        onProcessRowUpdateError: vi.fn(),
      });
      start(api);
      await api.setEditCellValue({ ...NAME, value: "Zed" });
      stop(api);
      await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalled());
      update({ rows: [BEN] });
      answer.reject();
      await flush();
      update({ rows: [ANA, BEN] });

      start(api);

      expect(mode(api)).toBe("edit");
    },
  );

  it("does not add the row again after a save", async () => {
    const { answer, processRowUpdate } = createPendingSave();
    const { api, update } = setup({ processRowUpdate });
    await editName(api, "Zed");
    api.stopCellEditMode(NAME);
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalled());
    update({ rows: [BEN] });

    answer.resolve();
    await flush();

    expect(api.getAllRowIds()).toEqual([2]);
  });
});

describe("a field or a row id with the name of an object member", () => {
  const CAR = { id: 1, name: "Ana", constructor: "Ferrari" };
  const BY_ID = { id: "constructor", name: "Ana" };

  it("keeps the `constructor` cell in view while another cell is edited", async () => {
    const { api } = setup({
      rows: [CAR],
      columns: [
        { field: "name", editable: true },
        { field: "constructor", editable: true },
      ],
    });

    await editName(api, "Zed");

    expect(api.getCellMode(1, "constructor")).toBe("view");
  });

  it.each([
    {
      editMode: "row" as const,
      mode: (api: DataTableApi) => api.getRowMode("constructor"),
    },
    {
      editMode: "cell" as const,
      mode: (api: DataTableApi) => api.getCellMode("constructor", "name"),
    },
  ])(
    "shows the row with the id `constructor` in view with editMode $editMode",
    ({ editMode, mode }) => {
      const { api } = setup({ editMode, rows: [BY_ID] });

      expect(mode(api)).toBe("view");
    },
  );

  it("exports a grouped table with a `constructor` column", async () => {
    const { api } = setup({
      rows: [{ id: 1, team: "red", total: 2, constructor: "Ferrari" }],
      columns: [
        { field: "team" },
        { field: "total", type: "number" },
        { field: "constructor" },
      ],
      rowGroupingModel: ["team"],
      aggregationModel: { total: "sum" },
    });

    await expect(api.getDataAsCsv()).resolves.toEqual(expect.any(String));
  });
});

describe("a text that is not a number in a number column", () => {
  it.each(["1,234", "1,5", "abc"])(
    "keeps the editor open with an error for %s",
    async (text) => {
      const processRowUpdate = vi.fn((newRow: object) => newRow);
      const { api } = setup({ processRowUpdate });
      const age = { id: 1, field: "age" };
      api.startCellEditMode(age);
      await api.setEditCellValue({ ...age, value: text });

      api.stopCellEditMode(age);
      await flush();

      expect(api.getCellMode(1, "age")).toBe("edit");
      expect(api.getState().editRows[1]?.age?.value).toBe(text);
      expect(api.getState().editRows[1]?.age?.error).toBeTruthy();
      expect(processRowUpdate).not.toHaveBeenCalled();
      expect(api.getRow(1)).toMatchObject({ age: 30 });
    },
  );
});

describe("a pending local edit whose row is removed and replaced with the same id", () => {
  type Item = { id: number; qty: number };

  function createDeferredSave() {
    let resolveSave: (row: object) => void = () => {};
    const processRowUpdate = vi.fn(
      (_newRow: object) =>
        new Promise<object>((resolve) => {
          resolveSave = resolve;
        }),
    );
    return {
      processRowUpdate,
      resolve: (row: object) => resolveSave(row),
    };
  }

  function setupItems(
    processRowUpdate: (newRow: object) => Promise<object>,
    rows: ReadonlyArray<Item> = [{ id: 1, qty: 2 }],
  ) {
    const base: DataTableProps = {
      label: "Items",
      rows,
      columns: [{ field: "qty", type: "number", editable: true }],
      processRowUpdate,
    };
    const controller = createTable(base);
    controller.start();
    const onSaved = vi.fn();
    controller.table.events.subscribe("rowUpdateSaved", onSaved);
    const updateRowsProp = (nextRows: ReadonlyArray<Item>) =>
      controller.updateProps({ ...base, rows: nextRows });
    return { api: controller.table.api, onSaved, updateRowsProp };
  }

  it("keeps the replacement qty and skips rowUpdateSaved after updateRows deletion", async () => {
    const { processRowUpdate, resolve } = createDeferredSave();
    const { api, onSaved } = setupItems(processRowUpdate);

    const savePromise = api.saveCellValues(1, { qty: 0 });
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalledTimes(1));

    const deletion = { id: 1, _action: "delete" as const };
    const replacement = { id: 1, qty: 8 };
    api.updateRows([deletion]);
    api.updateRows([replacement]);

    resolve({ id: 1, qty: 0 });
    await savePromise;
    await flush();

    expect(api.getRow(1)).toMatchObject({ id: 1, qty: 8 });
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("keeps the replacement qty and skips rowUpdateSaved after rows prop removal", async () => {
    const { processRowUpdate, resolve } = createDeferredSave();
    const { api, onSaved, updateRowsProp } = setupItems(processRowUpdate);

    const savePromise = api.saveCellValues(1, { qty: 0 });
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalledTimes(1));

    updateRowsProp([]);
    updateRowsProp([{ id: 1, qty: 8 }]);

    resolve({ id: 1, qty: 0 });
    await savePromise;
    await flush();

    expect(api.getRow(1)).toMatchObject({ id: 1, qty: 8 });
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("still saves a completed local edit when the original row remains present", async () => {
    const { processRowUpdate, resolve } = createDeferredSave();
    const { api, onSaved } = setupItems(processRowUpdate);

    const savePromise = api.saveCellValues(1, { qty: 0 });
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalledTimes(1));

    resolve({ id: 1, qty: 0 });
    await savePromise;
    await flush();

    expect(api.getRow(1)).toMatchObject({ id: 1, qty: 0 });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });
});
