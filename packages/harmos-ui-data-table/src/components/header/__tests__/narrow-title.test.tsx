import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = {
  id: number;
  name: string;
  city: string;
  age: number;
};

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", city: "Oslo", age: 30 },
  { id: 2, name: "Bob", city: "Lima", age: 25 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", width: 127 },
  { field: "city", headerName: "City", headerAlign: "center", width: 127 },
  { field: "age", headerName: "Age", type: "number", width: 128 },
];

const NARROW_TITLE_CLASSES = [
  "not-[[style*=--has-menu]]:has-[>[data-narrow]]:[--idle-arrow:none]",
  "not-[[style*=--has-menu]]:has-[>[data-narrow]]:not-data-[align=start]:not-first:[--cell-start:min(var(--cell-padding),--spacing(3))]",
  "not-[[style*=--has-menu]]:has-[>[data-narrow]]:not-data-[align=end]:not-last:[--cell-end:min(var(--cell-padding),--spacing(3))]",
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

const getTitle = (name: string) =>
  screen.getByRole("columnheader", { name: new RegExp(`^${name}\\b`) });

function getTitleContent(name: string) {
  const content = getTitle(name).firstElementChild;
  if (content === null) throw new Error(`no title content for ${name}`);
  return content;
}

describe("narrow column titles", () => {
  it("marks title content with data-narrow below 128 px and leaves 128 px unmarked", () => {
    renderTable();

    expect(getTitleContent("Name").hasAttribute("data-narrow")).toBe(true);
    expect(getTitleContent("City").hasAttribute("data-narrow")).toBe(true);
    expect(getTitleContent("Age").hasAttribute("data-narrow")).toBe(false);
  });

  it.each(NARROW_TITLE_CLASSES)(
    "puts the narrow-title style %s on each title cell",
    (className) => {
      renderTable();

      for (const title of ["Name", "City", "Age"]) {
        expect(getTitle(title).classList.contains(className)).toBe(true);
      }
    },
  );

  it("drops start menu padding on hover for a narrow centered title only", () => {
    renderTable();
    const className =
      "pointer-fine:[:not([style*=--has-menu])>&[data-narrow]]:ps-0";

    expect(getTitleContent("City").classList.contains(className)).toBe(true);
    expect(getTitleContent("Name").classList.contains(className)).toBe(false);
    expect(getTitleContent("Age").classList.contains(className)).toBe(false);
  });
});

describe("sort rank badge in multi-column sort", () => {
  it.each([
    {
      label: "start and end alignments",
      sortModel: [
        { field: "name", sort: "asc" as const },
        { field: "age", sort: "desc" as const },
      ],
      expected: [
        {
          title: "Name",
          rank: 1,
          shift: "[:has(:focus-visible)+&]:start-1",
        },
        {
          title: "Age",
          rank: 2,
          shift: "[:has(:focus-visible)+&]:end-1",
        },
      ],
    },
    {
      label: "center and end alignments",
      sortModel: [
        { field: "city", sort: "asc" as const },
        { field: "age", sort: "asc" as const },
      ],
      expected: [
        {
          title: "City",
          rank: 1,
          shift: "[:has(:focus-visible)+&]:start-1",
        },
        {
          title: "Age",
          rank: 2,
          shift: "[:has(:focus-visible)+&]:end-1",
        },
      ],
    },
  ])(
    "shows each rank with its hidden label and alignment shift for $label",
    ({ sortModel, expected }) => {
      renderTable({ initialState: { sorting: { sortModel } } });

      for (const { title, rank, shift } of expected) {
        const hidden = within(getTitle(title)).getByText(
          HEADER_LABELS.sortPosition(rank),
        );
        const badge = hidden.parentElement;
        if (badge === null) throw new Error(`no rank badge for ${title}`);

        expect(hidden.classList.contains("sr-only")).toBe(true);
        expect(badge.classList.contains(shift)).toBe(true);
      }
    },
  );
});

function getSortIcon(title: string) {
  const button = within(getTitle(title)).getByRole("button", { name: title });
  const icon = button.querySelector("svg");
  if (icon === null) throw new Error(`no sort icon for ${title}`);
  return icon;
}

describe("idle sort arrow opacity", () => {
  it("uses 25% opacity on hover and focus-visible for an unsorted sortable title", () => {
    renderTable();

    for (const title of ["Name", "City", "Age"]) {
      const icon = getSortIcon(title);

      expect(icon.classList.contains("group-hover/sort:opacity-25")).toBe(true);
      expect(
        icon.classList.contains("group-focus-visible/sort:opacity-25"),
      ).toBe(true);
    }
  });

  it.each(["asc", "desc"] as const)(
    "drops the 25% opacity classes on a %s sorted title",
    (sort) => {
      renderTable({
        initialState: { sorting: { sortModel: [{ field: "name", sort }] } },
      });

      const sortedIcon = getSortIcon("Name");
      const idleIcon = getSortIcon("Age");

      expect(sortedIcon.classList.contains("group-hover/sort:opacity-25")).toBe(
        false,
      );
      expect(
        sortedIcon.classList.contains("group-focus-visible/sort:opacity-25"),
      ).toBe(false);
      expect(idleIcon.classList.contains("group-hover/sort:opacity-25")).toBe(
        true,
      );
      expect(
        idleIcon.classList.contains("group-focus-visible/sort:opacity-25"),
      ).toBe(true);
    },
  );
});
