import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      {...props}
    />,
  );
  return { user: userEvent.setup() };
}

function getFooter() {
  const footer = document.querySelector<HTMLElement>("[data-table-footer]");
  if (footer === null) throw new Error("no footer");
  return footer;
}

// D5: no reserved line is mounted for the selected count while nothing is selected.
describe("selected-count display in the footer", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["default click selection", {}],
    [
      "checkboxSelection with disableRowSelectionOnClick",
      { checkboxSelection: true, disableRowSelectionOnClick: true },
    ],
    [
      "cards layout with checkboxes",
      { layout: "cards", checkboxSelection: true },
    ],
  ])(
    "renders no reserved selected-count element when nothing is selected for %s",
    (_case, props) => {
      renderTable(props);

      const footer = getFooter();
      expect(footer.querySelector(".\\@max-\\[30rem\\]\\:h-5")).toBeNull();
      expect(
        screen.queryByText(/selected/i, { ignore: "[aria-live]" }),
      ).toBeNull();
    },
  );

  it("shows the selected count only after a row is selected", async () => {
    const { user } = renderTable();
    expect(
      screen.queryByText(SHELL_LABELS.selectedRows(1), {
        ignore: "[aria-live]",
      }),
    ).toBeNull();

    await user.click(screen.getByRole("gridcell", { name: "Alice" }));

    expect(
      screen.getByText(SHELL_LABELS.selectedRows(1), { ignore: "[aria-live]" }),
    ).toBeDefined();
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["rowSelection={false}", { rowSelection: false }],
    ["hideFooterSelectedRowCount", { hideFooterSelectedRowCount: true }],
    [
      "disableRowSelectionOnClick without checkboxes",
      { disableRowSelectionOnClick: true },
    ],
  ])("omits the selected count with %s", async (_case, props) => {
    const { user } = renderTable(props);
    await user.click(screen.getByRole("gridcell", { name: "Alice" }));

    expect(
      screen.queryByText(/selected/i, { ignore: "[aria-live]" }),
    ).toBeNull();
  });
});
