import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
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

const HISTORY: Partial<DataTableProps<Person>> = {
  onUndo: () => {},
  onRedo: () => {},
};

const ACTIONS: Partial<DataTableProps<Person>> = {
  toolbarActions: <button type="button">Add person</button>,
};

/** The variant of a class that applies to a group only after a group that shows something. */
const AFTER_SHOWN_GROUP = "[:not(:empty)~&]:";

const EDGE_MARGIN = "-me-(--edge-shift)";

const WIDE = 900;
/** Narrower than a phone, so the actions of a table stand under the search. */
const NARROW = 320;

afterEach(cleanup);

function setViewportWidth(width: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport === null) throw new Error("no viewport");
  Object.defineProperty(viewport, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function renderTable(width: number, props: Partial<DataTableProps<Person>>) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      {...props}
    />,
  );
  setViewportWidth(width);
}

function getSearchRoot() {
  const root = document.querySelector<HTMLElement>("[data-toolbar-search]");
  if (root === null) throw new Error("no [data-toolbar-search]");
  return root;
}

function getSearchButtonBox() {
  const box = screen.getByRole("button", {
    name: PANELS_LABELS.search,
  }).parentElement;
  if (box === null) throw new Error("no box around the Search button");
  return box;
}

const listEndMargins = (element: HTMLElement) =>
  Array.from(element.classList).filter((name) => name.includes("-me-"));

describe("toolbar group divider", () => {
  it.each<[string, number, Partial<DataTableProps<Person>>, number]>([
    ["a wide table with every group", WIDE, HISTORY, 3],
    ["a wide table without undo and redo", WIDE, {}, 2],
    ["a wide table with actions", WIDE, { ...HISTORY, ...ACTIONS }, 3],
    ["a narrow table with every group", NARROW, HISTORY, 3],
    ["a narrow table with actions", NARROW, { ...HISTORY, ...ACTIONS }, 3],
  ])(
    "gives each button group the same rule for a line before it in %s",
    (_table, width, props, groupCount) => {
      renderTable(width, { layout: "table", ...props });

      const wrapper = screen
        .getByRole("toolbar")
        .querySelector<HTMLElement>("[data-toolbar-group]");
      if (wrapper === null) throw new Error("no [data-toolbar-group]");
      const groups = Array.from(wrapper.children);
      expect(groups).toHaveLength(groupCount);

      const classLists = groups.map((group) => group.getAttribute("class"));
      expect(new Set(classLists).size).toBe(1);
      for (const group of groups) {
        expect(
          Array.from(group.classList).some((name) =>
            name.startsWith(AFTER_SHOWN_GROUP),
          ),
        ).toBe(true);
      }
    },
  );

  it("draws no line if the table has actions and every built-in group is empty", () => {
    renderTable(WIDE, {
      layout: "table",
      ...ACTIONS,
      columns: [
        {
          field: "name",
          headerName: "Name",
          sortable: false,
          disableExport: true,
        },
      ],
      disableColumnSelector: true,
      disableColumnFilter: true,
      disablePivoting: true,
      disableComputedColumns: true,
      disableDensitySelector: true,
    });

    expect(screen.getByRole("button", { name: "Add person" })).toBeDefined();
    const wrapper = screen
      .getByRole("toolbar")
      .querySelector<HTMLElement>("[data-toolbar-group]");
    if (wrapper === null) throw new Error("no [data-toolbar-group]");
    const groups = Array.from(wrapper.children);
    expect(groups).toHaveLength(2);

    for (const group of groups) {
      expect(group.childElementCount).toBe(0);
      // The selector of the line rule: a group after a group that shows something.
      expect(group.matches(":not(:empty) ~ *")).toBe(false);
      // Every colour of the line depends on that selector.
      expect(
        Array.from(group.classList).filter(
          (name) =>
            name.includes("bg-line") && !name.startsWith(AFTER_SHOWN_GROUP),
        ),
      ).toEqual([]);
    }
  });
});

describe("toolbar search end margin", () => {
  it.each<[string, number, Partial<DataTableProps<Person>>]>([
    ["a wide table", WIDE, { layout: "table" }],
    ["a wide table with actions", WIDE, { layout: "table", ...ACTIONS }],
    ["a narrow table", NARROW, { layout: "table" }],
    ["a narrow table with actions", NARROW, { layout: "table", ...ACTIONS }],
    ["wide cards", WIDE, { layout: "cards" }],
    ["wide cards with actions", WIDE, { layout: "cards", ...ACTIONS }],
    ["narrow cards", NARROW, { layout: "cards" }],
    ["narrow cards with actions", NARROW, { layout: "cards", ...ACTIONS }],
  ])(
    "keeps the edge margin on the closed button and drops it from the open field in %s",
    async (_table, width, props) => {
      renderTable(width, props);
      const user = userEvent.setup();
      const root = getSearchRoot();
      expect(root.getAttribute("data-toolbar-search")).toBe("closed");
      expect(getSearchButtonBox().classList.contains(EDGE_MARGIN)).toBe(true);

      await user.click(
        screen.getByRole("button", { name: PANELS_LABELS.search }),
      );

      expect(root.getAttribute("data-toolbar-search")).toBe("open");
      expect(listEndMargins(root)).toEqual([]);

      // Escape in the empty field closes the search.
      await user.keyboard("{Escape}");

      expect(root.getAttribute("data-toolbar-search")).toBe("closed");
      expect(getSearchButtonBox().classList.contains(EDGE_MARGIN)).toBe(true);
    },
  );

  it.each<[string, number]>([
    ["wide cards", WIDE],
    ["narrow cards", NARROW],
  ])(
    "takes the start margin from the More button after an open field in %s",
    async (_table, width) => {
      renderTable(width, { layout: "cards" });
      const user = userEvent.setup();

      await user.click(
        screen.getByRole("button", { name: PANELS_LABELS.search }),
      );

      const root = getSearchRoot();
      expect(root.getAttribute("data-toolbar-search")).toBe("open");
      const more = screen.getByRole("button", {
        name: ROWS_LABELS.moreActions,
      });
      // The class selects the button only if it is the element directly after the search.
      expect(more.previousElementSibling).toBe(root);
      expect(
        more.classList.contains("[[data-toolbar-search=open]+&]:ms-0"),
      ).toBe(true);
    },
  );
});
