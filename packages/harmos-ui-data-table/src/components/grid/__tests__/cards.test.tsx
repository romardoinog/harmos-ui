import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type PivotModel } from "../../../features/pivoting/types";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry" },
  { id: 2, name: "apple" },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function createRect(width: number): DOMRect {
  const box = {
    x: 0,
    y: 0,
    width,
    height: 40,
    top: 0,
    bottom: 40,
    left: 0,
    right: width,
  };
  return { ...box, toJSON: () => box };
}

/** Gives each cell a width, as a browser would after its layout. */
function stubWidths(cell: number) {
  const sizes = { cell };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return createRect(
        this.getAttribute("role") === "gridcell" ? sizes.cell : 0,
      );
    },
  );
  return sizes;
}

// The table takes a new array for a new set of columns and resets the widths.
const NAME_COLUMNS = [{ field: "name", headerName: "Name", width: 120 }];

function renderCards() {
  const apiRef = createRef<DataTableApi<Person>>();
  const build = (layout: DataTableProps["layout"]) => (
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={NAME_COLUMNS}
      apiRef={apiRef}
      autosizeOnMount
      layout={layout}
    />
  );
  const view = render(build("cards"));
  const width = () => apiRef.current?.getColumn("name")?.computedWidth;
  const show = (layout: DataTableProps["layout"]) =>
    view.rerender(build(layout));
  return { width, show };
}

describe("autosizeOnMount and cards", () => {
  it("keeps the width while the rows show as cards", () => {
    stubWidths(500);

    const { width } = renderCards();

    expect(width()).toBe(120);
  });

  it("runs once, as soon as the table layout shows", async () => {
    const sizes = stubWidths(500);
    const { width, show } = renderCards();

    sizes.cell = 300;
    show("table");
    await waitFor(() => expect(width()).toBe(300));

    sizes.cell = 400;
    show("cards");
    show("table");
    expect(width()).toBe(300);
  });
});

type Sale = {
  id: number;
  team: string;
  size: string;
  temperature: string;
  cups: number;
};

const SALES: ReadonlyArray<Sale> = [
  { id: 1, team: "red", size: "Small", temperature: "Hot", cups: 1 },
  { id: 2, team: "red", size: "Large", temperature: "Iced", cups: 2 },
];

function renderPivot(columns: PivotModel["columns"]) {
  render(
    <DataTable
      label="Sales"
      rows={SALES}
      columns={[
        { field: "team", headerName: "Team" },
        { field: "size", headerName: "Size" },
        { field: "temperature", headerName: "Temperature" },
        { field: "cups", headerName: "Cups", type: "number" },
      ]}
      layout="cards"
      pivotActive
      pivotModel={{
        rows: [{ field: "team" }],
        columns,
        values: [{ field: "cups", aggFunc: "sum" }],
      }}
    />,
  );
}

const cellTexts = () =>
  screen.getAllByRole("gridcell").map((cell) => cell.textContent ?? "");

describe("the label of a pivot cell on a card", () => {
  it.each<{
    name: string;
    columns: PivotModel["columns"];
    labels: ReadonlyArray<RegExp>;
  }>([
    {
      name: "one column field",
      columns: [{ field: "size" }],
      labels: [/Small.*Cups.*1/, /Large.*Cups.*2/],
    },
    {
      name: "two column fields",
      columns: [{ field: "size" }, { field: "temperature" }],
      labels: [/Small.*Hot.*Cups.*1/, /Large.*Iced.*Cups.*2/],
    },
  ])(
    "has the group titles before the value title with $name",
    ({ columns, labels }) => {
      renderPivot(columns);

      for (const label of labels) {
        expect(cellTexts()).toContainEqual(expect.stringMatching(label));
      }
    },
  );
});

describe("ARIA row indexes in cards with column groups", () => {
  const GROUPING = [
    {
      groupId: "outer",
      headerName: "Outer",
      children: [
        {
          groupId: "inner",
          headerName: "Inner",
          children: [{ field: "name" }],
        },
      ],
    },
  ];

  function getRowIndexes() {
    return screen
      .getAllByRole("row")
      .map((row) => Number(row.getAttribute("aria-rowindex")));
  }

  // D3: cards draw no title row, so data rows start at index 1 without filters.
  it("starts the first data row at index 1 in cards without filters", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={NAME_COLUMNS}
        columnGroupingModel={GROUPING}
        layout="cards"
      />,
    );

    expect(getRowIndexes()).toEqual([1, 2]);
  });

  it("places the filter row at index 1 and first data row at index 2 in cards with headerFilters", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={NAME_COLUMNS}
        columnGroupingModel={GROUPING}
        headerFilters
        layout="cards"
      />,
    );

    expect(getRowIndexes()).toEqual([1, 2, 3]);
  });

  it("still counts rendered group rows in table layout", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={NAME_COLUMNS}
        columnGroupingModel={GROUPING}
        layout="table"
      />,
    );

    // Two group rows (1, 2), title row (3), two data rows (4, 5).
    expect(getRowIndexes()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("omitting empty card header filter row", () => {
  const MIXED_COLUMNS = [
    { field: "id", headerName: "ID", filterable: false },
    { field: "name", headerName: "Name", filterable: true },
  ];

  it("omits the filter row in cards when no visible column has a filter and restores it when a filterable column is shown", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable<Person>
        label="People"
        rows={PEOPLE}
        columns={MIXED_COLUMNS}
        layout="cards"
        headerFilters
        initialState={{ columns: { columnVisibilityModel: { name: false } } }}
        apiRef={apiRef}
      />,
    );
    const api = () => {
      if (apiRef.current == null) throw new Error("no api");
      return apiRef.current;
    };

    const grid = screen.getByRole("grid");
    const rowIndexes = () =>
      screen
        .getAllByRole("row")
        .map((row) => Number(row.getAttribute("aria-rowindex")));

    // D3: no title row in cards. No filterable visible column -> cards at 1 & 2, rowcount = 2.
    expect(rowIndexes()).toEqual([1, 2]);
    expect(grid.getAttribute("aria-rowcount")).toBe("2");

    // Show the filterable column -> filter row appears at index 1, cards move to 2 & 3, rowcount = 3.
    act(() => api().setColumnVisibility("name", true));
    expect(rowIndexes()).toEqual([1, 2, 3]);
    expect(grid.getAttribute("aria-rowcount")).toBe("3");

    // Hide it again -> filter row removed, cards return to 1 & 2.
    act(() => api().setColumnVisibility("name", false));
    expect(rowIndexes()).toEqual([1, 2]);
    expect(grid.getAttribute("aria-rowcount")).toBe("2");
  });

  it("keeps the header filter row in table layout even when all columns lack filters", () => {
    render(
      <DataTable<Person>
        label="People"
        rows={PEOPLE}
        columns={[{ field: "name", headerName: "Name", filterable: false }]}
        layout="table"
        headerFilters
      />,
    );

    const rowIndexes = screen
      .getAllByRole("row")
      .map((row) => Number(row.getAttribute("aria-rowindex")));
    expect(rowIndexes).toEqual([1, 2, 3, 4]);
  });
});
