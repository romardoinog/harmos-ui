import { createRef, StrictMode } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HEADER_FIELD_ATTRIBUTE } from "../../../features/focus/utils/find-element";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type CellParams, type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; team: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry", team: "red", age: 10 },
  { id: 2, name: "apple", team: "red", age: 40 },
  { id: 3, name: "banana", team: "blue", age: 2 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", width: 100 },
  { field: "age", headerName: "Age", type: "number", width: 100 },
  { field: "team", headerName: "Team", width: 100 },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderTable(
  props: Partial<DataTableProps<Person>> = {},
  { dir = "ltr", isStrict = false } = {},
) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  const build = (next: Partial<DataTableProps<Person>>) => {
    const table = (
      <div dir={dir}>
        <DataTable<Person>
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          apiRef={apiRef}
          {...next}
        />
      </div>
    );
    return isStrict ? <StrictMode>{table}</StrictMode> : table;
  };
  const view = render(build(props));
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  const update = (next: Partial<DataTableProps<Person>>) =>
    view.rerender(build({ ...props, ...next }));
  return { api, user, update };
}

const header = (name: string) =>
  screen.getByRole("columnheader", { name: new RegExp(`^${name}\\b`) });

describe("column resize with Alt, Shift and an arrow", () => {
  function renderSpied(
    props: Partial<DataTableProps<Person>> = {},
    options: { dir?: string } = {},
  ) {
    const spies = {
      onColumnResize: vi.fn(),
      onColumnWidthChange: vi.fn(),
      onColumnOrderChange: vi.fn(),
    };
    return { ...renderTable({ ...spies, ...props }, options), ...spies };
  }

  it.each([
    { dir: "ltr", key: "ArrowRight", width: 110 },
    { dir: "ltr", key: "ArrowLeft", width: 90 },
    { dir: "rtl", key: "ArrowLeft", width: 110 },
    { dir: "rtl", key: "ArrowRight", width: 90 },
  ])(
    "makes a $dir column $width pixels wide with $key",
    async ({ dir, key, width }) => {
      const {
        api,
        user,
        onColumnResize,
        onColumnWidthChange,
        onColumnOrderChange,
      } = renderSpied({}, { dir });
      const published: Array<[string, unknown]> = [];
      for (const name of ["columnResize", "columnWidthChange"] as const) {
        api().subscribeEvent(name, (change) => {
          published.push([name, change]);
        });
      }
      act(() => api().setColumnHeaderFocus("age"));
      expect(header("Age").contains(document.activeElement)).toBe(true);

      await user.keyboard(`{Alt>}{Shift>}{${key}}{/Shift}{/Alt}`);

      const change = { field: "age", width };
      expect(api().getColumn("age")?.computedWidth).toBe(width);
      expect(published).toEqual([
        ["columnResize", change],
        ["columnWidthChange", change],
      ]);
      expect(onColumnResize).toHaveBeenCalledTimes(1);
      expect(onColumnResize).toHaveBeenCalledWith(change);
      expect(onColumnWidthChange).toHaveBeenCalledTimes(1);
      expect(onColumnWidthChange).toHaveBeenCalledWith(change);
      expect(onColumnOrderChange).not.toHaveBeenCalled();
      expect(header("Age").getAttribute("aria-colindex")).toBe("2");
    },
  );

  it("does nothing for a column with `resizable: false`", async () => {
    const {
      api,
      user,
      onColumnResize,
      onColumnWidthChange,
      onColumnOrderChange,
    } = renderSpied({
      columns: COLUMNS.map((column) =>
        column.field === "age" ? { ...column, resizable: false } : column,
      ),
    });
    act(() => api().setColumnHeaderFocus("age"));

    await user.keyboard("{Alt>}{Shift>}{ArrowRight}{ArrowLeft}{/Shift}{/Alt}");

    expect(api().getColumn("age")?.computedWidth).toBe(100);
    expect(onColumnResize).not.toHaveBeenCalled();
    expect(onColumnWidthChange).not.toHaveBeenCalled();
    expect(onColumnOrderChange).not.toHaveBeenCalled();
    expect(header("Age").getAttribute("aria-colindex")).toBe("2");
  });
});

