import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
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
      layout="table"
      {...props}
    />,
  );
}

const getRow = (id: number) => {
  const row = document.querySelector<HTMLElement>(
    `[role="row"][data-row-id="${id}"]`,
  );
  if (row === null) throw new Error(`no row ${id}`);
  return row;
};

describe("clickable row cursor state", () => {
  it.each<[string, Partial<DataTableProps<Person>>, Array<boolean>]>([
    ["the default selection", {}, [true, true]],
    [
      "onRowClick with rowSelection disabled",
      { rowSelection: false, onRowClick: () => {} },
      [true, true],
    ],
    [
      "onRowClick with disableRowSelectionOnClick",
      { disableRowSelectionOnClick: true, onRowClick: () => {} },
      [true, true],
    ],
    [
      "rowSelection disabled without onRowClick",
      { rowSelection: false },
      [false, false],
    ],
    [
      "disableRowSelectionOnClick without onRowClick",
      { disableRowSelectionOnClick: true },
      [false, false],
    ],
    [
      "cellSelection without onRowClick",
      { cellSelection: true },
      [false, false],
    ],
    [
      "isRowSelectable rejecting row 2 without onRowClick",
      { isRowSelectable: ({ id }) => id !== 2 },
      [true, false],
    ],
    [
      "isRowSelectable rejecting row 2 with onRowClick",
      { isRowSelectable: ({ id }) => id !== 2, onRowClick: () => {} },
      [true, true],
    ],
  ])("sets data-clickable for %s", (_case, props, expected) => {
    renderTable(props);

    expect([
      getRow(1).hasAttribute("data-clickable"),
      getRow(2).hasAttribute("data-clickable"),
    ]).toEqual(expected);
    expect(getRow(1).classList.contains("data-clickable:cursor-pointer")).toBe(
      true,
    );
  });
});
