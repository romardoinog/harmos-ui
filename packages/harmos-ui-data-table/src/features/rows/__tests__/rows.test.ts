import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";

const ROWS = [
  { id: 1, name: "Ana", age: 30 },
  { id: 2, name: "Ben", age: 41 },
  { id: 3, name: "Cora", age: 22 },
];

const COLUMNS = [{ field: "name" }, { field: "age" }];

const PROPS: DataTableProps = { label: "People", rows: ROWS, columns: COLUMNS };

function setup(overrides: Partial<DataTableProps> = {}) {
  const props: DataTableProps = { ...PROPS, ...overrides };
  const controller = createTable(props);
  return { ...controller, props, api: controller.table.api };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("row readers", () => {
  it("reads the rows of the app by the id from getRowId", () => {
    const rows = [{ code: "a" }, { code: "b" }];
    const { api } = setup({
      rows,
      getRowId: (row) => String(Reflect.get(row, "code")),
    });

    expect(api.getRow("b")).toBe(rows[1]);
    expect(api.getRow("z")).toBeNull();
    expect(api.getAllRowIds()).toEqual(["a", "b"]);
    expect(api.getRowsCount()).toBe(2);
    expect([...api.getRowModels().keys()]).toEqual(["a", "b"]);
  });

  it("rejects a row without an id", () => {
    expect(() => setup({ rows: [{ name: "no id" }] })).toThrow();
  });
});

describe("new rows", () => {
  it("replaces every row with setRows and reports them with rowsSet", () => {
    const { api, table } = setup();
    const onRowsSet = vi.fn<(ids: ReadonlyArray<string | number>) => void>();
    table.events.subscribe("rowsSet", ({ ids }) => onRowsSet(ids));

    api.setRows([{ id: 7 }, { id: 8 }]);

    expect(api.getAllRowIds()).toEqual([7, 8]);
    expect(api.getRow(1)).toBeNull();
    expect(new Set(onRowsSet.mock.lastCall?.[0])).toEqual(new Set([7, 8]));
  });

  it("keeps the updates while the app passes the same rows array", () => {
    const { api, updateProps, props } = setup();
    const update = { id: 1, name: "Anna" };
    api.updateRows([update]);

    updateProps({ ...props, label: "Staff" });

    expect(api.getRow(1)).toMatchObject({ name: "Anna" });
  });

  it("drops the updates when the app passes a new rows array", () => {
    const { api, updateProps, props } = setup();
    const added = { id: 9, name: "Ivy" };
    api.updateRows([added]);

    updateProps({ ...props, rows: [...ROWS] });

    expect(api.getAllRowIds()).toEqual([1, 2, 3]);
  });
});

describe("updateRows", () => {
  it("merges the given fields into a new object", () => {
    const { api, table } = setup();
    const onRowsSet = vi.fn();
    table.events.subscribe("rowsSet", onRowsSet);
    const update = { id: 2, age: 42 };

    api.updateRows([update]);

    expect(api.getRow(2)).toEqual({ id: 2, name: "Ben", age: 42 });
    expect(api.getRow(2)).not.toBe(ROWS[1]);
    expect(ROWS[1]).toEqual({ id: 2, name: "Ben", age: 41 });
    expect(onRowsSet).toHaveBeenCalledTimes(1);
  });

  it("adds a row with an unknown id as a leaf of the tree", () => {
    const { api } = setup();
    const added = { id: 4, name: "Dan", age: 50 };

    api.updateRows([added]);

    expect(api.getRowsCount()).toBe(4);
    expect(api.getRow(4)).toMatchObject({ name: "Dan" });
    expect(api.getRowNode(4)?.type).toBe("leaf");
  });

  it("removes a row with the delete action and ignores an unknown one", () => {
    const { api } = setup();
    const known: { id: number; _action: "delete" } = {
      id: 2,
      _action: "delete",
    };
    const unknown: { id: number; _action: "delete" } = {
      id: 99,
      _action: "delete",
    };

    api.updateRows([known, unknown]);

    expect(api.getAllRowIds()).toEqual([1, 3]);
    expect(api.getRowNode(2)).toBeNull();
  });

  it("stores the object of a replace action itself", () => {
    class Person {
      readonly id = 1;
      readonly #secret = "kept";
      reveal() {
        return this.#secret;
      }
    }
    const next = new Person();
    const { api } = setup();

    api.updateRows([{ _action: "replace", row: next }]);

    expect(api.getRow(1)).toBe(next);
    expect(next.reveal()).toBe("kept");
    expect(Reflect.get(next, "name")).toBeUndefined();
  });

  it("applies several updates of one row in order", () => {
    const { api } = setup();
    const merge = { id: 1, age: 31 };

    api.updateRows([
      { _action: "replace", row: { id: 1, name: "Zed" } },
      merge,
    ]);

    expect(api.getRow(1)).toEqual({ id: 1, name: "Zed", age: 31 });
  });

  it("finds the row of a partial update with getRowId", () => {
    const { api } = setup({
      rows: [{ code: "a", name: "Ana" }],
      getRowId: (row) => String(Reflect.get(row, "code")),
    });
    const update = { code: "a", name: "Anna" };

    api.updateRows([update]);

    expect(api.getRowsCount()).toBe(1);
    expect(api.getRow("a")).toEqual({ code: "a", name: "Anna" });
  });

  it("sorts the updated rows again", () => {
    const { api } = setup({
      initialState: { sorting: { sortModel: [{ field: "age", sort: "asc" }] } },
    });
    expect(api.getSortedRowIds()).toEqual([3, 1, 2]);
    const update = { id: 3, age: 99 };

    api.updateRows([update]);

    expect(api.getSortedRowIds()).toEqual([1, 2, 3]);
  });
});

describe("throttleRowsMs", () => {
  it("collects fast updates and applies all of them after the interval", () => {
    vi.useFakeTimers();
    const { api, table, start } = setup({ throttleRowsMs: 1000 });
    const stop = start();
    const onRowsSet = vi.fn();
    table.events.subscribe("rowsSet", onRowsSet);
    const first = { id: 1, name: "one" };
    const second = { id: 1, age: 1 };
    const third = { id: 1, name: "three" };

    api.updateRows([first]);
    api.updateRows([second]);
    api.updateRows([third]);
    expect(api.getRow(1)).not.toMatchObject({ name: "three" });

    vi.advanceTimersByTime(1000);

    expect(api.getRow(1)).toEqual({ id: 1, name: "three", age: 1 });
    expect(onRowsSet.mock.calls.length).toBeLessThanOrEqual(2);
    stop();
  });
});

describe("setLoading", () => {
  it.each([true, false])("stores %s over the loading prop", (loading) => {
    const { api } = setup({ loading: !loading });
    expect(api.getState().loadingOverride).toBeNull();

    api.setLoading(loading);

    expect(api.getState().loadingOverride).toBe(loading);
  });
});
