import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type SortModel } from "../../sorting/types";

// The other props stay the same objects, as in an app that keeps them outside of the render.
const BASE: DataTableProps = {
  label: "Sales",
  rows: [
    { id: 1, country: "PH", amount: 10 },
    { id: 2, country: "JP", amount: 5 },
    { id: 3, country: "PH", amount: 20 },
  ],
  columns: [{ field: "country" }, { field: "amount", type: "number" }],
  rowGroupingModel: ["country"],
  aggregationModel: { amount: "sum" },
  defaultGroupingExpansionDepth: -1,
};

type GetPosition = NonNullable<DataTableProps["getAggregationPosition"]>;

/** Creates a new function on each call, as an app does that writes the prop inline. */
const createPosition = (): GetPosition => (node) =>
  node == null ? "footer" : "inline";

/** Returns the parents of the shown rows with totals. */
function footerParents(table: Table): Array<RowId | null> {
  const parents: Array<RowId | null> = [];
  for (const id of table.selectors.visibleRowIds()) {
    const node = table.api.getRowNode(id);
    if (node?.type === "footer") parents.push(node.parentId);
  }
  return parents;
}

describe("a render with an inline getAggregationPosition", () => {
  it.each<{ name: string; sortModel: SortModel }>([
    { name: "without a sort", sortModel: [] },
    {
      name: "with a sort by the results",
      sortModel: [{ field: "amount", sort: "desc" }],
    },
  ])("keeps the sorted ids the same array $name", ({ sortModel }) => {
    const render = (): DataTableProps => ({
      ...BASE,
      sortModel,
      getAggregationPosition: createPosition(),
    });
    const { table, updateProps } = createTable(render());
    const before = table.api.getSortedRowIds();

    updateProps(render());

    expect(table.api.getSortedRowIds()).toBe(before);
  });

  it("adds the footers that a new function asks for", () => {
    const { table, updateProps } = createTable({
      ...BASE,
      getAggregationPosition: createPosition(),
    });
    expect(footerParents(table)).toEqual([ROOT_ROW_ID]);

    updateProps({ ...BASE, getAggregationPosition: () => "footer" });

    const groups = table.api.getRowNode(ROOT_ROW_ID)?.children ?? [];
    expect(groups).toHaveLength(2);
    expect(new Set(footerParents(table))).toEqual(
      new Set([...groups, ROOT_ROW_ID]),
    );
  });

  it("takes the results away that a new function leaves out", () => {
    const { table, updateProps } = createTable({
      ...BASE,
      getAggregationPosition: createPosition(),
    });
    const [groupId] = table.api.getRowNode(ROOT_ROW_ID)?.children ?? [];
    if (groupId === undefined) throw new Error("no group");
    const read = (id: RowId) =>
      table.selectors.aggregation().get(id)?.amount?.value;
    expect([read(groupId), read(ROOT_ROW_ID)]).toEqual([30, 35]);

    updateProps({
      ...BASE,
      getAggregationPosition: (node) => (node == null ? "footer" : null),
    });

    expect([read(groupId), read(ROOT_ROW_ID)]).toEqual([undefined, 35]);
  });
});
