import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Item = { id: number; name: string; group: string; score: number };

const ITEMS: ReadonlyArray<Item> = Array.from({ length: 240 }, (_, index) => {
  const id = index + 1;
  const isMatch = id <= 14;
  return {
    id,
    name: isMatch ? `Match ${id}` : `Item ${id}`,
    group: id <= 100 ? "alpha" : "beta",
    score: isMatch ? 200 : 10,
  };
});

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
  { field: "group", headerName: "Group" },
  { field: "score", headerName: "Score", type: "number" },
];

const PLACE_CLASSES = [
  "order-last",
  "w-full",
  "@4xl:order-none",
  "@4xl:max-w-max",
  "@4xl:flex-1",
  "@4xl:truncate",
];

const TWO_FILTERS = [
  { id: 1, field: "group", operator: "equals", value: "alpha" },
  { id: 2, field: "score", operator: ">=", value: 100 },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Item>> = {}) {
  render(
    <DataTable<Item>
      label="Items"
      rows={ITEMS}
      columns={COLUMNS}
      showToolbar
      layout="table"
      {...props}
    />,
  );
}

describe("ToolbarSummary", () => {
  it("shows the filter count and result count when two filters leave 14 of 240 rows", () => {
    renderTable({
      filterModel: { items: TWO_FILTERS },
    });

    const summary = screen.getByText("2 filters · 14 of 240 rows");
    expect(summary.closest("[aria-live]")).toBeNull();
    for (const className of PLACE_CLASSES) {
      expect(summary.classList.contains(className)).toBe(true);
    }
  });

  it("shows only the result count when a quick filter leaves 14 of 240 rows", () => {
    renderTable({
      filterModel: { items: [], quickFilterValues: ["match"] },
    });

    const summary = screen.getByText("14 of 240 rows");
    for (const className of PLACE_CLASSES) {
      expect(summary.classList.contains(className)).toBe(true);
    }
  });

  it("shows only the filter count when filterMode is server", () => {
    renderTable({
      filterMode: "server",
      filterModel: { items: TWO_FILTERS },
    });

    expect(screen.getByText("2 filters")).toBeDefined();
    expect(screen.queryByText(/of 240 rows/)).toBeNull();
  });

  it("shows only the filter count when paginationMode is server", () => {
    renderTable({
      paginationMode: "server",
      rowCount: 240,
      filterModel: { items: TWO_FILTERS },
    });

    expect(screen.getByText("2 filters")).toBeDefined();
    expect(screen.queryByText(/of 240 rows/)).toBeNull();
  });

  it.each([
    { title: "no filter", props: {} },
    {
      title: "an incomplete filter rule",
      props: {
        filterModel: {
          items: [{ id: 1, field: "name", operator: "contains", value: "" }],
        },
      },
    },
    {
      title: "card layout with active filters",
      props: {
        layout: "cards" as const,
        filterModel: { items: TWO_FILTERS },
      },
    },
  ])("shows no summary text for $title", ({ props }) => {
    renderTable(props);

    expect(
      screen.queryByText(/\d+ filters?/, { ignore: ".sr-only" }),
    ).toBeNull();
    expect(screen.queryByText(/of 240 rows/)).toBeNull();
    expect(
      document.querySelector('[data-table-toolbar] span[dir="auto"]'),
    ).toBeNull();
  });
});
