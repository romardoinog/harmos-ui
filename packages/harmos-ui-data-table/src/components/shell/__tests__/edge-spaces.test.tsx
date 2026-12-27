import { createRef } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DEFAULT_ROW_HEIGHT } from "../../../features/row-layout/constants";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 40 },
  { id: 3, name: "Carol", age: 50 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

const PINNED: ReadonlyArray<Person> = [
  { id: 10, name: "Lowest", age: 30 },
  { id: 11, name: "Highest", age: 50 },
];

const PERSON_GROUP = {
  groupId: "person",
  headerName: "Person",
  children: [{ field: "name" }, { field: "age" }],
};

// In pixels: the space between the table and its round frame, where no strip stands (T4.5).
const TOP_SPACE = 4;
const END_SPACE = 4;
const TITLE = "44px";
const TALL_TITLE = `${44 + TOP_SPACE}px`;
const ROW = `${DEFAULT_ROW_HEIGHT}px`;
const TALL_ROW = `${DEFAULT_ROW_HEIGHT + END_SPACE}px`;

beforeAll(async () => {
  await loadFormulaRuntime();
});

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="table"
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user };
}

/** The row of titles with this `aria-rowindex`. */
function titleLine(index: number) {
  const line = document.querySelector<HTMLElement>(
    `[role="row"][aria-rowindex="${index}"]`,
  );
  if (line === null) throw new Error(`no row ${index}`);
  return line;
}

const readTitle = (index: number) => ({
  height: titleLine(index).style.height,
  hasTopSpace: titleLine(index).hasAttribute("data-top-space"),
});

/** The rows of the app, the pinned ones too, in the order of a screen reader. */
const bodyRows = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[role="row"][data-type]'),
  ).toSorted(
    (a, b) =>
      Number(a.getAttribute("aria-rowindex")) -
      Number(b.getAttribute("aria-rowindex")),
  );

const rowHeights = () => bodyRows().map((row) => row.style.height);

const endSpaces = () =>
  bodyRows().map((row) => row.hasAttribute("data-end-space"));

const queryFooter = () => document.querySelector("[data-table-footer]");

describe("top space of the titles", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["a toolbar", { showToolbar: true }],
    ["a formula bar", { showFormulaBar: true }],
  ])("is not there below %s", (_case, props) => {
    renderTable(props);

    expect(readTitle(1)).toEqual({ height: TITLE, hasTopSpace: false });
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["without a toolbar and a formula bar", {}],
    [
      "with a formula bar that does not show",
      { showFormulaBar: true, disableFormulas: true },
    ],
  ])("makes the first row of titles higher %s", (_case, props) => {
    renderTable(props);

    expect(readTitle(1)).toEqual({ height: TALL_TITLE, hasTopSpace: true });
  });

  it("goes only to the first row of the column groups", () => {
    renderTable({
      columnGroupingModel: [{ groupId: "all", children: [PERSON_GROUP] }],
    });

    expect(readTitle(1)).toEqual({ height: TALL_TITLE, hasTopSpace: true });
    expect(readTitle(2)).toEqual({ height: TITLE, hasTopSpace: false });
    expect(readTitle(3)).toEqual({ height: TITLE, hasTopSpace: false });
  });

  it("is not in any row of column groups below a toolbar", () => {
    renderTable({ showToolbar: true, columnGroupingModel: [PERSON_GROUP] });

    expect(readTitle(1)).toEqual({ height: TITLE, hasTopSpace: false });
    expect(readTitle(2)).toEqual({ height: TITLE, hasTopSpace: false });
  });

  it("marks the first title line of the cards without a height", () => {
    renderTable({ layout: "cards" });

    expect(readTitle(1)).toEqual({ height: "", hasTopSpace: true });
  });

  it("leaves the title line of the cards unmarked below a toolbar", () => {
    renderTable({ layout: "cards", showToolbar: true });

    expect(readTitle(1)).toEqual({ height: "", hasTopSpace: false });
  });

  // T4.5: fixed-height titles centre their content in the taller row, with no pt-1 offset.
  it("centres the titles of a table inside of the space without top padding", () => {
    renderTable();

    for (const { classList } of screen.getAllByRole("columnheader")) {
      expect(classList.contains("items-center")).toBe(true);
      expect(classList.contains("[[data-top-space]>&]:pt-1")).toBe(false);
    }
  });

  // T4.5: card titles split the space evenly with data-top-space:py-1.5.
  it("pads the title line of the cards evenly inside of the space", () => {
    renderTable({ layout: "cards" });

    expect(titleLine(1).classList.contains("data-top-space:py-1.5")).toBe(true);
  });
});

