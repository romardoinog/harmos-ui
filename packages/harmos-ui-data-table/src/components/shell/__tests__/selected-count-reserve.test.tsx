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

function queryReservedSlot() {
  const footer = document.querySelector<HTMLElement>("[data-table-footer]");
  if (footer === null) return null;
  return footer.querySelector<HTMLElement>(".\\@max-\\[30rem\\]\\:h-5");
}

describe("reserved selected-count line in the footer", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["default click selection", {}],
    [
      "checkboxSelection with disableRowSelectionOnClick",
      { checkboxSelection: true, disableRowSelectionOnClick: true },
    ],
  ])(
    "mounts the empty selected-count element with @max-[30rem]:h-5 for %s",
    (_case, props) => {
      renderTable(props);

      const slot = queryReservedSlot();
      expect(slot).not.toBeNull();
      if (slot === null) return;

      expect(slot.textContent).toBe("");
      expect(slot.classList.contains("@max-[30rem]:h-5")).toBe(true);
      expect(slot.classList.contains("@max-[30rem]:basis-full")).toBe(true);
      expect(slot.classList.contains("@[30rem]:empty:hidden")).toBe(true);
    },
  );

  it("fills the reserved element when a row is selected", async () => {
    const { user } = renderTable();
    const slot = queryReservedSlot();
    expect(slot).not.toBeNull();
    expect(slot?.textContent).toBe("");

    await user.click(screen.getByRole("gridcell", { name: "Alice" }));

    expect(slot?.textContent).toBe(SHELL_LABELS.selectedRows(1));
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["rowSelection={false}", { rowSelection: false }],
    ["hideFooterSelectedRowCount", { hideFooterSelectedRowCount: true }],
    [
      "disableRowSelectionOnClick without checkboxes",
      { disableRowSelectionOnClick: true },
    ],
  ])("omits the reserved element with %s", (_case, props) => {
    renderTable(props);

    expect(queryReservedSlot()).toBeNull();
  });
});
