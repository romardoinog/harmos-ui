import { createRef } from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { type FilterItem } from "../../../features/filtering/types";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Person = { id: number; name: string; age: number };

const ROWS: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", age: 10 },
  { id: 2, name: "apple", age: 33 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderTable(
  items: ReadonlyArray<FilterItem>,
  props: Partial<DataTableProps<Person>> = {},
) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      rows={ROWS}
      columns={COLUMNS}
      apiRef={apiRef}
      initialState={{ filter: { filterModel: { items } } }}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("the table gave no api");
    return apiRef.current;
  };
  return { user, api };
}

const filterCell = () =>
  screen.getByRole("columnheader", {
    name: HEADER_LABELS.headerFilter("Name"),
  });

const filterField = () =>
  screen.getByRole("textbox", { name: HEADER_LABELS.headerFilter("Name") });

const clearName = HEADER_LABELS.clearHeaderFilter("Name");

describe("the clear button of a header filter", () => {
  it("moves the focus to the field of its filter", async () => {
    const { user } = renderTable(
      [{ field: "name", operator: "contains", value: "an" }],
      { headerFilters: true },
    );

    await user.click(screen.getByRole("button", { name: clearName }));

    expect(screen.queryByRole("button", { name: clearName })).toBeNull();
    expect(document.activeElement).toBe(filterField());
  });

  it("moves the focus to the filter cell if the operator has no field", async () => {
    const { user } = renderTable([{ field: "name", operator: "isNotEmpty" }], {
      headerFilters: true,
    });
    expect(
      screen.queryByRole("textbox", {
        name: HEADER_LABELS.headerFilter("Name"),
      }),
    ).toBeNull();

    await user.click(screen.getByRole("button", { name: clearName }));

    expect(document.activeElement).toBe(filterCell());
  });
});

const BADGED: Partial<DataTableProps<Person>> = {
  initialState: {
    computedColumns: {
      model: [
        {
          field: "double",
          headerName: "Double",
          formula: "=age * 2",
          type: "number",
        },
        {
          field: "copy",
          headerName: "Copied",
          formula: "=name",
          type: "string",
        },
      ],
    },
    filter: {
      filterModel: {
        items: [
          { id: 1, field: "double", operator: ">", value: 0 },
          { id: 2, field: "copy", operator: "contains", value: "e" },
        ],
      },
    },
  },
};

/** Returns the badges of a title, and whether each of them stands before the text in the DOM. */
function badgesBeforeTitle(title: string) {
  const header = screen.getByRole("columnheader", {
    name: new RegExp(`^${title}\\b`),
  });
  const text = within(header).getByText(title);
  const badges = [
    within(header).getByRole("img", {
      name: HEADER_LABELS.computedColumnMark,
    }),
    within(header).getByRole("button", {
      name: HEADER_LABELS.activeFilters(1),
    }),
  ];
  return badges.map(
    (badge) =>
      (badge.compareDocumentPosition(text) &
        Node.DOCUMENT_POSITION_FOLLOWING) !==
      0,
  );
}

describe("the badges of a title", () => {
  it.each<[string, string, Partial<DataTableProps<Person>>, boolean]>([
    ["before the text of an end-aligned column", "Double", {}, true],
    ["after the text of a start-aligned column", "Copied", {}, false],
    [
      "after the text of an end-aligned column in cards",
      "Double",
      { layout: "cards" },
      false,
    ],
  ])("come %s", (_case, title, props, isBefore) => {
    renderTable([], { ...BADGED, ...props });

    expect(badgesBeforeTitle(title)).toEqual([isBefore, isBefore]);
  });
});

const tabStops = () =>
  [
    ...filterCell().querySelectorAll<HTMLElement>(
      "input, textarea, select, button, [role=combobox], a[href]",
    ),
  ].map((control) => control.tabIndex);

describe("the controls of a header filter", () => {
  it("are no tab stops, also the ones that appear later", async () => {
    const { user, api } = renderTable([], { headerFilters: true });
    // The operator button and the field.
    expect(tabStops()).toEqual([-1, -1]);

    await user.type(filterField(), "an");
    await screen.findByRole("button", { name: clearName });
    expect(tabStops()).toEqual([-1, -1, -1]);

    act(() =>
      api().setFilterModel({
        items: [
          { field: "name", operator: "isAnyOf", value: ["apple", "cherry"] },
        ],
      }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", {
          name: PANELS_LABELS.removeValue("apple"),
        }),
      ).toBeDefined(),
    );
    const stops = tabStops();
    expect(stops.length).toBeGreaterThanOrEqual(5);
    expect(stops.filter((tabIndex) => tabIndex !== -1)).toEqual([]);
  });
});

describe("a header filter with several values", () => {
  it("shows their number, hidden from screen readers, and keeps their list", () => {
    renderTable(
      [{ field: "name", operator: "isAnyOf", value: ["apple", "cherry"] }],
      { headerFilters: true },
    );
    const cell = within(filterCell());

    const count = cell.getByText(SHELL_LABELS.formatNumber(2));
    const items = within(cell.getByRole("list")).getAllByRole("listitem");

    expect(count.getAttribute("aria-hidden")).toBe("true");
    expect(items.map((item) => item.textContent)).toEqual(["apple", "cherry"]);
  });
});