describe("resize handle of a title", () => {
  // T4.5: HANDLE_SPACE was removed because the 4 px edge space is centred.
  it("centres vertically without a top-space padding offset", () => {
    renderTable();

    const handles = screen.getAllByRole("separator");

    expect(handles.length).toBeGreaterThan(0);
    for (const handle of handles) {
      expect(handle.classList.contains("items-center")).toBe(true);
      expect(
        handle.classList.contains(
          "[[data-top-space]>*>&]:pt-[calc((1-var(--has-menu))*--spacing(1))]",
        ),
      ).toBe(false);
      expect(
        handle.classList.contains(
          "[[data-top-space]>*>&:is(:hover,:active)]:pt-0",
        ),
      ).toBe(false);
    }
  });
});

describe("end space of the last row", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["`hideFooter`", { hideFooter: true }],
    [
      "a default footer without pages and row count",
      { pagination: false, hideFooterRowCount: true },
    ],
    [
      "a default footer with hidden page controls and row count",
      { hideFooterPagination: true, hideFooterRowCount: true },
    ],
  ])("makes the last row higher with %s", (_case, props) => {
    renderTable(props);

    expect(rowHeights()).toEqual([ROW, ROW, TALL_ROW]);
    expect(endSpaces()).toEqual([false, false, true]);
    expect(queryFooter()).toBeNull();
  });

  it("goes to the last row of the page", () => {
    renderTable({
      hideFooter: true,
      paginationModel: { page: 0, pageSize: 2 },
    });

    expect(rowHeights()).toEqual([ROW, TALL_ROW]);
    expect(endSpaces()).toEqual([false, true]);
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["the default footer", {}],
    ["a default footer with a row count only", { pagination: false }],
    ["a footer with page controls only", { hideFooterRowCount: true }],
    [
      "an own footer",
      {
        pagination: false,
        hideFooterRowCount: true,
        slots: { footer: () => <p>Own footer</p> },
      },
    ],
  ])("is not there above %s", (_case, props) => {
    renderTable(props);

    expect(rowHeights()).toEqual([ROW, ROW, ROW]);
    expect(endSpaces()).toEqual([false, false, false]);
    expect(queryFooter()).not.toBeNull();
  });

  it("goes while the default footer shows the count of a selected row", async () => {
    const { user } = renderTable({
      pagination: false,
      hideFooterRowCount: true,
      checkboxSelection: true,
    });
    expect(endSpaces()).toEqual([false, false, true]);
    const [box] = screen.getAllByRole("checkbox", {
      name: SHELL_LABELS.selectRow,
    });
    if (box === undefined) throw new Error("no row checkbox");

    await user.click(box);

    expect(
      screen.getByText(SHELL_LABELS.selectedRows(1), { ignore: "[aria-live]" }),
    ).toBeDefined();
    expect(rowHeights()).toEqual([ROW, ROW, ROW]);
    expect(endSpaces()).toEqual([false, false, false]);

    await user.click(
      screen.getByRole("checkbox", { name: SHELL_LABELS.unselectRow }),
    );

    expect(rowHeights()).toEqual([ROW, ROW, TALL_ROW]);
    expect(endSpaces()).toEqual([false, false, true]);
  });

  it("stays with a selected row whose count is hidden", () => {
    const { api } = renderTable({
      pagination: false,
      hideFooterRowCount: true,
      hideFooterSelectedRowCount: true,
    });

    act(() => api().selectRow(1, true));

    expect(rowHeights()).toEqual([ROW, ROW, TALL_ROW]);
    expect(endSpaces()).toEqual([false, false, true]);
  });

  it("goes to the last pinned row at the bottom, and not to the last row of the page", () => {
    renderTable({ hideFooter: true, pinnedRows: { bottom: PINNED } });

    expect(rowHeights()).toEqual([ROW, ROW, ROW, ROW, TALL_ROW]);
    expect(endSpaces()).toEqual([false, false, false, false, true]);
  });

  it("is not in a pinned row above a footer", () => {
    renderTable({ pinnedRows: { bottom: PINNED } });

    expect(rowHeights()).toEqual([ROW, ROW, ROW, ROW, ROW]);
    expect(endSpaces()).toEqual([false, false, false, false, false]);
  });

  it("stays on the last row of the page with rows pinned at the top only", () => {
    renderTable({ hideFooter: true, pinnedRows: { top: PINNED } });

    expect(rowHeights()).toEqual([ROW, ROW, ROW, ROW, TALL_ROW]);
    expect(endSpaces()).toEqual([false, false, false, false, true]);
  });

  it("goes while the detail panel of the last row is open", () => {
    const { api } = renderTable({
      hideFooter: true,
      getDetailPanelContent: ({ row }) => <p>Details of {row.name}</p>,
    });
    expect(endSpaces()).toEqual([false, false, true]);

    act(() => api().toggleDetailPanel(3));

    expect(screen.getByText("Details of Carol")).toBeDefined();
    expect(endSpaces()).toEqual([false, false, false]);

    act(() => api().toggleDetailPanel(3));
    act(() => api().toggleDetailPanel(1));

    expect(endSpaces()).toEqual([false, false, true]);
  });

  it.each([
    { where: "above", spacing: { top: 5, bottom: 0 }, hasSpace: true },
    { where: "below", spacing: { top: 0, bottom: 10 }, hasSpace: false },
  ])(
    "depends on getRowSpacing: space $where the rows",
    ({ spacing, hasSpace }) => {
      renderTable({ hideFooter: true, getRowSpacing: () => spacing });

      expect(endSpaces()).toEqual([false, false, hasSpace]);
    },
  );

  it("marks a last row with an auto height without a height", () => {
    renderTable({
      hideFooter: true,
      getRowHeight: ({ id }) => (id === 3 ? "auto" : null),
    });

    expect(endSpaces()).toEqual([false, false, true]);
    expect(rowHeights()).toEqual([ROW, ROW, ""]);
  });

  // T4.5: fixed-height rows centre their content; auto-height rows split the space evenly with py.
  it("pads auto-height cells of the last row evenly without a fixed-row pb-0.5 offset", () => {
    renderTable({ hideFooter: true });

    for (const { classList } of screen.getAllByRole("gridcell")) {
      expect(classList.contains("[[data-end-space]>&]:pb-0.5")).toBe(false);
      expect(
        classList.contains(
          "[[data-auto][data-end-space]>&]:py-[calc(var(--auto-padding)+--spacing(0.5))]",
        ),
      ).toBe(true);
    }
  });

  // T4.5: the last card splits the end space evenly with data-end-space:py-3.5.
  it("pads the last card evenly inside of the space", () => {
    renderTable({ hideFooter: true, layout: "cards" });

    const card = bodyRows().at(-1);

    expect(card?.classList.contains("data-end-space:py-3.5")).toBe(true);
  });

  it("marks the last card without a height", () => {
    renderTable({ hideFooter: true, layout: "cards" });

    expect(endSpaces()).toEqual([false, false, true]);
    expect(rowHeights()).toEqual(["", "", ""]);
  });
});
