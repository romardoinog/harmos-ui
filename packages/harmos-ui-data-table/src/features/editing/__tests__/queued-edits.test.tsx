import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { DataTable } from "../../../index";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface DeferredSave {
  newRow: object;
  oldRow: object;
  resolve: (result?: object) => void;
  reject: (error: Error) => void;
}

/** Creates a `processRowUpdate` whose calls settle one by one on demand. */
function createPendingUpdates() {
  const calls: Array<DeferredSave> = [];
  const processRowUpdate = vi.fn(
    (newRow: object, oldRow: object) =>
      new Promise<object>((resolve, reject) => {
        calls.push({
          newRow,
          oldRow,
          resolve: (result = newRow) => resolve(result),
          reject,
        });
      }),
  );
  const call = (index: number) => {
    const found = calls[index];
    if (found === undefined) throw new Error(`no save call ${index}`);
    return found;
  };
  return { processRowUpdate, calls, call };
}

function setupValueTable(props: Partial<DataTableProps> = {}) {
  const full: DataTableProps = {
    label: "Values",
    rows: [{ id: 1, value: 1 }],
    columns: [{ field: "value", type: "number", editable: true }],
    ...props,
  };
  const controller = createTable(full);
  controller.start();
  const update = (next: Partial<DataTableProps>) =>
    controller.updateProps({ ...full, ...next });
  return { api: controller.table.api, update };
}

type ValueTableFixture = ReturnType<typeof setupValueTable>;

const ROW_REMOVALS: ReadonlyArray<
  readonly [string, (fixture: ValueTableFixture) => void]
> = [
  ["rows prop", ({ update }) => update({ rows: [] })],
  [
    "updateRows delete",
    ({ api }) => {
      const removal = { id: 1, _action: "delete" as const };
      api.updateRows([removal]);
    },
  ],
];

afterEach(cleanup);

