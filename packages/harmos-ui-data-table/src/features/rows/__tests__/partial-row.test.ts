import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";

type Product = { code: string; name: string };

const ROWS: ReadonlyArray<Product> = [{ code: "a", name: "Ant" }];

const COLUMNS = [{ field: "name" }];

describe("updateRows with a part of a row that lacks the id", () => {
  it.each([
    {
      name: "returns nothing",
      getRowId: (row: Product) => row.code,
    },
    {
      name: "reads more from the missing field",
      getRowId: (row: Product) => row.code.toUpperCase(),
    },
  ])("names the id in the error if getRowId $name", ({ getRowId }) => {
    const { api } = createTable({
      label: "Products",
      rows: ROWS,
      columns: COLUMNS,
      getRowId,
    }).table;
    const before = api.getRowModels();

    const part = { name: "Bee" };

    expect(() => api.updateRows([part])).toThrow(/\bid\b|getRowId/i);
    expect(api.getRowModels()).toBe(before);
  });
});
