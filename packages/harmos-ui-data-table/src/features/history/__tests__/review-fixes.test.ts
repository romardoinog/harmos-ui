import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

function setup(props: Partial<DataTableProps>) {
  const full: DataTableProps = {
    label: "People",
    rows: [
      { id: 1, name: "Ana" },
      { id: 2, name: "Ben" },
      { id: 3, name: "Cai" },
    ],
    columns: [{ field: "name", editable: true }],
    ...props,
  };
  const controller = createTable(full);
  controller.start();
  const { api } = controller.table;
  const update = (rows: ReadonlyArray<object>) =>
    controller.updateProps({ ...full, rows });
  return { api, update };
}

type Api = ReturnType<typeof setup>["api"];

const name = (api: Api, id: RowId) => api.getCellValue(id, "name");
const extra = (api: Api) => api.getCellValue(1, "extra");

function rowOf(api: Api, id: RowId): object {
  const row = api.getRow(id);
  if (row == null) throw new Error(`There is no row ${id}.`);
  return row;
}

/** A table with one row that holds `value` in the column `extra`. */
function setupExtra(
  value: unknown,
  column: Partial<DataTableColumn> = {},
  props: Partial<DataTableProps> = {},
) {
  return setup({
    rows: [{ id: 1, name: "Ana", extra: value }],
    columns: [
      { field: "name", editable: true },
      { ...column, field: "extra", editable: true },
    ],
    ...props,
  });
}

const LIST: Partial<DataTableColumn> = {
  type: "multiSelect",
  valueOptions: ["a", "b", "c"],
};

const VALUES: ReadonlyArray<
  [string, Partial<DataTableColumn>, unknown, unknown]
> = [
  ["a list", LIST, ["a"], ["b", "c"]],
  [
    "a plain object",
    {},
    { city: "Cebu", codes: ["a"], geo: { lat: 1 } },
    { city: "Cebu", codes: ["a"], geo: { lat: 2 } },
  ],
];

class Money {
  readonly #amount: number;

  constructor(amount: number) {
    this.#amount = amount;
  }

  get amount() {
    return this.#amount;
  }
}

describe("a cell value that is a new but equal copy", () => {
  it.each(VALUES)(
    "keeps every undo and redo step if processRowUpdate clones %s",
    async (_name, column, value) => {
      const { api } = setupExtra(value, column, {
        processRowUpdate: (row) => structuredClone(row),
      });
      await api.saveCellValues(1, { name: "b" });
      await api.saveCellValues(1, { name: "c" });

      await expect(api.history.undo()).resolves.toBe(true);
      expect(name(api, 1)).toBe("b");
      await expect(api.history.redo()).resolves.toBe(true);
      expect(name(api, 1)).toBe("c");
      await expect(api.history.undo()).resolves.toBe(true);
      await expect(api.history.undo()).resolves.toBe(true);
      expect(name(api, 1)).toBe("Ana");
      expect(extra(api)).toEqual(value);
    },
  );

  it.each(VALUES)(
    "keeps the step of an edit of %s after new equal rows",
    async (_name, column, value, next) => {
      const { api, update } = setupExtra(value, column);
      await api.saveCellValues(1, { extra: next });

      update([structuredClone(rowOf(api, 1))]);

      expect(api.history.canUndo()).toBe(true);
      await expect(api.history.undo()).resolves.toBe(true);
      expect(extra(api)).toEqual(value);
    },
  );

  it.each(VALUES)(
    "drops the step of an edit of %s after rows with another content",
    async (_name, column, value, next) => {
      const { api, update } = setupExtra(value, column);
      await api.saveCellValues(1, { extra: next });
      expect(api.history.canUndo()).toBe(true);

      update([{ ...rowOf(api, 1), extra: structuredClone(value) }]);

      expect(api.history.canUndo()).toBe(false);
      await expect(api.history.undo()).resolves.toBe(false);
      expect(extra(api)).toEqual(value);
    },
  );

  it("does not treat two instances of a class with private state as equal", async () => {
    const { api, update } = setupExtra(new Money(1));
    await api.saveCellValues(1, { extra: new Money(2) });
    expect(api.history.canUndo()).toBe(true);

    update([{ id: 1, name: "Ana", extra: new Money(3) }]);

    expect(api.history.canUndo()).toBe(false);
  });

  it("saves an edit of a row with a cell value that holds itself", async () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    const { api } = setupExtra(
      loop,
      {},
      { processRowUpdate: (row) => structuredClone(row) },
    );

    await api.saveCellValues(1, { name: "b" });

    expect(name(api, 1)).toBe("b");
  });
});

