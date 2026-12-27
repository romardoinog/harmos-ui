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
  it.each(TITLES)("is in the row of the title %s, not on a layer", (title) => {
    renderTable();

    const layered = getClasses(getBox(title)).filter((name) =>
      name.split(":").includes("absolute"),
    );

    expect(layered).toEqual([]);
  });

  it.each(TITLES)(
    "takes no width while it is hidden in the title %s",
    (title) => {
      renderTable();

      const { classList } = getBox(title);

      expect(
        classList.contains(
          "pointer-fine:w-[calc(var(--has-menu)*--spacing(6))]",
        ),
      ).toBe(true);
      expect(classList.contains("pointer-fine:opacity-(--has-menu)")).toBe(
        true,
      );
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

  it("stands first only in a title aligned at the end", () => {
    renderTable();

    const isFirst = TITLES.map((title) =>
      getBox(title).classList.contains("order-first"),
    );

    expect(isFirst).toEqual([false, false, true]);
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
