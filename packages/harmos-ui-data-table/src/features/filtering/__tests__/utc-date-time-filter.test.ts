import { afterEach, beforeEach, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type FilterItem } from "../types";

const ROWS = [
  { id: 1, when: new Date("2026-11-01T06:10:30Z") },
  { id: 2, when: new Date("2026-11-01T05:10:30Z") },
];

const COLUMNS = [{ field: "when", type: "dateTime" as const }];

let previousTz: string | undefined;

beforeEach(() => {
  previousTz = process.env.TZ;
  process.env.TZ = "America/New_York";
});

afterEach(() => {
  if (previousTz === undefined) delete process.env.TZ;
  else process.env.TZ = previousTz;
});

function filterIds(item: FilterItem) {
  const { table } = createTable({
    label: "Events",
    rows: ROWS,
    columns: COLUMNS,
  });
  table.api.setFilterModel({ items: [item] });
  const ids = table.selectors.filteredRowIds();
  return [...(ids ?? table.api.getAllRowIds())].sort(
    (a, b) => Number(a) - Number(b),
  );
}

describe("dateTime filter operators in America/New_York during DST fallback", () => {
  it("compares after by UTC minute so 06:10:30Z stays and 05:10:30Z is dropped after 05:30Z", () => {
    // Both instants share the local wall-clock time 01:10 in America/New_York on 2026-11-01.
    expect(new Date("2026-11-01T05:10:30Z").getHours()).toBe(1);
    expect(new Date("2026-11-01T06:10:30Z").getHours()).toBe(1);

    const passed = filterIds({
      field: "when",
      operator: "after",
      value: "2026-11-01T05:30Z",
    });

    expect(passed).toEqual([1]);
  });

  it("matches is by whole UTC minute so 06:10:30Z stays for 06:10Z", () => {
    const passed = filterIds({
      field: "when",
      operator: "is",
      value: "2026-11-01T06:10Z",
    });

    expect(passed).toEqual([1]);
  });
});
