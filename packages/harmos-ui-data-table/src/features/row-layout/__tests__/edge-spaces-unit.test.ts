import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";
import {
  getEndSpace,
  getPinnedEndSpace,
  getReservedEndSpace,
  getTopSpace,
} from "../utils/edge-spaces";

const ROWS = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

beforeAll(async () => {
  await loadFormulaRuntime();
});

function makeTable(props: Partial<DataTableProps> = {}) {
  const { table } = createTable({
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...props,
  });
  return table;
}

describe("balanced edge spaces without a toolbar or footer", () => {
  it("returns 4 for getTopSpace without a toolbar or formula bar, and 0 with either strip", () => {
    expect(getTopSpace(makeTable())).toBe(4);
    expect(getTopSpace(makeTable({ showToolbar: true }))).toBe(0);
    expect(getTopSpace(makeTable({ showFormulaBar: true }))).toBe(0);
  });

  it("returns 4 for getEndSpace and getReservedEndSpace without a footer, and 0 with a footer", () => {
    expect(getEndSpace(makeTable({ hideFooter: true }))).toBe(4);
    expect(getReservedEndSpace(makeTable({ hideFooter: true }))).toBe(4);
    expect(getEndSpace(makeTable())).toBe(0);
    expect(getReservedEndSpace(makeTable())).toBe(0);
  });

  it("gives the 4 px end space to pinned bottom rows instead of the last page row", () => {
    const table = makeTable({
      hideFooter: true,
      pinnedRows: { bottom: [{ id: 10, name: "Total" }] },
    });

    expect(getEndSpace(table)).toBe(0);
    expect(getPinnedEndSpace(table)).toBe(4);
  });
});
