import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Delta" },
  { id: 2, name: "Alpha" },
  { id: 3, name: "Charlie" },
  { id: 4, name: "Bravo" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

const STRIPE_CLASS =
  "data-striped:[--rest-bg:color-mix(in_srgb,var(--color-ink)_2%,var(--color-card))]";

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="table"
      {...props}
    />,
  );
  return { user: userEvent.setup() };
}

/** Body rows sorted by their displayed aria-rowindex. */
function getRowsByType(type: "leaf" | "pinnedRow") {
  return Array.from(
    document.querySelectorAll<HTMLElement>(`[role="row"][data-type="${type}"]`),
  ).toSorted(
    (a, b) =>
      Number(a.getAttribute("aria-rowindex")) -
      Number(b.getAttribute("aria-rowindex")),
  );
}

describe("stripedRows", () => {
  it("marks rows at odd page indexes with data-striped and keeps stripes on odd indexes after a sort", async () => {
    const { user } = renderTable({ stripedRows: true });

    const beforeSort = getRowsByType("leaf");
    expect(beforeSort.map((row) => row.hasAttribute("data-striped"))).toEqual([
      false,
      true,
      false,
      true,
    ]);
    expect(beforeSort[0]?.classList.contains(STRIPE_CLASS)).toBe(true);

    await user.click(screen.getByRole("button", { name: "Name" }));

    const afterSort = getRowsByType("leaf");
    expect(afterSort.map((row) => row.getAttribute("data-row-id"))).toEqual([
      "2",
      "4",
      "3",
      "1",
    ]);
    expect(afterSort.map((row) => row.hasAttribute("data-striped"))).toEqual([
      false,
      true,
      false,
      true,
    ]);
  });

  it("marks no rows when stripedRows is off", () => {
    renderTable();

    const rows = getRowsByType("leaf");
    expect(rows.map((row) => row.hasAttribute("data-striped"))).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(rows[0]?.classList.contains(STRIPE_CLASS)).toBe(false);
  });

  it("marks no rows in card layout", () => {
    renderTable({ stripedRows: true, layout: "cards" });

    const rows = getRowsByType("leaf");
    expect(rows.map((row) => row.hasAttribute("data-striped"))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it("never marks pinned rows with data-striped", () => {
    renderTable({
      stripedRows: true,
      pinnedRows: {
        top: [
          { id: 10, name: "Top 1" },
          { id: 11, name: "Top 2" },
        ],
        bottom: [
          { id: 20, name: "Bottom 1" },
          { id: 21, name: "Bottom 2" },
        ],
      },
    });

    const pinned = getRowsByType("pinnedRow");
    expect(pinned).toHaveLength(4);
    expect(pinned.every((row) => !row.hasAttribute("data-striped"))).toBe(true);
  });

  it("keeps stripes in listView", () => {
    renderTable({
      stripedRows: true,
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{row.name}</span>,
      },
    });

    const rows = getRowsByType("leaf");
    expect(rows.map((row) => row.hasAttribute("data-striped"))).toEqual([
      false,
      true,
      false,
      true,
    ]);
  });
});
