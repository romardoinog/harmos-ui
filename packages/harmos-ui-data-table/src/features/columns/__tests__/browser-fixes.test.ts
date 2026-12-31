import { afterEach, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { GROUPING_FIELD, type GroupingColumn } from "../../tree/types";

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

/** Starts a grouped table. With `viewportWidth`, the table has a free space to share. */
function groupingWidth(
  groupingColDef: GroupingColumn | undefined,
  viewportWidth: number | null,
) {
  const props: DataTableProps = {
    label: "People",
    columns: [
      { field: "team", width: 100 },
      { field: "name", width: 100 },
    ],
    rows: [{ id: 1, team: "red", name: "Ann" }],
    rowGroupingModel: ["team"],
    groupingColDef,
  };
  const { table, start } = createTable(props);
  if (viewportWidth != null) {
    const viewport = document.createElement("div");
    Object.defineProperties(viewport, {
      clientWidth: { get: () => viewportWidth },
      clientHeight: { get: () => 400 },
    });
    table.elements.viewport = viewport;
  }
  cleanUps.push(start());
  return table.api.getColumn(GROUPING_FIELD)?.computedWidth;
}

describe("the width of the grouping column", () => {
  it("is 220 by default", () => {
    expect(groupingWidth(undefined, null)).toBe(220);
  });

  it.each<[string, GroupingColumn, number | null, number]>([
    ["a smaller width", { width: 150 }, null, 150],
    ["a larger width", { width: 300 }, null, 300],
    ["a smaller minWidth", { minWidth: 120 }, null, 120],
    ["a larger minWidth", { minWidth: 300 }, null, 300],
    // The other columns leave 150 pixels.
    ["flex", { flex: 1 }, 350, 150],
  ])(
    "follows groupingColDef with %s",
    (_case, groupingColDef, viewportWidth, width) => {
      expect(groupingWidth(groupingColDef, viewportWidth)).toBe(width);
    },
  );
});
