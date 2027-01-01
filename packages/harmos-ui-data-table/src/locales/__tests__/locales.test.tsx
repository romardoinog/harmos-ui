import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../index";
import { EDITING_LABELS } from "../../labels/editing";
import { HEADER_LABELS } from "../../labels/header";
import { PANELS_LABELS } from "../../labels/panels";
import { ROWS_LABELS } from "../../labels/rows";
import { SHELL_LABELS } from "../../labels/shell";
import { type DataTableLabels } from "../../types/labels";
import arabic from "../arabic";
import filipino from "../filipino";
import french from "../french";
import german from "../german";
import japanese from "../japanese";
import spanish from "../spanish";

const ENGLISH: DataTableLabels = {
  ...SHELL_LABELS,
  ...HEADER_LABELS,
  ...ROWS_LABELS,
  ...EDITING_LABELS,
  ...PANELS_LABELS,
};

const LANGUAGES = [
  { language: "Arabic", labels: arabic },
  { language: "Filipino", labels: filipino },
  { language: "French", labels: french },
  { language: "German", labels: german },
  { language: "Japanese", labels: japanese },
  { language: "Spanish", labels: spanish },
];

/** Lists each key, with the keys of a nested record behind a dot. */
function listKeys(record: object, prefix = ""): Array<string> {
  return Object.entries(record)
    .flatMap(([key, value]) =>
      typeof value === "object" && value != null
        ? listKeys(value, `${prefix}${key}.`)
        : [`${prefix}${key}`],
    )
    .sort();
}

type TextKey = {
  [Key in keyof DataTableLabels]: DataTableLabels[Key] extends (
    ...args: never
  ) => string
    ? Key
    : never;
}[keyof DataTableLabels];

const TITLE = "Name";

/** Calls each text that is a function. The type check fails if one is missing. */
const CALLS: Record<
  TextKey,
  (labels: DataTableLabels, n: number) => Array<string>
> = {
  displayedRows: (labels, n) => [
    labels.displayedRows({ from: n, to: n, count: n, estimated: null }),
    labels.displayedRows({ from: n, to: n, count: -1, estimated: null }),
    labels.displayedRows({ from: n, to: n, count: -1, estimated: n + 1 }),
  ],
  totalRows: (labels, n) => [labels.totalRows(n)],
  selectedRows: (labels, n) => [labels.selectedRows(n)],
  sortedBy: (labels) => [
    labels.sortedBy(TITLE, "asc"),
    labels.sortedBy(TITLE, "desc"),
    labels.sortedBy(TITLE, null),
  ],
  formatNumber: (labels, n) => [labels.formatNumber(n)],
  columnMenu: (labels) => [labels.columnMenu(TITLE)],
  groupBy: (labels) => [labels.groupBy(TITLE)],
  stopGroupingBy: (labels) => [labels.stopGroupingBy(TITLE)],
  activeFilters: (labels, n) => [labels.activeFilters(n)],
  filterCount: (labels, n) => [labels.filterCount(n)],
  ignoredFilters: (labels, n) => [labels.ignoredFilters(n)],
  resultCount: (labels, n) => [labels.resultCount(n, n)],
  sortPosition: (labels, n) => [labels.sortPosition(n)],
  computedColumnProblem: (labels) => [labels.computedColumnProblem(TITLE)],
  formulaErrorText: (labels) => [
    labels.formulaErrorText("The formula divides by 0.", null),
  ],
  resizeColumn: (labels) => [labels.resizeColumn(TITLE)],
  columnResized: (labels, n) => [labels.columnResized(TITLE, n)],
  columnMoved: (labels, n) => [labels.columnMoved(TITLE, n, n)],
  columnMoveRejected: (labels) => [labels.columnMoveRejected(TITLE)],
  headerFilter: (labels) => [labels.headerFilter(TITLE)],
  headerFilterOperator: (labels) => [labels.headerFilterOperator(TITLE)],
  clearHeaderFilter: (labels) => [labels.clearHeaderFilter(TITLE)],
  rowMoved: (labels, n) => [labels.rowMoved(n, n)],
  moreValues: (labels, n) => [labels.moreValues(n)],
  editCell: (labels) => [labels.editCell(TITLE)],
  cellName: (labels, n) => [labels.cellName(TITLE, n)],
  movePanelColumn: (labels) => [labels.movePanelColumn(TITLE)],
  removeValue: (labels) => [labels.removeValue(TITLE)],
  pivotFieldMenu: (labels) => [labels.pivotFieldMenu(TITLE)],
  usePivotField: (labels) => [labels.usePivotField(TITLE)],
  pivotFunction: (labels) => [labels.pivotFunction(TITLE)],
  pivotFieldMoved: (labels, n) => [
    labels.pivotFieldMoved(TITLE, labels.pivotRows, n),
  ],
  pivotFieldRemoved: (labels) => [labels.pivotFieldRemoved(TITLE)],
};

