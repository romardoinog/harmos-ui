import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";

// Vitest gives this file its own modules, so the CSV code is not loaded when the test starts.

describe("`getDataAsCsv` before the CSV code has loaded", () => {
  it("returns a promise of the CSV text", async () => {
    const { table } = createTable({
      label: "People",
      columns: [{ field: "name", headerName: "Name" }],
      rows: [{ id: 1, name: "Ada" }],
    });

    const result = table.api.getDataAsCsv();

    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBe("Name\r\nAda");
  });
});
