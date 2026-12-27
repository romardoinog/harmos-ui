import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 25 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="table"
      {...props}
    />,
  );
}

function getHead() {
  const head = screen
    .getAllByRole("rowgroup")
    .find((group) => group.querySelector('[role="columnheader"]') !== null);
  if (head === undefined) throw new Error("no head rowgroup");
  return head;
}

describe("header bottom line", () => {
  it("sets --head-line to the default border width and 2px on the last head row", () => {
    renderTable();

    const { classList } = getHead();

    expect(
      classList.contains("[--head-line:var(--default-border-width)]"),
    ).toBe(true);
    expect(classList.contains("[&>:last-child]:[--head-line:2px]")).toBe(true);
  });

  it("gives each title cell border-b-(length:--head-line) and no plain border-b", () => {
    renderTable();

    const titles = screen.getAllByRole("columnheader");

    expect(titles.length).toBeGreaterThan(0);
    for (const { classList } of titles) {
      expect(classList.contains("border-b-(length:--head-line)")).toBe(true);
      expect(classList.contains("border-b")).toBe(false);
    }
  });

  it("gives each header filter cell border-b-(length:--head-line) and no plain border-b", () => {
    renderTable({ headerFilters: true });

    const filters = document.querySelectorAll<HTMLElement>(
      '[role="columnheader"][data-header-filter]',
    );

    expect(filters.length).toBe(COLUMNS.length);
    for (const { classList } of filters) {
      expect(classList.contains("border-b-(length:--head-line)")).toBe(true);
      expect(classList.contains("border-b")).toBe(false);
    }
  });

  it("gives an empty place in a column group row border-b-0", () => {
    renderTable({
      columnGroupingModel: [
        {
          groupId: "person",
          headerName: "Person",
          children: [{ field: "name" }],
        },
      ],
    });

    const emptyPlaces = document.querySelectorAll<HTMLElement>(
      '[role="row"][aria-rowindex="1"] [role="presentation"]',
    );

    expect(emptyPlaces.length).toBeGreaterThan(0);
    for (const { classList } of emptyPlaces) {
      expect(classList.contains("border-b-0")).toBe(true);
    }
  });

  it("keeps the default header height at 44 px", () => {
    renderTable({ showToolbar: true });

    const titleRow = document.querySelector<HTMLElement>(
      '[role="row"][aria-rowindex="1"]',
    );
    if (titleRow === null) throw new Error("no title row");

    expect(titleRow.style.height).toBe("44px");
  });
});
