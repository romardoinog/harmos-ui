import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type DataSource } from "../../data-source/types";
import { type RowId } from "../../rows/types";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

const ROWS = [
  { id: 1, name: "Ana", city: "Cebu" },
  { id: 2, name: "Ben", city: "Davao" },
];

function setup(props: Partial<DataTableProps> = {}) {
  const base: DataTableProps = {
    label: "People",
    columns: [
      { field: "name", editable: true },
      { field: "city", editable: true },
    ],
    ...(props.dataSource == null ? { rows: ROWS } : null),
    ...props,
  };
  const controller = createTable(base);
  stops.push(controller.start());
  return {
    api: controller.table.api,
    update: (next: Partial<DataTableProps>) =>
      controller.updateProps({ ...base, ...next }),
  };
}

const names = (api: DataTableApi) =>
  api.getAllRowIds().map((id) => api.getCellValue(id, "name"));

const remove = (id: RowId) => ({ id, _action: "delete" as const });

/** A promise that the test ends. */
function createGate() {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open: () => open() };
}

describe("two rows that are saved at the same time", () => {
  it("are both stored if the app accepts both", async () => {
    const { api } = setup({ processRowUpdate: (row) => row });

    await Promise.all([
      api.saveCellValues(1, { name: "Ann" }),
      api.saveCellValues(2, { name: "Bob" }),
    ]);

    expect(names(api)).toEqual(["Ann", "Bob"]);
  });

  it("lose only the row whose answer has no id", async () => {
    const onProcessRowUpdateError = vi.fn();
    const { api } = setup({
      processRowUpdate: (row, _oldRow, { rowId }) =>
        rowId === 1 ? { _action: "replace", row: { name: "Ann" } } : row,
      onProcessRowUpdateError,
    });

    const [first, second] = await Promise.allSettled([
      api.saveCellValues(1, { name: "Ann" }),
      api.saveCellValues(2, { name: "Bob" }),
    ]);

    expect(first.status).toBe("rejected");
    expect(second.status).toBe("fulfilled");
    expect(names(api)).toEqual(["Ana", "Bob"]);
    expect(onProcessRowUpdateError).toHaveBeenCalledOnce();
  });
});

describe("a processRowUpdate that throws at once", () => {
  it("rejects the save, keeps the row and lets the next save run", async () => {
    const cause = new Error("offline");
    let isOffline = true;
    const onProcessRowUpdateError = vi.fn();
    const { api } = setup({
      processRowUpdate(row) {
        if (isOffline) throw cause;
        return row;
      },
      onProcessRowUpdateError,
    });

    await expect(api.saveCellValues(1, { name: "Ann" })).rejects.toBe(cause);
    expect(names(api)).toEqual(["Ana", "Ben"]);
    expect(onProcessRowUpdateError).toHaveBeenCalledExactlyOnceWith(cause);
    expect(api.history.canUndo()).toBe(false);

    isOffline = false;
    await api.saveCellValues(1, { name: "Ann" });
    expect(names(api)).toEqual(["Ann", "Ben"]);
  });
});

describe("an answer that deletes the row", () => {
  it("takes the row away and adds no undo step", async () => {
    const { api } = setup({
      processRowUpdate: () => ({ id: 1, _action: "delete" }),
    });

    await api.saveCellValues(1, { name: "Ann" });

    expect(api.getAllRowIds()).toEqual([2]);
    expect(api.history.canUndo()).toBe(false);
  });
});

describe("a handler of rowUpdateSaved that changes the row itself", () => {
  it("can delete the row, and the save does not bring it back", async () => {
    const { api } = setup();
    api.subscribeEvent("rowUpdateSaved", ({ id }) => {
      api.updateRows([remove(id)]);
    });

    const { oldRow, newRow } = await api.saveCellValues(1, { name: "Ann" });

    expect(newRow).toBe(oldRow);
    expect(api.getAllRowIds()).toEqual([2]);
    expect(api.history.canUndo()).toBe(false);
  });

  it("can change another field, and both values stay", async () => {
    const { api } = setup();
    api.subscribeEvent("rowUpdateSaved", ({ id }) => {
      const update = { id, city: "Manila" };
      api.updateRows([update]);
    });

    await api.saveCellValues(1, { name: "Ann" });

    expect(api.getRow(1)).toEqual({ id: 1, name: "Ann", city: "Manila" });
  });
});

describe("a save through a data source", () => {
  function createSource(rows: ReadonlyArray<object>) {
    const updateRow = vi.fn<NonNullable<DataSource["updateRow"]>>(
      async ({ updatedRow }) => updatedRow,
    );
    const dataSource: DataSource = {
      getRows: async () => ({ rows, rowCount: rows.length }),
      updateRow,
    };
    return { dataSource, updateRow };
  }

  const waitForNames = (api: DataTableApi, expected: ReadonlyArray<string>) =>
    vi.waitFor(() => expect(names(api)).toEqual(expected));

  it("does not add a row again that left the table meanwhile", async () => {
    const { dataSource, updateRow } = createSource(ROWS);
    const gate = createGate();
    updateRow.mockImplementation(async ({ updatedRow }) => {
      await gate.opened;
      return updatedRow;
    });
    const { api } = setup({ dataSource });
    await waitForNames(api, ["Ana", "Ben"]);

    const saving = api.saveCellValues(1, { name: "Ann" });
    await vi.waitFor(() => expect(updateRow).toHaveBeenCalledOnce());
    api.updateRows([remove(1)]);
    gate.open();
    const { oldRow, newRow } = await saving;

    expect(newRow).toBe(oldRow);
    expect(names(api)).toEqual(["Ben"]);
  });

  it("drops an edit that waits while the app sets another data source", async () => {
    const first = createSource(ROWS);
    const second = createSource([{ id: 1, name: "Other", city: "Iloilo" }]);
    const gate = createGate();
    first.updateRow.mockImplementation(async ({ updatedRow }) => {
      await gate.opened;
      return updatedRow;
    });
    const { api, update } = setup({ dataSource: first.dataSource });
    await waitForNames(api, ["Ana", "Ben"]);

    const running = api.saveCellValues(1, { name: "Ann" });
    const waiting = api.saveCellValues(1, { city: "Manila" });
    await vi.waitFor(() => expect(first.updateRow).toHaveBeenCalledOnce());
    update({ dataSource: second.dataSource });
    await waitForNames(api, ["Other"]);
    gate.open();
    await Promise.all([running, waiting]);

    expect(first.updateRow).toHaveBeenCalledOnce();
    expect(second.updateRow).not.toHaveBeenCalled();
    expect(api.getRow(1)).toEqual({ id: 1, name: "Other", city: "Iloilo" });
  });
});
