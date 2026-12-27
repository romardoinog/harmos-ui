import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";

describe("explicit export fields with actions and disableExport columns", () => {
  it("omits an actions column even when listed in fields, while still exporting a named disableExport data column", async () => {
    const { table, start } = createTable({
      label: "Orders",
      rows: [{ id: 1, name: "Order A", secret: "S-1" }],
      columns: [
        { field: "name", headerName: "Name" },
        { field: "secret", headerName: "Secret", disableExport: true },
        {
          field: "actions",
          headerName: "Actions",
          type: "actions",
          renderCell: () => null,
        },
      ],
    });
    const stop = start();
    try {
      // Default export skips both disableExport and actions.
      expect(await table.api.getDataAsCsv()).toBe("Name\r\nOrder A");

      // Explicit fields still omit actions, but include the named disableExport data column.
      expect(
        await table.api.getDataAsCsv({ fields: ["name", "secret", "actions"] }),
      ).toBe("Name,Secret\r\nOrder A,S-1");
    } finally {
      stop();
    }
  });
});
