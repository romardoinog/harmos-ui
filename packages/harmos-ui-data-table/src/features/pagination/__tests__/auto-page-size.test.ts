import { afterEach, beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const ROWS = Array.from({ length: 30 }, (_, index) => ({ id: index + 1 }));

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

/** Starts a table in a viewport of this height, and returns the page size that fits. */
function fit(viewportHeight: number, props: Partial<DataTableProps>) {
  const { table, start } = createTable({
    label: "Items",
    rows: ROWS,
    columns: [{ field: "id", type: "number" }],
    autoPageSize: true,
    ...props,
  });
  const viewport = document.createElement("div");
  Object.defineProperties(viewport, {
    clientHeight: { get: () => viewportHeight },
    clientWidth: { get: () => 800 },
  });
  table.elements.viewport = viewport;
  cleanUps.push(start());
  return table.api.getPaginationModel().pageSize;
}

/** A default footer with nothing to say, which the table leaves out. */
const EMPTY_FOOTER: Partial<DataTableProps> = {
  showToolbar: true,
  hideFooterRowCount: true,
  hideFooterPagination: true,
};

// T4.5: titles and rows of 44 pixels, 4 pixels of space at the top and 4 at the end. Ten rows and
// their titles need 484 pixels without any space.
describe("autoPageSize with the spaces at the edges", () => {
  it.each<[string, Partial<DataTableProps>, number]>([
    ["a toolbar and a footer", { showToolbar: true }, 484],
    ["a formula bar and a footer", { showFormulaBar: true }, 484],
    ["a footer only", {}, 488],
    ["a toolbar only", { showToolbar: true, hideFooter: true }, 488],
    ["neither of them", { hideFooter: true }, 492],
    ["a toolbar and a default footer with nothing to say", EMPTY_FOOTER, 488],
    [
      "a toolbar and a footer with page controls only",
      { showToolbar: true, hideFooterRowCount: true },
      484,
    ],
    [
      "a toolbar and an own footer",
      { ...EMPTY_FOOTER, slots: { footer: () => null } },
      484,
    ],
    [
      "a toolbar only and space below each row",
      {
        showToolbar: true,
        hideFooter: true,
        getRowSpacing: () => ({ bottom: 10 }),
      },
      588,
    ],
    [
      "a toolbar only and a row pinned at the bottom",
      {
        showToolbar: true,
        hideFooter: true,
        pinnedRows: { bottom: [{ id: 100 }] },
      },
      532,
    ],
  ])("fits 10 rows only from the height for %s", (_case, props, height) => {
    expect(fit(height - 1, props)).toBe(9);
    expect(fit(height, props)).toBe(10);
  });

  it.each([
    { when: "before the rows arrive", props: { rows: [] } },
    {
      when: "on the first page",
      props: {
        initialState: {
          pagination: { paginationModel: { page: 0, pageSize: 10 } },
        },
      },
    },
    {
      when: "on the last page",
      props: {
        initialState: {
          pagination: { paginationModel: { page: 2, pageSize: 10 } },
        },
      },
    },
  ])("keeps the same space without a footer $when", ({ props }) => {
    const all = { hideFooter: true, ...props };

    expect(fit(491, all)).toBe(9);
    expect(fit(492, all)).toBe(10);
  });
});

describe("autoPageSize with visible and hidden column groups", () => {
  const GROUPED_COLUMNS: DataTableProps["columns"] = [
    { field: "id", type: "number" },
    { field: "detail" },
  ];
  const TWO_LEVEL_GROUPS: DataTableProps["columnGroupingModel"] = [
    {
      groupId: "outer",
      headerName: "Outer",
      children: [
        {
          groupId: "inner",
          headerName: "Inner",
          children: [{ field: "detail" }],
        },
      ],
    },
  ];

  it("fits 10 rows when all columns in a two-level group are hidden and updates when a grouped column becomes visible", () => {
    const base: DataTableProps = {
      label: "Grouped",
      rows: ROWS,
      columns: GROUPED_COLUMNS,
      columnGroupingModel: TWO_LEVEL_GROUPS,
      showToolbar: true,
      autoPageSize: true,
      initialState: { columns: { columnVisibilityModel: { detail: false } } },
    };
    const controller = createTable(base);
    const viewport = document.createElement("div");
    Object.defineProperties(viewport, {
      clientHeight: { get: () => 484 },
      clientWidth: { get: () => 800 },
    });
    controller.table.elements.viewport = viewport;
    cleanUps.push(controller.start());

    // 484px viewport - 44px title row = 440px -> 10 rows of 44px.
    expect(controller.table.api.getPaginationModel().pageSize).toBe(10);

    // Showing the grouped column adds 2 group header rows (88px) -> 352px -> 8 rows.
    controller.table.api.setColumnVisibility("detail", true);
    expect(controller.table.api.getPaginationModel().pageSize).toBe(8);
  });
});