const NUMBERS = [0, 1, 2, 5, 11, 100, 1234];

const PEOPLE = [
  { id: 1, name: "Ann" },
  { id: 2, name: "Ben" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

afterEach(cleanup);

describe("the texts of each language", () => {
  it.each(LANGUAGES)(
    "has each key of the English texts and no other in $language",
    ({ labels }) => {
      expect(listKeys(labels)).toEqual(listKeys(ENGLISH));
    },
  );

  it.each([{ language: "English", labels: ENGLISH }, ...LANGUAGES])(
    "holds a non-empty sortRows label in $language",
    ({ labels }) => {
      expect(typeof labels.sortRows).toBe("string");
      expect(labels.sortRows.trim().length).toBeGreaterThan(0);
    },
  );

  it.each(LANGUAGES)(
    "has no `undefined` or `NaN` in a text of a function in $language",
    ({ labels }) => {
      const broken = NUMBERS.flatMap((n) =>
        Object.entries(CALLS).flatMap(([key, call]) =>
          call(labels, n)
            .filter((text) => /undefined|NaN/.test(text))
            .map((text) => `${key} with ${n}: ${text}`),
        ),
      );

      expect(broken).toEqual([]);
    },
  );
});

describe("a table with the texts of a language", () => {
  it.each([
    { language: "Filipino", labels: filipino, dir: "ltr" },
    { language: "Arabic", labels: arabic, dir: "rtl" },
  ])(
    "shows the $language texts inside of dir=$dir",
    async ({ labels, dir }) => {
      const user = userEvent.setup();
      // T4.2: a single-page table shows the count-only footer, so pick a smaller option to test page texts.
      render(
        <div dir={dir}>
          <DataTable
            label="People"
            rows={PEOPLE}
            columns={COLUMNS}
            checkboxSelection
            pageSizeOptions={[1, 2]}
            initialState={{ pagination: { paginationModel: { pageSize: 2 } } }}
            localeText={labels}
          />
        </div>,
      );

      expect(
        screen.getByRole("button", { name: labels.nextPage }),
      ).toBeDefined();
      expect(
        screen.queryByRole("button", { name: SHELL_LABELS.nextPage }),
      ).toBeNull();
      expect(
        screen.getByRole("button", { name: labels.columnMenu("Name") }),
      ).toBeDefined();
      expect(
        screen.getByText(
          labels.displayedRows({
            from: 1,
            to: 2,
            count: 2,
            estimated: null,
          }),
        ),
      ).toBeDefined();

      const [first] = screen.getAllByRole("checkbox", {
        name: labels.selectRow,
      });
      if (first == null) throw new Error("No row has a checkbox.");
      await user.click(first);

      expect(
        screen.getByText(labels.selectedRows(1), { ignore: "[aria-live]" }),
      ).toBeDefined();
      // The table sets no direction of its own, so it takes the one of the page.
      expect(
        screen.getByRole("grid", { name: "People" }).closest("[dir]"),
      ).toHaveProperty("dir", dir);
    },
  );
});

describe("labels of removed controls", () => {
  // T5.3 (decision 24): closeSearch returned for the empty collapsed search.
  it.each([{ language: "English", labels: ENGLISH }, ...LANGUAGES])(
    "has no text for a panel close button or a resize handle in $language",
    ({ labels }) => {
      const keys = Object.keys(labels);

      for (const key of ["closePanel", "resizePanel"]) {
        expect(keys).not.toContain(key);
      }
    },
  );
});