describe("queued edits on a replaced or deleted row", () => {
  it("drops queued edits when the row is replaced with a different value", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const { api, update } = setupValueTable({ processRowUpdate });

    const first = api.saveCellValues(1, { value: 3 });
    const second = api.saveCellValues(1, { value: 4 });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    const replacement = { id: 1, value: 8 };
    update({ rows: [replacement] });
    call(0).resolve();

    const [firstSaved, secondSaved] = await Promise.all([first, second]);

    expect(api.getRow(1)).toEqual(replacement);
    expect(firstSaved.oldRow).toEqual(replacement);
    expect(firstSaved.newRow).toBe(firstSaved.oldRow);
    expect(secondSaved.oldRow).toEqual(replacement);
    expect(secondSaved.newRow).toBe(secondSaved.oldRow);
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
  });

  it("applies queued edits when the row is replaced with a new object holding the same value", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const { api, update } = setupValueTable({ processRowUpdate });

    const first = api.saveCellValues(1, { value: 3 });
    const second = api.saveCellValues(1, { value: 4 });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    update({ rows: [{ id: 1, value: 1 }] });
    call(0).resolve();
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    call(1).resolve();

    await Promise.all([first, second]);

    expect(api.getRow(1)).toEqual({ id: 1, value: 4 });
  });

  it("still applies the second edit when the first save rejects", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const onProcessRowUpdateError = vi.fn();
    const { api } = setupValueTable({
      processRowUpdate,
      onProcessRowUpdateError,
    });

    const first = api.saveCellValues(1, { value: 3 });
    const second = api.saveCellValues(1, { value: 4 });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    call(0).reject(new Error("rejected"));
    await expect(first).rejects.toThrow("rejected");
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    call(1).resolve();

    await second;

    expect(api.getRow(1)).toEqual({ id: 1, value: 4 });
    expect(onProcessRowUpdateError).toHaveBeenCalledTimes(1);
  });

  it("drops the stale save but keeps an edit made after the replacement", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const { api, update } = setupValueTable({ processRowUpdate });

    const first = api.saveCellValues(1, { value: 3 });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    const replacement = { id: 1, value: 8 };
    update({ rows: [replacement] });
    const second = api.saveCellValues(1, { value: 9 });

    call(0).resolve();
    const firstSaved = await first;
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    call(1).resolve();
    await second;

    expect(firstSaved.oldRow).toEqual(replacement);
    expect(firstSaved.newRow).toBe(firstSaved.oldRow);
    expect(api.getRow(1)).toEqual({ id: 1, value: 9 });
  });

  it("drops a multi-field save when the replacement mixes old and new field values", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const props: DataTableProps = {
      label: "Pairs",
      rows: [{ id: 1, a: 1, b: 1 }],
      columns: [
        { field: "a", type: "number", editable: true },
        { field: "b", type: "number", editable: true },
      ],
      processRowUpdate,
    };
    const controller = createTable(props);
    controller.start();
    const { api } = controller.table;

    const save = api.saveCellValues(1, { a: 2, b: 2 });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    const replacement = { id: 1, a: 1, b: 2 };
    controller.updateProps({ ...props, rows: [replacement] });
    call(0).resolve();

    const saved = await save;

    expect(saved.oldRow).toEqual(replacement);
    expect(saved.newRow).toBe(saved.oldRow);
    expect(api.getRow(1)).toEqual(replacement);
  });

  it("saves a queued edit when the replacement holds a new instance of the same class", async () => {
    class Token {
      constructor(readonly code: string) {}
    }
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const props: DataTableProps = {
      label: "Tokens",
      rows: [{ id: 1, token: new Token("a") }],
      columns: [{ field: "token", editable: true }],
      processRowUpdate,
    };
    const controller = createTable(props);
    controller.start();
    const { api } = controller.table;

    const edited = new Token("b");
    const save = api.saveCellValues(1, { token: edited });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    controller.updateProps({
      ...props,
      rows: [{ id: 1, token: new Token("a") }],
    });
    call(0).resolve();

    await save;

    expect(api.getCellValue(1, "token")).toBe(edited);
  });

  it("drops a valueSetter edit when the replacement changes a field the setter wrote", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const columns: ReadonlyArray<DataTableColumn> = [
      {
        field: "display",
        editable: true,
        valueGetter: (_value, row) => Reflect.get(row, "first"),
        valueSetter: (value, row) => ({ ...row, first: String(value) }),
      },
    ];
    const props: DataTableProps = {
      label: "Names",
      rows: [{ id: 1, first: "Ana" }],
      columns,
      processRowUpdate,
    };
    const controller = createTable(props);
    controller.start();
    const { api } = controller.table;

    const save = api.saveCellValues(1, { display: "Ben" });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    const replacement = { id: 1, first: "Cid" };
    controller.updateProps({ ...props, rows: [replacement] });
    call(0).resolve();

    const saved = await save;

    expect(saved.oldRow).toEqual(replacement);
    expect(saved.newRow).toBe(saved.oldRow);
    expect(api.getRow(1)).toEqual(replacement);
  });

  it("drops a queued edit when the row is deleted and re-added with the same id and value", async () => {
    const { processRowUpdate, calls, call } = createPendingUpdates();
    const { api } = setupValueTable({ processRowUpdate });

    const first = api.saveCellValues(1, { value: 3 });
    const second = api.saveCellValues(1, { value: 4 });
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    const removal = { id: 1, _action: "delete" as const };
    api.updateRows([removal]);
    const readded = { id: 1, value: 1 };
    api.updateRows([readded]);
    call(0).resolve();

    const [firstSaved, secondSaved] = await Promise.all([first, second]);

    expect(api.getRow(1)).toEqual(readded);
    expect(firstSaved.newRow).toBe(firstSaved.oldRow);
    expect(secondSaved.newRow).toBe(secondSaved.oldRow);
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
  });

  it.each(ROW_REMOVALS)(
    "resolves a queued edit as unchanged when the row is deleted via %s while waiting",
    async (_method, deleteRow) => {
      const { processRowUpdate, calls, call } = createPendingUpdates();
      const fixture = setupValueTable({ processRowUpdate });
      const { api } = fixture;

      const first = api.saveCellValues(1, { value: 3 });
      const second = api.saveCellValues(1, { value: 4 });
      await vi.waitFor(() => expect(calls).toHaveLength(1));

      deleteRow(fixture);
      call(0).resolve();

      const [firstSaved, secondSaved] = await Promise.all([first, second]);

      expect(api.getRow(1)).toBeNull();
      expect(firstSaved.oldRow).toEqual({ id: 1, value: 1 });
      expect(firstSaved.newRow).toBe(firstSaved.oldRow);
      expect(secondSaved.oldRow).toEqual({ id: 1, value: 1 });
      expect(secondSaved.newRow).toBe(secondSaved.oldRow);
      expect(processRowUpdate).toHaveBeenCalledTimes(1);
    },
  );

  it.each(ROW_REMOVALS)(
    "does not call onProcessRowUpdateError when a queued edit loses its row via %s while waiting",
    async (_method, deleteRow) => {
      const { processRowUpdate, calls, call } = createPendingUpdates();
      const onProcessRowUpdateError = vi.fn();
      const fixture = setupValueTable({
        processRowUpdate,
        onProcessRowUpdateError,
      });
      const { api } = fixture;

      const first = api.saveCellValues(1, { value: 3 });
      const second = api.saveCellValues(1, { value: 4 });
      await vi.waitFor(() => expect(calls).toHaveLength(1));

      deleteRow(fixture);
      call(0).resolve();

      const [, secondSaved] = await Promise.all([first, second]);

      expect(secondSaved.oldRow).toEqual({ id: 1, value: 1 });
      expect(secondSaved.newRow).toBe(secondSaved.oldRow);
      expect(onProcessRowUpdateError).not.toHaveBeenCalled();
    },
  );

  it("rejects when saving an id that never existed in the table", async () => {
    const { api } = setupValueTable();

    await expect(api.saveCellValues(999, { value: 2 })).rejects.toThrow(
      "There is no row with the id 999.",
    );
  });

  it("keeps the save when processRowUpdate calls updateRows itself", async () => {
    let apiRef: ReturnType<typeof setupValueTable>["api"] | null = null;
    const { api } = setupValueTable({
      processRowUpdate: (newRow) => {
        const value = Number(Reflect.get(newRow, "value"));
        const stored = { ...newRow, value: value + 10 };
        apiRef?.updateRows([stored]);
        return stored;
      },
    });
    apiRef = api;

    const saved = await api.saveCellValues(1, { value: 3 });

    expect(saved.oldRow).toEqual({ id: 1, value: 1 });
    expect(saved.newRow).toEqual({ id: 1, value: 13 });
    expect(api.getRow(1)).toEqual({ id: 1, value: 13 });
  });

  it("mounts a DataTable with editable rows with no error", () => {
    render(
      <DataTable
        label="Editable values"
        rows={[{ id: 1, value: 1 }]}
        columns={[
          {
            field: "value",
            headerName: "Value",
            type: "number",
            editable: true,
          },
        ]}
      />,
    );

    expect(screen.getByRole("grid", { name: "Editable values" })).toBeDefined();
    expect(screen.getByText("1")).toBeDefined();
  });
});
