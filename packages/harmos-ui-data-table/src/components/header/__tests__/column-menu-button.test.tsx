import { createRef } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; city: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", city: "Oslo", age: 30 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "city", headerName: "City", headerAlign: "center" },
  { field: "age", headerName: "Age", type: "number" },
];

const TITLES = ["Name", "City", "Age"];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="table"
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api };
}

const getTitle = (name: string) =>
  screen.getByRole("columnheader", { name: new RegExp(`^${name}`) });

/** The box around the menu button of a column. */
function getBox(title: string) {
  const box = screen.getByRole("button", {
    name: HEADER_LABELS.columnMenu(title),
  }).parentElement;
  if (box === null) throw new Error(`no box for ${title}`);
  return box;
}

const getClasses = (element: Element) => Array.from(element.classList);

describe("place of the column menu button", () => {
  // T2.1: the menu button is anchored over the title padding so the text stays put.
  it.each(TITLES)("is layered over the title %s", (title) => {
    renderTable();

    expect(getBox(title).classList.contains("absolute")).toBe(true);
  });

  // T2.1: the button keeps its opacity rule and drops the width transition.
  it.each(TITLES)(
    "hides with opacity and no width transition in the title %s",
    (title) => {
      renderTable();

      const classes = getClasses(getBox(title));

      expect(
        classes.some((name) => name.includes("w-[calc(var(--has-menu)")),
      ).toBe(false);
      expect(classes).toContain("pointer-fine:opacity-(--has-menu)");
    },
  );

  it.each([
    "[--has-menu:0]",
    "hover:[--has-menu:1]",
    "focus-visible:[--has-menu:1]",
    "has-focus-visible:[--has-menu:1]",
    "has-aria-expanded:[--has-menu:1]",
  ])("is shown by the title cell, which has the class %s", (name) => {
    renderTable();

    for (const title of TITLES) {
      expect(getTitle(title).classList.contains(name)).toBe(true);
    }
  });

  it("does not show for a focus by itself, also on a sorted column", () => {
    renderTable({
      initialState: {
        sorting: { sortModel: [{ field: "name", sort: "asc" }] },
      },
    });

    const names = getClasses(getBox("Name")).filter((name) =>
      name.includes("focus-within"),
    );

    expect(names).toEqual([]);
  });

  // T2.1: the box is placed with end-1 or start-1 instead of order-first.
  it("sits at the end of a start or centered title and at the start of an end-aligned title", () => {
    renderTable();

    expect(getBox("Name").classList.contains("end-1")).toBe(true);
    expect(getBox("City").classList.contains("end-1")).toBe(true);
    expect(getBox("Age").classList.contains("start-1")).toBe(true);
    for (const title of TITLES) {
      expect(getBox(title).classList.contains("order-first")).toBe(false);
    }
  });

  it.each([
    {
      title: "Name",
      classes: [
        "pointer-fine:pe-[calc(var(--has-menu)*(--spacing(7)-var(--cell-end)))]",
        "pointer-coarse:pe-[calc(--spacing(10)-var(--cell-end))]",
      ],
    },
    {
      title: "City",
      classes: [
        "pointer-fine:px-[calc(var(--has-menu)*(--spacing(7)-var(--cell-end)))]",
        "pointer-fine:[:not([style*=--has-menu])>&[data-narrow]]:ps-0",
        "pointer-coarse:pe-[calc(--spacing(10)-var(--cell-end))]",
      ],
    },
    {
      title: "Age",
      classes: [
        "pointer-fine:ps-[calc(var(--has-menu)*(--spacing(7)-var(--cell-start)))]",
        "pointer-coarse:ps-[calc(--spacing(10)-var(--cell-start))]",
      ],
    },
  ])(
    "gives the title content of $title the menu space classes of its alignment",
    ({ title, classes }) => {
      renderTable();
      const content = getTitle(title).firstElementChild;
      if (content === null) throw new Error(`no title content for ${title}`);

      for (const className of classes) {
        expect(content.classList.contains(className)).toBe(true);
      }
    },
  );

  it("omits the menu space classes when the column menu is disabled", () => {
    renderTable({ disableColumnMenu: true });

    for (const title of TITLES) {
      const content = getTitle(title).firstElementChild;
      if (content === null) throw new Error(`no title content for ${title}`);

      const spaceClasses = getClasses(content).filter((name) =>
        name.includes("--spacing(7)-var(--cell-"),
      );
      expect(spaceClasses).toEqual([]);
    }
  });
});

describe("autosize of a column with a menu button", () => {
  it("measures the title with room for the button, and gives the style back", async () => {
    const { api } = renderTable();
    const title = getTitle("Name");
    const style = title.getAttribute("style");
    const measured: Array<string> = [];
    const measure = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        if (this === title) {
          measured.push(title.style.getPropertyValue("--has-menu"));
        }
        return measure.call(this);
      },
    );

    await act(() => api().autosizeColumns({ columns: ["name"] }));

    expect(measured).toEqual(["1"]);
    expect(title.getAttribute("style")).toBe(style);
  });
});
