import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { type FilterItem } from "../../../features/filtering/types";
import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type DataTableInitialState } from "../../../types/state";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>>) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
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

const RULE: FilterItem = { id: 1, field: "name", operator: "contains" };

/** Longer than a test runs, so only a blur or the close of the panel can apply a text. */
const NEVER_MS = 60_000;

/** Short enough to wait for, and longer than the steps of a test take. */
const SOON_MS = 300;

const afterDelay = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, SOON_MS * 2)));

async function renderFilter(item: FilterItem, filterDebounceMs: number) {
  const table = renderTable({
    filterDebounceMs,
    initialState: {
      openPanel: "filters",
      filter: { filterModel: { items: [item] } },
    },
  });
  const field = () =>
    screen.getByRole("textbox", { name: PANELS_LABELS.filterValue });
  const values = () =>
    table
      .api()
      .getFilterModel()
      .items.map(({ value }) => value);
  // The panel loads its code at the first use.
  await screen.findByRole("textbox", { name: PANELS_LABELS.filterValue });
  return { ...table, field, values };
}

describe("tools-9: a filter text that still waits for its delay", () => {
  it("is applied when the field loses the focus", async () => {
    const { user, field, values } = await renderFilter(RULE, NEVER_MS);
    await user.type(field(), "alice");

    await user.tab();

    await waitFor(() => expect(values()).toEqual(["alice"]));
  });

  it.each(["Escape", "hidePanel"])(
    "is applied when the panel closes with %s",
    async (way) => {
      const { api, user, field, values } = await renderFilter(RULE, NEVER_MS);
      await user.type(field(), "alice");

      if (way === "Escape") await user.keyboard("{Escape}");
      else act(() => api().hidePanel());

      expect(api().getState().openPanel).toBeNull();
      await waitFor(() => expect(values()).toEqual(["alice"]));
    },
  );

  it("does not bring a rule back after Remove all", async () => {
    const { api, user, field } = await renderFilter(
      { ...RULE, value: "x" },
      SOON_MS,
    );
    await user.type(field(), "y");

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.removeAllFilters }),
    );
    await afterDelay();

    expect(api().getFilterModel().items).toEqual([]);
    expect(field()).toHaveProperty("value", "");
  });

  it.each<[string, ReadonlyArray<FilterItem>, Array<unknown>]>([
    ["removes the rule", [], []],
    ["sets another value", [{ ...RULE, value: "bob" }], ["bob"]],
  ])("is dropped when the app %s", async (_case, items, expected) => {
    const { api, user, field, values } = await renderFilter(
      { ...RULE, value: "x" },
      SOON_MS,
    );
    await user.type(field(), "y");

    act(() => api().setFilterModel({ items }));
    await afterDelay();

    expect(values()).toEqual(expected);
  });
});

describe("Reset of the columns with a saved initialState", () => {
  const TWO_COLUMNS = [
    { field: "name", headerName: "Name" },
    { field: "id", headerName: "Number" },
  ];
  const queryName = () =>
    screen.queryByRole("columnheader", { name: /^Name/, hidden: true });

  it.each([
    { name: "a damaged order", columns: '{"orderedFields":5}' },
    { name: "a good order", columns: '{"orderedFields":["id","name"]}' },
  ])("shows a hidden column again with $name", async ({ columns }) => {
    const initialState: DataTableInitialState = {
      openPanel: "columns",
      columns: JSON.parse(columns),
    };
    const { user } = renderTable({ columns: TWO_COLUMNS, initialState });
    await screen.findByRole("dialog", { name: PANELS_LABELS.columns });
    await user.click(
      screen.queryByRole("checkbox", { name: "Name" }) ??
        screen.getByRole("switch", { name: "Name" }),
    );
    expect(queryName()).toBeNull();

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.resetColumns }),
    );

    expect(queryName()).not.toBeNull();
  });
});
