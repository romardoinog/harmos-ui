import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";

describe("raw CSV export skips value formatters for scalar cells", () => {
  it("succeeds with raw scalar values and zero formatter calls when ignoreValueFormatterDuringExport is true", async () => {
    const throwingFormatter = vi.fn(() => {
      throw new Error("formatter must not run for raw CSV");
    });
    const { table, start } = createTable({
      label: "RawCsv",
      rows: [{ id: 1, total: 42, active: true, label: "plain" }],
      columns: [
        { field: "total", type: "number", valueFormatter: throwingFormatter },
        { field: "active", type: "boolean", valueFormatter: throwingFormatter },
        { field: "label", valueFormatter: throwingFormatter },
      ],
      ignoreValueFormatterDuringExport: true,
    });
    const stop = start();
    try {
      const csv = await table.api.getDataAsCsv({ includeHeaders: false });

      expect(csv).toBe("42,true,plain");
      expect(throwingFormatter).toHaveBeenCalledTimes(0);
    } finally {
      stop();
    }
  });

  it("also skips formatters when configured via { csvExport: true }", async () => {
    const formatter = vi.fn((value: unknown) => `$${String(value)}`);
    const { table, start } = createTable({
      label: "RawCsvObj",
      rows: [{ id: 1, total: 99 }],
      columns: [{ field: "total", type: "number", valueFormatter: formatter }],
      ignoreValueFormatterDuringExport: { csvExport: true },
    });
    const stop = start();
    try {
      expect(await table.api.getDataAsCsv({ includeHeaders: false })).toBe(
        "99",
      );
      expect(formatter).toHaveBeenCalledTimes(0);
    } finally {
      stop();
    }
  });

  it("calls the formatter once per cell and uses its output when raw export is off", async () => {
    const formatter = vi.fn((value: unknown) => `$${String(value)}`);
    const { table, start } = createTable({
      label: "FormattedCsv",
      rows: [
        { id: 1, total: 42 },
        { id: 2, total: 10 },
      ],
      columns: [{ field: "total", type: "number", valueFormatter: formatter }],
      ignoreValueFormatterDuringExport: false,
    });
    const stop = start();
    try {
      const csv = await table.api.getDataAsCsv({ includeHeaders: false });

      expect(csv).toBe("$42\r\n$10");
      expect(formatter).toHaveBeenCalledTimes(2);
    } finally {
      stop();
    }
  });
});
