import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { CELL_FIELD_ATTRIBUTE } from "../../../features/focus/utils/find-element";
import { ROOT_ROW_ID } from "../../../features/rows/types";
import { GROUPING_FIELD } from "../../../features/tree/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = {
  id: number;
  name: string;
  team: string;
  city: string;
  age: number;
  score: number;
};

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ann", team: "red", city: "Oslo", age: 31, score: 4 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
  { field: "city", headerName: "City" },
  { field: "score", headerName: "Score", type: "number" },
  { field: "team", headerName: "Team" },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  return { api, user };
}

/** The first cells of each row of totals. */
const totalRows = (cellCount: number) =>
  screen
    .getAllByRole("row")
    .filter((row) => row.getAttribute("data-type") === "footer")
    .map((row) =>
      within(row)
        .getAllByRole("gridcell")
        .slice(0, cellCount)
        .map((cell) => cell.textContent),
    );

const SUM = { age: "sum" };

describe("the name of a row of totals", () => {
  const { total } = ROWS_LABELS;

  it.each<[string, Partial<DataTableProps<Person>>]>([
    [
      "one grouping column",
      { rowGroupingModel: ["team"], aggregationModel: SUM },
    ],
    [
      "a pivot",
      {
        pivotActive: true,
        pivotModel: {
          rows: [{ field: "team" }],
          columns: [],
          values: [{ field: "age", aggFunc: "sum" }],
        },
      },
    ],
  ])("stands in the grouping column of %s", (_case, props) => {
    renderTable(props);

    expect(totalRows(1)).toEqual([[total]]);
  });

  it("stands under the level that it counts, with one column per level", () => {
    renderTable({
      rowGroupingModel: ["team", "city"],
      rowGroupingColumnMode: "multiple",
      defaultGroupingExpansionDepth: -1,
      aggregationModel: SUM,
      getAggregationPosition: () => "footer",
    });

    expect(totalRows(2)).toEqual([
      ["", total],
      [total, ""],
      [total, ""],
    ]);
  });

  it("follows localeText.total", () => {
    renderTable({
      rowGroupingModel: ["team"],
      aggregationModel: SUM,
      localeText: { total: "Summe" },
    });

    expect(totalRows(1)).toEqual([["Summe"]]);
  });
});

/** Returns the classes of one part of a table, and takes the table away again. */
function classOf(
  props: Partial<DataTableProps<Person>>,
  role: "gridcell" | "columnheader",
) {
  renderTable(props);
  const [element] = screen.getAllByRole(role);
  if (element === undefined) throw new Error(`no ${role}`);
  const { className } = element;
  cleanup();
  return className;
}

describe("vertical lines", () => {
  it("come with showCellVerticalBorder in the table layout and not in cards", () => {
    expect(classOf({ showCellVerticalBorder: true }, "gridcell")).not.toBe(
      classOf({}, "gridcell"),
    );
    expect(
      classOf({ showCellVerticalBorder: true, layout: "cards" }, "gridcell"),
    ).toBe(classOf({ layout: "cards" }, "gridcell"));
  });

  // D3: cards draw no column titles, so showColumnVerticalBorder applies only to the table layout.
  it("come with showColumnVerticalBorder in the table layout and cards draw no column titles", () => {
    expect(
      classOf({ showColumnVerticalBorder: true }, "columnheader"),
    ).not.toBe(classOf({}, "columnheader"));
    renderTable({ showColumnVerticalBorder: true, layout: "cards" });
    expect(screen.queryAllByRole("columnheader")).toEqual([]);
  });
});

const fieldOf = (element: Element | null) =>
  element
    ?.closest(`[${CELL_FIELD_ATTRIBUTE}]`)
    ?.getAttribute(CELL_FIELD_ATTRIBUTE);

describe("the card of a group", () => {
  function renderCards() {
    const table = renderTable({
      layout: "cards",
      rowGroupingModel: ["team"],
      aggregationModel: { age: "sum", score: "sum" },
    });
    const [groupId] = table.api().getRowNode(ROOT_ROW_ID)?.children ?? [];
    if (groupId === undefined) throw new Error("no group");
    const card = table.api().getRowElement(groupId);
    if (card == null) throw new Error("no card of the group");
    return { ...table, groupId, card };
  }

  it("has only the cells with a value", () => {
    const { card } = renderCards();

    const cells = within(card).getAllByRole("gridcell");

    expect(cells.map(fieldOf)).toEqual([GROUPING_FIELD, "age", "score"]);
  });

  it("walks with the arrow from the group to the values and stops", async () => {
    const { user, api, groupId } = renderCards();
    act(() => api().setCellFocus(groupId, GROUPING_FIELD));
    const focused = () => fieldOf(document.activeElement);

    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("age");

    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("score");

    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("score");
  });
});

/** Whether a row takes its line and its colour to the end of the table. */
const hasFiller = (row: HTMLElement) =>
  row.classList.contains("after:flex-auto");

describe("the filler behind narrow columns", () => {
  it("stands behind the rows of a table", () => {
    renderTable();

    const rows = screen.getAllByRole("row");

    expect(rows.length).toBeGreaterThan(1);
    expect(rows.every(hasFiller)).toBe(true);
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["cards", { layout: "cards" }],
    [
      "the list view",
      {
        listView: true,
        listViewColumn: {
          field: "summary",
          renderCell: ({ row }) => <span>{row.name}</span>,
        },
      },
    ],
    [
      "a table without columns",
      {
        columnVisibilityModel: {
          name: false,
          age: false,
          city: false,
          score: false,
          team: false,
        },
      },
    ],
  ])("is absent for %s", (_case, props) => {
    renderTable(props);

    const rows = screen.getAllByRole("row");

    expect(rows.filter(hasFiller)).toEqual([]);
  });
});