/**
 * A `processRowUpdate` that returns a new object. After `hold`, the save of one row waits until
 * the release, like a slow server.
 */
function createServer() {
  let held: { id: RowId; opened: Promise<void> } | null = null;
  const processRowUpdate = vi.fn(
    async (row: object, _oldRow: object, { rowId }: { rowId: RowId }) => {
      if (held?.id === rowId) await held.opened;
      return { ...row };
    },
  );
  function hold(id: RowId) {
    let release: () => void = () => {};
    const opened = new Promise<void>((resolve) => {
      release = resolve;
    });
    held = { id, opened };
    return () => {
      held = null;
      release();
    };
  }
  return { processRowUpdate, hold };
}

const names = (api: Api) => [1, 2, 3].map((id) => name(api, id));

async function undoAll(api: Api, steps: number) {
  for (let step = 0; step < steps; step++) {
    await expect(api.history.undo()).resolves.toBe(true);
  }
  expect(api.history.canUndo()).toBe(false);
}

describe("an edit that is saved while another change waits for the server", () => {
  it("gets its own undo step during a paste", async () => {
    const { processRowUpdate, hold } = createServer();
    const { api } = setup({ processRowUpdate });
    const release = hold(1);
    api.setCellFocus(1, "name");
    const paste = api.pasteText("P");
    await vi.waitFor(() => expect(processRowUpdate).toHaveBeenCalled());

    await api.saveCellValues(2, { name: "Bo" });
    release();
    await paste;

    expect(names(api)).toEqual(["P", "Bo", "Cai"]);
    await undoAll(api, 2);
    expect(names(api)).toEqual(["Ana", "Ben", "Cai"]);
  });

  it("gets a step above the paste if it saves a pasted row again", async () => {
    const { processRowUpdate, hold } = createServer();
    const { api } = setup({ processRowUpdate, cellSelection: true });
    const release = hold(3);
    api.setCellSelectionModel(
      new Map([
        [1, new Set(["name"])],
        [3, new Set(["name"])],
      ]),
    );
    const paste = api.pasteText("P");
    await vi.waitFor(() => expect(name(api, 1)).toBe("P"));

    await api.saveCellValues(1, { name: "Q" });
    release();
    await paste;

    expect(names(api)).toEqual(["Q", "Ben", "P"]);
    await expect(api.history.undo()).resolves.toBe(true);
    expect(name(api, 1)).toBe("P");
    await undoAll(api, 1);
    expect(names(api)).toEqual(["Ana", "Ben", "Cai"]);
  });

  it.each(["undo", "redo"] as const)(
    "gets its own undo step during an %s",
    async (direction) => {
      const { processRowUpdate, hold } = createServer();
      const { api } = setup({ processRowUpdate });
      api.setCellFocus(1, "name");
      await api.pasteText("P");
      if (direction === "redo") await api.history.undo();
      const calls = processRowUpdate.mock.calls.length;
      const release = hold(1);
      const running = api.history[direction]();
      await vi.waitFor(() =>
        expect(processRowUpdate).toHaveBeenCalledTimes(calls + 1),
      );

      await api.saveCellValues(2, { name: "Bo" });
      release();
      await expect(running).resolves.toBe(true);

      const pasted = direction === "undo" ? "Ana" : "P";
      expect(names(api)).toEqual([pasted, "Bo", "Cai"]);
      await undoAll(api, direction === "undo" ? 1 : 2);
      expect(names(api)).toEqual(["Ana", "Ben", "Cai"]);
    },
  );

  it("records a paste and its undo as one step each", async () => {
    const { processRowUpdate } = createServer();
    const { api } = setup({ processRowUpdate, cellSelection: true });
    api.selectCellRange({ id: 1, field: "name" }, { id: 3, field: "name" });

    await api.pasteText("P");

    await undoAll(api, 1);
    expect(names(api)).toEqual(["Ana", "Ben", "Cai"]);
    await expect(api.history.redo()).resolves.toBe(true);
    expect(api.history.canRedo()).toBe(false);
    expect(names(api)).toEqual(["P", "P", "P"]);
    await undoAll(api, 1);
  });
});
