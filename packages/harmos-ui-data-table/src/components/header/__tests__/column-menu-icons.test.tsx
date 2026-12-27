import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { type ComputedColumn } from "../../../features/computed-columns/types";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

const DOUBLE: ComputedColumn = {
  field: "double",
  headerName: "Double",
  formula: "=age * 2",
  type: "number",
};

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="table"
      {...props}
    />,
  );
  return { user };
}

const menuButton = (title: string) =>
  screen.getByRole("button", { name: HEADER_LABELS.columnMenu(title) });

async function openMenu(title: string, props: Partial<DataTableProps<Person>>) {
  const { user } = renderTable(props);
  await user.click(menuButton(title));
  return within(await screen.findByRole("menu"));
}

const countIcons = (item: HTMLElement) =>
  item.querySelectorAll('svg[aria-hidden="true"]').length;

describe("icons of the column menu", () => {
  it.each<{
    state: string;
    title: string;
    props: Partial<DataTableProps<Person>>;
    items: ReadonlyArray<string>;
  }>([
    {
      state: "a column without sort and pin",
      title: "Age",
      props: {},
      items: [
        HEADER_LABELS.sortAscending,
        HEADER_LABELS.sortDescending,
        HEADER_LABELS.pinToStart,
        HEADER_LABELS.pinToEnd,
        HEADER_LABELS.filterColumn,
        HEADER_LABELS.aggregation,
        HEADER_LABELS.groupBy("Age"),
        HEADER_LABELS.addComputedColumn,
        HEADER_LABELS.autosizeColumn,
        HEADER_LABELS.hideColumn,
        HEADER_LABELS.manageColumns,
      ],
    },
    {
      state: "a sorted column pinned at the start",
      title: "Age",
      props: {
        initialState: {
          sorting: { sortModel: [{ field: "age", sort: "asc" }] },
          pinnedColumns: { start: ["age"] },
        },
      },
      items: [
        HEADER_LABELS.sortDescending,
        HEADER_LABELS.unsort,
        HEADER_LABELS.pinToEnd,
        HEADER_LABELS.unpin,
        HEADER_LABELS.filterColumn,
        HEADER_LABELS.aggregation,
        HEADER_LABELS.groupBy("Age"),
        HEADER_LABELS.addComputedColumn,
        HEADER_LABELS.autosizeColumn,
        HEADER_LABELS.hideColumn,
        HEADER_LABELS.manageColumns,
      ],
    },
    {
      state: "a computed column",
      title: "Double",
      props: { initialState: { computedColumns: { model: [DOUBLE] } } },
      items: [
        HEADER_LABELS.sortAscending,
        HEADER_LABELS.sortDescending,
        HEADER_LABELS.pinToStart,
        HEADER_LABELS.pinToEnd,
        HEADER_LABELS.filterColumn,
        HEADER_LABELS.aggregation,
        HEADER_LABELS.groupBy("Double"),
        HEADER_LABELS.addComputedColumn,
        HEADER_LABELS.editComputedColumn,
        HEADER_LABELS.deleteComputedColumn,
        HEADER_LABELS.autosizeColumn,
        HEADER_LABELS.hideColumn,
        HEADER_LABELS.manageColumns,
      ],
    },
  ])(
    "gives every action of $state an icon and keeps its name",
    async ({ title, props, items }) => {
      const menu = await openMenu(title, props);

      for (const name of items) {
        const item = menu.getByRole("menuitem", { name });
        expect(countIcons(item), name).toBeGreaterThan(0);
      }
      expect(menu.getAllByRole("menuitem")).toHaveLength(items.length);
    },
  );

  it("gives the choice of an aggregation its icon beside the arrow", async () => {
    const menu = await openMenu("Age", {});

    const item = menu.getByRole("menuitem", {
      name: HEADER_LABELS.aggregation,
    });

    expect(countIcons(item)).toBe(2);
  });

  it("gives the action that stops a grouping an icon", async () => {
    const menu = await openMenu("Name", {
      initialState: {
        rowGrouping: { model: ["name"] },
        // Only the column of the groups then has the title of the grouped one.
        columns: { columnVisibilityModel: { name: false } },
      },
    });

    expect(
      menu.getByRole("menuitem", {
        name: HEADER_LABELS.stopGroupingBy("Name"),
      }),
    ).toBeDefined();
    for (const item of menu.getAllByRole("menuitem")) {
      expect(countIcons(item), item.textContent ?? "").toBeGreaterThan(0);
    }
  });
});
