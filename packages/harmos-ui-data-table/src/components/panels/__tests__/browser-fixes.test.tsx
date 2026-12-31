import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string };

const ROWS: ReadonlyArray<Person> = [{ id: 1, name: "Ann" }];

const NAME: DataTableColumn<Person> = { field: "name", headerName: "Name" };

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      rows={ROWS}
      columns={[NAME]}
      showToolbar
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

const BUTTONS = {
  columns: PANELS_LABELS.columns,
  filters: new RegExp(`^${PANELS_LABELS.filters}`),
  pivot: PANELS_LABELS.pivot,
  export: PANELS_LABELS.export,
};

type ButtonName = keyof typeof BUTTONS;

const queryButton = (name: ButtonName) =>
  screen.queryByRole("button", { name: BUTTONS[name] });

const shownButtons = () =>
  (["columns", "filters", "pivot", "export"] as const).filter(
    (name) => queryButton(name) != null,
  );

/** The one column of a table where a person cannot use one of the four buttons. */
const LIMITS: Readonly<Record<ButtonName, Partial<DataTableProps<Person>>>> = {
  columns: {
    columns: [{ ...NAME, hideable: false }],
    disableColumnReorder: true,
  },
  filters: { columns: [{ ...NAME, filterable: false }] },
  pivot: { columns: [{ ...NAME, pivotable: false }] },
  export: { columns: [{ ...NAME, disableExport: true }] },
};

function OwnPanel() {
  return <p>Own panel</p>;
}

describe("toolbar buttons without anything to do", () => {
  it("are all there for a normal column", () => {
    renderTable();

    expect(shownButtons()).toEqual(["columns", "filters", "pivot", "export"]);
  });

  it.each(["columns", "filters", "pivot", "export"] as const)(
    "leave out the %s button",
    (name) => {
      renderTable(LIMITS[name]);

      expect(queryButton(name)).toBeNull();
      expect(shownButtons()).toHaveLength(3);
    },
  );

  it.each([
    { name: "columns", slot: "columnsPanel" },
    { name: "filters", slot: "filterPanel" },
    { name: "pivot", slot: "pivotPanel" },
  ] as const)("keep the $name button for an own $slot", ({ name, slot }) => {
    renderTable({ ...LIMITS[name], slots: { [slot]: OwnPanel } });

    expect(queryButton(name)).not.toBeNull();
  });

  it("keep the filters button for a rule of the model", () => {
    renderTable({
      ...LIMITS.filters,
      initialState: {
        filter: {
          filterModel: {
            items: [{ field: "name", operator: "contains", value: "A" }],
          },
        },
      },
    });

    expect(queryButton("filters")).not.toBeNull();
  });
});

describe("the button for a computed column", () => {
  it("goes away while a pivot is active and comes back", () => {
    const { api } = renderTable();
    const query = () =>
      screen.queryByRole("button", { name: HEADER_LABELS.addComputedColumn });
    expect(query()).not.toBeNull();

    act(() => api().setPivotActive(true));
    expect(query()).toBeNull();

    act(() => api().setPivotActive(false));
    expect(query()).not.toBeNull();
  });
});

describe("undo and redo in the toolbar", () => {
  it.each<[string, Partial<DataTableProps<Person>>, number]>([
    ["without an editable column", {}, 0],
    ["with onUndo", { onUndo: () => {} }, 1],
    ["with onRedo", { onRedo: () => {} }, 1],
  ])("show %s", (_case, props, count) => {
    renderTable(props);

    for (const name of [PANELS_LABELS.undo, PANELS_LABELS.redo]) {
      expect(screen.queryAllByRole("button", { name })).toHaveLength(count);
    }
  });
});

describe("the remove button of a filter rule", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["the empty rule", { initialState: { openPanel: "filters" } }],
    [
      "a rule of a column that a person cannot filter",
      {
        ...LIMITS.filters,
        initialState: {
          openPanel: "filters",
          filter: {
            filterModel: {
              items: [{ field: "name", operator: "contains", value: "A" }],
            },
          },
        },
      },
    ],
  ])("is there but disabled for %s", async (_case, props) => {
    renderTable(props);

    const remove = await screen.findByRole("button", {
      name: PANELS_LABELS.removeFilter,
    });

    expect(remove.hasAttribute("disabled")).toBe(true);
  });
});

describe("the scroll area of a panel", () => {
  it("holds the search of the columns, without a title above it", async () => {
    renderTable({ initialState: { openPanel: "columns" } });
    const panel = within(
      await screen.findByRole("dialog", { name: PANELS_LABELS.columns }),
    );

    const search = panel.getByLabelText(PANELS_LABELS.searchColumns);

    expect(search.closest(".overflow-y-auto")).not.toBeNull();
    expect(
      panel.queryByText(PANELS_LABELS.columns, {
        selector: "span:not(.sr-only)",
      }),
    ).toBeNull();
  });
});

describe("columns that nobody can hide or move", () => {
  const FIXED = LIMITS.columns;

  it("offer no 'Manage columns' in the column menu", async () => {
    const { user } = renderTable(FIXED);

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.columnMenu("Name") }),
    );
    await screen.findByRole("menu");

    expect(
      screen.queryByRole("menuitem", { name: HEADER_LABELS.manageColumns }),
    ).toBeNull();
  });

  it("offer no 'Show columns' button while all of them are hidden", () => {
    renderTable({ ...FIXED, columnVisibilityModel: { name: false } });

    // The live region repeats the text, so the query for the shown text skips it.
    const shown = { ignore: "[aria-live]" };
    expect(screen.getByText(ROWS_LABELS.noColumns, shown)).toBeDefined();
    expect(
      screen.queryByRole("button", { name: ROWS_LABELS.showColumns }),
    ).toBeNull();
  });
});
