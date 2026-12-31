import { createRef } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Bob", age: 40 },
  { id: 2, name: "Alice", age: 30 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

afterEach(cleanup);

function renderCards(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="cards"
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user: userEvent.setup() };
}

describe("card mode sort menu", () => {
  it("shows one Sort button and no Sort and columns or per-title menu buttons", () => {
    renderCards();

    expect(
      screen.getAllByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.sortAndColumns }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.columnMenu("Name") }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.columnMenu("Age") }),
    ).toBeNull();
  });

  it("hides the Sort button when no column is sortable", () => {
    renderCards({
      columns: COLUMNS.map((column) => ({ ...column, sortable: false })),
    });

    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.sortRows }),
    ).toBeNull();
  });

  it("opens the lazy menu, keeps it open when choosing a column, closes it when choosing a direction, and shows sortedBy text", async () => {
    const { api, user } = renderCards();

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.sortRows }),
    );

    const nameChoice = await screen.findByRole("menuitemradio", {
      name: "Name",
    });
    expect(
      screen.queryByRole("menuitem", { name: HEADER_LABELS.manageColumns }),
    ).toBeNull();
    await user.click(nameChoice);

    expect(api().getSortModel()).toEqual([{ field: "name", sort: "asc" }]);
    expect(
      screen.getByText(SHELL_LABELS.sortedBy("Name", "asc"), {
        ignore: "[aria-live]",
      }),
    ).toBeDefined();

    // Choosing a column leaves the menu open so the user can pick the direction next.
    // T4: directions use MenuChoice (menuitemradio).
    const descItem = screen.getByRole("menuitemradio", {
      name: HEADER_LABELS.sortDescending,
    });
    await user.click(descItem);

    expect(api().getSortModel()).toEqual([{ field: "name", sort: "desc" }]);
    expect(
      screen.getByText(SHELL_LABELS.sortedBy("Name", "desc"), {
        ignore: "[aria-live]",
      }),
    ).toBeDefined();
    await waitFor(() =>
      expect(screen.queryByRole("menuitemradio", { name: "Name" })).toBeNull(),
    );
  });
});
