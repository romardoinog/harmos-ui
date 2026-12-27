import { describe, expect, it } from "vitest";

import createTable from "../core/create-table";
import * as entry from "../index";
import { type ColumnType } from "../types/column";

const TEXT = [
  "contains",
  "doesNotContain",
  "equals",
  "doesNotEqual",
  "startsWith",
  "endsWith",
  "isEmpty",
  "isNotEmpty",
  "isAnyOf",
];

const NUMBER = [
  "=",
  "!=",
  ">",
  ">=",
  "<",
  "<=",
  "isEmpty",
  "isNotEmpty",
  "isAnyOf",
];

const DATE = [
  "is",
  "not",
  "after",
  "onOrAfter",
  "before",
  "onOrBefore",
  "isEmpty",
  "isNotEmpty",
];

function isOperator(item: unknown): item is { value: string } {
  if (typeof item !== "object" || item == null) return false;
  if (!("value" in item) || !("getApplyFilterFn" in item)) return false;
  return (
    typeof item.value === "string" &&
    typeof item.getApplyFilterFn === "function"
  );
}

function listCandidates(exported: unknown): ReadonlyArray<unknown> {
  if (Array.isArray(exported)) return [exported];
  if (typeof exported !== "object" || exported == null) return [];
  return Object.values(exported);
}

/** The values of each list of operators that the package exports, alone or in an object. */
function listExportedOperators() {
  const exports: ReadonlyArray<unknown> = Object.values(entry);
  const lists: Array<Array<string>> = [];
  for (const candidate of exports.flatMap(listCandidates)) {
    if (!Array.isArray(candidate) || candidate.length === 0) continue;
    const items: ReadonlyArray<unknown> = candidate;
    if (!items.every(isOperator)) continue;
    lists.push(items.map((item) => item.value).toSorted());
  }
  return lists;
}

describe("the built-in filter operators", () => {
  it.each<[ColumnType, ReadonlyArray<string>]>([
    ["string", TEXT],
    ["number", NUMBER],
    ["date", DATE],
    ["dateTime", DATE],
    ["boolean", ["is"]],
    ["singleSelect", ["is", "not", "isAnyOf"]],
  ])("are exported for a %s column", (_type, values) => {
    expect(listExportedOperators()).toContainEqual(values.toSorted());
  });

  it("are exported for a multiSelect column", () => {
    const { api } = createTable({
      label: "People",
      rows: [],
      columns: [{ field: "tags", type: "multiSelect" }],
    }).table;
    const used = api.getFilterOperators("tags").map(({ value }) => value);

    expect(listExportedOperators()).toContainEqual(used.toSorted());
  });
});
