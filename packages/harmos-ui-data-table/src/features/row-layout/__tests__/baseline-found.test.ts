import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type RowOrderChange } from "../types";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function readPath(row: object): Array<string> {
  const path: unknown = Reflect.get(row, "path");
  return Array.isArray(path) ? path.map(String) : [];
}

/** Moves the row `P,C` into the row `T`. Returns each change that the table reports. */
async function moveChild(
  props: Pick<DataTableProps, "rows"> & Partial<DataTableProps>,
  { source, target }: Record<"source" | "target", RowId>,
) {
  const onRowOrderChange = vi.fn<(change: RowOrderChange) => void>();
  const { table, start } = createTable({
    label: "Tree",
    columns: [{ field: "name" }],
    treeData: true,
    getTreeDataPath: readPath,
    setTreeDataPath: (path, row) => ({ ...row, path: [...path] }),
    onRowOrderChange,
    ...props,
  });
  stops.push(start());
  await table.api.setRowPosition(source, target, "inside");
  return onRowOrderChange.mock.calls.map(([change]) => change);
}

describe("onRowOrderChange after a move to another parent of a tree", () => {
  it("runs once if the id of the row comes from its path", async () => {
    const changes = await moveChild(
      {
        rows: [
          { path: ["P"], name: "parent" },
          { path: ["P", "C"], name: "child" },
          { path: ["T"], name: "target" },
        ],
        getRowId: (row) => String(readPath(row)),
      },
      { source: "P,C", target: "T" },
    );

    expect(changes).toEqual([
      {
        row: { path: ["T", "C"], name: "child" },
        oldIndex: 0,
        targetIndex: 0,
        oldParent: "P",
        newParent: "T",
      },
    ]);
  });

  it("runs once if the row keeps its id", async () => {
    const changes = await moveChild(
      {
        rows: [
          { id: 1, path: ["P"], name: "parent" },
          { id: 2, path: ["P", "C"], name: "child" },
          { id: 3, path: ["T"], name: "target" },
        ],
      },
      { source: 2, target: 3 },
    );

    expect(changes).toEqual([
      {
        row: { id: 2, path: ["T", "C"], name: "child" },
        oldIndex: 0,
        targetIndex: 0,
        oldParent: 1,
        newParent: 3,
      },
    ]);
  });
});
