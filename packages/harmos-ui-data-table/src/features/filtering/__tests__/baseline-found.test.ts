import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { GROUPING_FIELD } from "../../tree/types";

const MANILA = 1;
const PARIS = 2;

/** Filters the tree column by one rule. Returns the ids of the rows of the app that pass. */
function filterTree(operator: string, value: string) {
  const { table } = createTable({
    label: "Cities",
    columns: [{ field: "code" }],
    // No row has the path `Asia` or `Europe`, so the table makes these parents itself.
    rows: [
      { id: MANILA, path: ["Asia", "Manila"], code: "m" },
      { id: PARIS, path: ["Europe", "Paris"], code: "p" },
    ],
    treeData: true,
    getTreeDataPath: (row) => {
      const path: unknown = Reflect.get(row, "path");
      return Array.isArray(path) ? path.map(String) : [];
    },
  });
  table.api.setFilterModel({
    items: [{ field: GROUPING_FIELD, operator, value }],
  });
  const passing = table.selectors.filteredRowIds();
  if (passing == null) throw new Error("The rule does not filter.");
  return [MANILA, PARIS].filter((id) => passing.has(id));
}

describe("a rule on the tree column with generated parents", () => {
  it.each([
    ["doesNotEqual", "Asia"],
    ["doesNotContain", "asi"],
  ])("hides a row if %s %s is false for its parent", (operator, value) => {
    expect(filterTree(operator, value)).toEqual([PARIS]);
  });

  it.each([
    ["equals", "Asia"],
    ["contains", "man"],
  ])("shows a row if %s %s is true for it or its parent", (operator, value) => {
    expect(filterTree(operator, value)).toEqual([MANILA]);
  });
});
