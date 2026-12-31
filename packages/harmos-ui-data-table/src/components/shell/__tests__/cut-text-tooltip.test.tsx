import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { GROUPING_FIELD } from "../../../features/tree/types";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = {
  id: number;
  name: string;
  city: string;
  isActive: boolean;
  tags: ReadonlyArray<string>;
  note: string;
  total: string | number;
};

const PEOPLE: ReadonlyArray<Person> = [
  {
    id: 1,
    name: "Alice",
    city: "Oslo",
    isActive: true,
    tags: ["red", "blue"],
    note: "A long note",
    total: "=1/0",
  },
  {
    id: 2,
    name: "Bob",
    city: "Rome",
    isActive: false,
    tags: ["red"],
    note: "Another note",
    total: 5,
  },
];

const NAME: DataTableColumn<Person> = { field: "name", headerName: "Name" };
const CITY: DataTableColumn<Person> = { field: "city", headerName: "City" };
const COLUMNS = [NAME, CITY];

const GROUP = {
  groupId: "person",
  headerName: "Person",
  children: [{ field: "name" }],
};

/** The rest of the mouse on a part before its tooltip shows, in milliseconds. */
const DELAY = 400;

beforeAll(async () => {
  await loadFormulaRuntime();
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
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

/** The first cell of a column. */
function getCell(field: string) {
  const cell = document.querySelector<HTMLElement>(
    `[role="gridcell"][data-cell-field="${field}"]`,
  );
  if (cell === null) throw new Error(`no cell of ${field}`);
  return cell;
}

const getTitle = (name: string) => screen.getByRole("columnheader", { name });

/** The marked text of a cell or a title. */
function getMark(part: HTMLElement) {
  const mark = part.querySelector<HTMLElement>("[data-cell-text]");
  if (mark === null) throw new Error("no [data-cell-text]");
  return mark;
}

const hasMark = (part: HTMLElement) =>
  part.querySelector("[data-cell-text]") !== null;

/** jsdom has no layout, so the test says how wide the content and the element are. */
function setWidths(element: Element, content: number, room: number) {
  Object.defineProperties(element, {
    scrollWidth: { configurable: true, get: () => content },
    clientWidth: { configurable: true, get: () => room },
  });
}

const cutOff = (element: Element) => setWidths(element, 200, 100);

function hover(part: HTMLElement, pointerType = "mouse") {
  fireEvent.pointerOver(part, { pointerType });
  fireEvent.pointerEnter(part, { pointerType });
  fireEvent.pointerMove(part, { pointerType });
  if (pointerType !== "mouse") return;
  fireEvent.mouseOver(part);
  fireEvent.mouseEnter(part);
  fireEvent.mouseMove(part);
}

function leave(part: HTMLElement, next: Element = document.body) {
  const options = { pointerType: "mouse", relatedTarget: next };
  fireEvent.pointerOut(part, options);
  fireEvent.pointerLeave(part, options);
  fireEvent.mouseOut(part, { relatedTarget: next });
  fireEvent.mouseLeave(part, { relatedTarget: next });
}

const wait = (time = DELAY) => act(() => vi.advanceTimersByTimeAsync(time));

const queryTooltips = () =>
  screen.queryAllByRole("tooltip").map((tooltip) => tooltip.textContent);

describe("mark of a text that the table draws", () => {
  it("is on the default text of a cell and on the title of a column", () => {
    renderTable();

    expect(getMark(getCell("name")).textContent).toBe("Alice");
    expect(getMark(getTitle("Name")).textContent).toBe("Name");
  });

  it("is on the title of a column group", () => {
    renderTable({ columnGroupingModel: [GROUP] });

    expect(getMark(getTitle("Person")).textContent).toBe("Person");
  });

  it("is on the name of a group in the grouping column", () => {
    renderTable({ initialState: { rowGrouping: { model: ["city"] } } });

    expect(getMark(getCell(GROUPING_FIELD)).textContent).toBe("Oslo");
  });

  it("is not on a cell with renderCell and not on a title with renderHeader", () => {
    renderTable({
      columns: [
        NAME,
        {
          ...CITY,
          renderCell: ({ row }) => <span>Town of {row.name}</span>,
          renderHeader: () => <span>Town</span>,
        },
      ],
    });

    expect(hasMark(getCell("name"))).toBe(true);
    expect(hasMark(getTitle("Name"))).toBe(true);
    expect(hasMark(getCell("city"))).toBe(false);
    expect(hasMark(getTitle("Town"))).toBe(false);
  });

  it("is not on a group title with renderHeaderGroup", () => {
    renderTable({
      columnGroupingModel: [
        GROUP,
        {
          groupId: "place",
          renderHeaderGroup: () => <span>Own place</span>,
          children: [{ field: "city" }],
        },
      ],
    });

    expect(hasMark(getTitle("Person"))).toBe(true);
    expect(hasMark(getTitle("Own place"))).toBe(false);
  });

  it("is not on a title or a group title with a description", () => {
    renderTable({
      columns: [NAME, { ...CITY, description: "Where they live" }],
      columnGroupingModel: [
        GROUP,
        {
          groupId: "place",
          headerName: "Place",
          description: "About the place",
          children: [{ field: "city" }],
        },
      ],
    });

    expect(hasMark(getTitle("Name"))).toBe(true);
    expect(hasMark(getTitle("Person"))).toBe(true);
    expect(hasMark(screen.getByRole("columnheader", { name: /^City/ }))).toBe(
      false,
    );
    expect(hasMark(screen.getByRole("columnheader", { name: /^Place/ }))).toBe(
      false,
    );
  });

  it("is not on the cells of the card layout", () => {
    renderTable();
    expect(hasMark(getCell("name"))).toBe(true);
    cleanup();

    renderTable({ layout: "cards" });

    for (const cell of screen.getAllByRole("gridcell")) {
      expect(hasMark(cell)).toBe(false);
    }
  });
});

describe("tooltip of a cut-off text", () => {
  it.each<{
    where: string;
    props: Partial<DataTableProps<Person>>;
    getPart: () => HTMLElement;
    text: string;
  }>([
    {
      where: "a cell",
      props: {},
      getPart: () => getCell("name"),
      text: "Alice",
    },
    {
      where: "a column title",
      props: {},
      getPart: () => getTitle("Name"),
      text: "Name",
    },
    {
      where: "a column group title",
      props: { columnGroupingModel: [GROUP] },
      getPart: () => getTitle("Person"),
      text: "Person",
    },
    {
      where: "the name of a group of rows",
      props: { initialState: { rowGrouping: { model: ["city"] } } },
      getPart: () => getCell(GROUPING_FIELD),
      text: "Oslo",
    },
  ])(
    "shows the whole text after the mouse rests on $where for 400 ms",
    async ({ props, getPart, text }) => {
      renderTable(props);
      const part = getPart();
      cutOff(getMark(part));

      // On the cell itself, and not on its text.
      hover(part);
      await wait(DELAY - 1);

      expect(queryTooltips()).toEqual([]);

      await wait(1);

      expect(queryTooltips()).toEqual([text]);
    },
  );

  it("does not show for a text that fits", async () => {
    renderTable();
    const cell = getCell("name");
    setWidths(getMark(cell), 100, 100);

    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual([]);

    leave(cell);
    cutOff(getMark(cell));
    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual(["Alice"]);
  });

  it("does not show for a finger", async () => {
    renderTable();
    const cell = getCell("name");
    cutOff(getMark(cell));

    hover(cell, "touch");
    await wait();

    expect(queryTooltips()).toEqual([]);

    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual(["Alice"]);
  });

  it.each<{ content: string; column: DataTableColumn<Person> }>([
    {
      content: "a boolean mark",
      column: { field: "isActive", type: "boolean" },
    },
    {
      content: "chips",
      column: {
        field: "tags",
        type: "multiSelect",
        valueOptions: ["red", "blue"],
      },
    },
    {
      content: "a long text with its button",
      column: { field: "note", type: "longText" },
    },
    {
      content: "a formula error",
      column: { field: "total", type: "number", allowFormulas: true },
    },
  ])("does not show for $content", async ({ column }) => {
    renderTable({ columns: [NAME, column] });
    const cell = getCell(column.field);
    for (const element of [cell, ...cell.querySelectorAll("*")]) {
      cutOff(element);
    }

    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual([]);

    leave(cell);
    const plain = getCell("name");
    cutOff(getMark(plain));
    hover(plain);
    await wait();

    expect(queryTooltips()).toEqual(["Alice"]);
  });

  it("does not show after the mouse left before the time", async () => {
    renderTable();
    const cell = getCell("name");
    cutOff(getMark(cell));

    hover(cell);
    await wait(DELAY / 2);
    leave(cell);
    await wait();

    expect(queryTooltips()).toEqual([]);

    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual(["Alice"]);
  });

  it.each<{ way: string; end: (cell: HTMLElement) => void }>([
    { way: "the pointer leaves the cell", end: (cell) => leave(cell) },
    {
      way: "a press",
      end: (cell) => {
        fireEvent.pointerDown(cell, { pointerType: "mouse" });
        fireEvent.mouseDown(cell);
      },
    },
    {
      way: "a key",
      end: (cell) => void fireEvent.keyDown(cell, { key: "Escape" }),
    },
    {
      way: "a scroll of the grid",
      end: () => {
        const viewport = screen.getByRole("grid").parentElement;
        if (viewport === null) throw new Error("no viewport");
        fireEvent.scroll(viewport);
      },
    },
  ])("goes away when $way", async ({ end }) => {
    renderTable();
    const cell = getCell("name");
    cutOff(getMark(cell));
    hover(cell);
    await wait();
    expect(queryTooltips()).toEqual(["Alice"]);

    act(() => end(cell));
    await wait(50);

    expect(queryTooltips()).toEqual([]);
  });

  it("shows the text of the next cell after the same time there", async () => {
    renderTable();
    const first = getCell("name");
    const next = getCell("city");
    cutOff(getMark(first));
    cutOff(getMark(next));
    hover(first);
    await wait();

    leave(first, next);
    hover(next);
    await wait(DELAY - 1);

    expect(queryTooltips()).not.toContain("Oslo");

    await wait(1);

    expect(queryTooltips()).toEqual(["Oslo"]);
  });

  it("shows once for a cell of a table inside of a detail panel", async () => {
    const { api } = renderTable({
      getDetailPanelContent: () => (
        <DataTable<Person>
          label="Inner"
          rows={PEOPLE}
          columns={COLUMNS}
          layout="table"
        />
      ),
    });
    act(() => api().toggleDetailPanel(1));
    const cell = screen
      .getByRole("grid", { name: "Inner" })
      .querySelector<HTMLElement>('[data-cell-field="name"][role="gridcell"]');
    if (cell === null) throw new Error("no inner cell");
    cutOff(getMark(cell));

    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual(["Alice"]);
  });

  it("shows for a renderCell element marked with data-cell-text when its text is cut", async () => {
    renderTable({
      columns: [
        NAME,
        {
          ...CITY,
          renderCell: ({ formattedValue }) => (
            <div data-cell-text="" className="min-w-0 truncate font-medium">
              {formattedValue}
            </div>
          ),
        },
      ],
    });
    const cell = getCell("city");
    setWidths(getMark(cell), 100, 100);

    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual([]);

    leave(cell);
    cutOff(getMark(cell));
    hover(cell);
    await wait();

    expect(queryTooltips()).toEqual(["Oslo"]);
  });
});
