import { afterEach, describe, expect, it } from "vitest";

import createTable from "../../create-table";
import isNarrowTable from "../is-narrow-table";

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

function createTableWithWidth(viewportWidth: number) {
  const { table, start } = createTable({
    label: "Orders",
    columns: [{ field: "customer" }, { field: "total", type: "number" }],
    rows: [{ id: 1, customer: "Ann", total: 100 }],
  });
  cleanUps.push(start());
  table.store.setState({ viewportWidth });
  return table;
}

describe("isNarrowTable", () => {
  it.each([
    { width: 0, expected: false },
    { width: 479, expected: true },
    { width: 480, expected: false },
  ])("returns $expected for viewportWidth $width", ({ width, expected }) => {
    const table = createTableWithWidth(width);

    expect(isNarrowTable(table)).toBe(expected);
  });
});