describe("a list view column that is no column of the table", () => {
  function renderList() {
    const onCellClick = vi.fn<(params: CellParams<Person>) => void>();
    const table = renderTable({
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{`${row.name} of ${row.team}`}</span>,
      },
      onCellClick,
    });
    return { ...table, onCellClick };
  }

  it("publishes cellClick for a click on its cell", async () => {
    const { api, user, onCellClick } = renderList();
    const onEvent = vi.fn();
    api().subscribeEvent("cellClick", onEvent);

    await user.click(screen.getByText("apple of red"));

    expect(onCellClick).toHaveBeenCalledTimes(1);
    expect(onCellClick.mock.lastCall?.[0]).toMatchObject({
      id: 2,
      field: "summary",
    });
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it("reaches its cells with the arrow keys", async () => {
    const { user } = renderList();
    const focusedText = () => document.activeElement?.textContent;

    await user.click(screen.getByText("cherry of red"));
    await user.keyboard("{ArrowDown}");
    expect(focusedText()).toBe("apple of red");
    await user.keyboard("{ArrowDown}");
    expect(focusedText()).toBe("banana of blue");
    await user.keyboard("{ArrowUp}");

    expect(focusedText()).toBe("apple of red");
    expect(document.activeElement?.getAttribute("role")).toBe("gridcell");
  });
});

/** The default `rowHeight`. */
const ROW_HEIGHT = 44;
const SCREEN_HEIGHT = 600;

const MANY: ReadonlyArray<Person> = Array.from({ length: 100 }, (_, index) => ({
  id: index + 1,
  name: `row ${index + 1}`,
  team: "red",
  age: index,
}));

/** A `ResizeObserver` that never reports, because the DOM of the tests has no layout. */
class SilentObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function createRect(top: number, width: number, height: number): DOMRect {
  const box = {
    x: 0,
    y: top,
    width,
    height,
    top,
    bottom: top + height,
    left: 0,
    right: width,
  };
  return { ...box, toJSON: () => box };
}

/** Gives a table without height the sizes of a browser: as high as its rows, in a scrolled page. */
function stubScreen(pageScroll: number) {
  const total = MANY.length * ROW_HEIGHT;
  vi.stubGlobal("innerHeight", SCREEN_HEIGHT);
  vi.stubGlobal("ResizeObserver", SilentObserver);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(total);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() =>
    createRect(-pageScroll, 800, total),
  );
}

describe("PageDown in a table without height", () => {
  it.each([0, 40])(
    "moves by the rows on the screen from the row at %i",
    async (start) => {
      stubScreen(start * ROW_HEIGHT);
      const { user } = renderTable({ rows: MANY, pagination: false });
      await user.click(screen.getByText(`row ${start + 1}`));

      await user.keyboard("{PageDown}");

      const row = document.activeElement?.closest('[role="row"]');
      // The titles are the first row, and the numbers start at 1.
      const index = Number(row?.getAttribute("aria-rowindex")) - 2;
      // A screen of 600 pixels holds 13 rows of 44 pixels.
      expect(index - start).toBeGreaterThanOrEqual(11);
      expect(index - start).toBeLessThanOrEqual(14);
    },
  );
});

describe("autosizeOnMount", () => {
  /** Gives each cell a width, and counts how often the title gets measured. */
  function stubWidths() {
    const sizes = { cell: 300, titleMeasures: 0 };
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        let width = 0;
        if (this.hasAttribute(HEADER_FIELD_ATTRIBUTE)) {
          sizes.titleMeasures += 1;
          width = 100;
        } else if (this.getAttribute("role") === "gridcell") {
          width = sizes.cell;
        }
        return createRect(0, width, ROW_HEIGHT);
      },
    );
    return sizes;
  }

  it.each([
    { when: "with its rows", isLater: false, isStrict: false },
    { when: "with its rows in StrictMode", isLater: false, isStrict: true },
    { when: "with later rows", isLater: true, isStrict: false },
    { when: "with later rows in StrictMode", isLater: true, isStrict: true },
  ])("runs once for a table $when", async ({ isLater, isStrict }) => {
    const sizes = stubWidths();
    const { api, update } = renderTable(
      {
        autosizeOnMount: true,
        columns: [{ field: "name", headerName: "Name", width: 120 }],
        rows: isLater ? [] : PEOPLE,
      },
      { isStrict },
    );
    if (isLater) update({ rows: PEOPLE });
    await waitFor(() =>
      expect(api().getColumn("name")?.computedWidth).toBe(300),
    );

    sizes.cell = 500;
    update({ rows: [...PEOPLE] });

    expect(api().getColumn("name")?.computedWidth).toBe(300);
    expect(sizes.titleMeasures).toBe(1);
  });
});

describe("the title of the grouping column", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    [
      "tree data",
      { treeData: true, getTreeDataPath: (row) => [row.team, row.name] },
    ],
    ["two grouping fields", { rowGroupingModel: ["team", "age"] }],
  ])("follows localeText.groupColumn with %s", (_case, props) => {
    renderTable({ ...props, localeText: { groupColumn: "Ordner" } });

    expect(header("Ordner")).toBeDefined();
  });
});
