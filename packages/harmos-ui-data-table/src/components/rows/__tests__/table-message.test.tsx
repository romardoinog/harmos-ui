import { type ComponentType, createRef, type ReactNode } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type DataSource } from "../../../features/data-source/types";
import { type ListViewColumn } from "../../../features/row-layout/types";
import { ROOT_ROW_ID } from "../../../features/rows/types";
import * as entry from "../../../index";
import { DataTable, TableMessage } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string };

interface TableMessageProps {
  text: ReactNode;
  children?: ReactNode;
  hidePicture?: boolean;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Bo" },
];

const NO_PEOPLE: ReadonlyArray<Person> = [];
const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];
const LIST_VIEW_COLUMN: ListViewColumn<Person> = {
  field: "summary",
  renderCell: ({ row }) => <span>{row.name}</span>,
};
const HIDDEN = { name: false };
const EMPTY_PIVOT = { rows: [], columns: [], values: [] };
const PICTURE_SELECTOR = "svg[data-table-picture]";
/** The live region repeats the text of an empty table, so a query for the shown text skips it. */
const SHOWN = { ignore: "[aria-live]" };
/** Height of the default column titles below a toolbar, where `topSpace` is 0. */
const HEAD_HEIGHT = 44;

const TABLE_MESSAGE_MODULES = import.meta.glob<{
  default?: ComponentType<TableMessageProps>;
}>("../TableMessage.tsx");

async function loadTableMessage(): Promise<ComponentType<TableMessageProps>> {
  const load = TABLE_MESSAGE_MODULES["../TableMessage.tsx"];
  if (load == null) {
    throw new Error("src/components/rows/TableMessage.tsx does not exist.");
  }
  const mod = await load();
  if (mod.default == null) {
    throw new Error(
      "src/components/rows/TableMessage.tsx has no default export.",
    );
  }
  return mod.default;
}

function expectOnePicture(root: ParentNode): Element {
  const pictures = root.querySelectorAll(PICTURE_SELECTOR);
  expect(pictures).toHaveLength(1);
  const picture = pictures[0];
  if (picture == null) throw new Error("There is no picture.");
  expect(picture.getAttribute("aria-hidden")).toBe("true");
  return picture;
}

function expectBefore(first: Node, second: Node) {
  expect(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).not.toBe(0);
}

function spoken(container: HTMLElement): string {
  const region = container.querySelector('[aria-live="polite"]');
  if (region == null) throw new Error("There is no live region.");
  return region.textContent ?? "";
}

function setViewportHeight(height: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("There is no viewport.");
  Object.defineProperty(viewport, "clientHeight", {
    configurable: true,
    get: () => height,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function setAreaHeights({
  column: columnHeight,
  viewport: viewportHeight,
}: {
  column: number;
  viewport: number;
}) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("There is no viewport.");
  const column = viewport.parentElement;
  if (column == null) throw new Error("There is no flex column.");
  Object.defineProperty(column, "clientHeight", {
    configurable: true,
    get: () => columnHeight,
  });
  Object.defineProperty(viewport, "clientHeight", {
    configurable: true,
    get: () => viewportHeight,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

afterEach(cleanup);

describe("TableMessage", () => {
  it("is the default export of TableMessage.tsx and a named export of src/index.ts", async () => {
    const TableMessage = await loadTableMessage();

    expect(Reflect.get(entry, "TableMessage")).toBe(TableMessage);
  });

  it("works outside of a table and shows the picture above the text", async () => {
    const TableMessage = await loadTableMessage();
    const { container } = render(<TableMessage text="Nothing here yet." />);

    const picture = expectOnePicture(container);
    const text = screen.getByText("Nothing here yet.");
    expectBefore(picture, text);
  });

  it("renders a ReactNode text below the picture", async () => {
    const TableMessage = await loadTableMessage();
    const { container } = render(
      <TableMessage text={<span>No matching items</span>} />,
    );

    const picture = expectOnePicture(container);
    const text = screen.getByText("No matching items");
    expectBefore(picture, text);
  });

  it("renders children as actions below the text", async () => {
    const TableMessage = await loadTableMessage();
    const { container } = render(
      <TableMessage text="No columns">
        <button type="button">Reset columns</button>
      </TableMessage>,
    );

    const picture = expectOnePicture(container);
    const text = screen.getByText("No columns");
    const button = screen.getByRole("button", { name: "Reset columns" });
    expectBefore(picture, text);
    expectBefore(text, button);
  });

  it("shows the picture when hidePicture is false", async () => {
    const TableMessage = await loadTableMessage();
    const { container } = render(
      <TableMessage text="No rows" hidePicture={false} />,
    );

    const picture = expectOnePicture(container);
    expectBefore(picture, screen.getByText("No rows"));
  });

  it("omits the picture and keeps text and children when hidePicture is true", async () => {
    const TableMessage = await loadTableMessage();
    const { container } = render(
      <TableMessage text="No rows" hidePicture>
        <button type="button">Add row</button>
      </TableMessage>,
    );

    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    const text = screen.getByText("No rows");
    const button = screen.getByRole("button", { name: "Add row" });
    expectBefore(text, button);
  });
});

const EMPTY_CASES: ReadonlyArray<{
  name: string;
  props: Partial<DataTableProps<Person>>;
  text: string;
}> = [
  { name: "noRows", props: { rows: NO_PEOPLE }, text: ROWS_LABELS.noRows },
  {
    name: "noResults",
    props: { filterModel: { items: [], quickFilterValues: ["zzz"] } },
    text: ROWS_LABELS.noResults,
  },
  {
    name: "noColumns",
    props: { columnVisibilityModel: HIDDEN },
    text: ROWS_LABELS.noColumns,
  },
  {
    name: "emptyPivot",
    props: { pivotActive: true, pivotModel: EMPTY_PIVOT },
    text: ROWS_LABELS.emptyPivot,
  },
];

describe("empty states of DataTable", () => {
  it.each(EMPTY_CASES)(
    "shows one picture above the localeText for $name",
    ({ props, text }) => {
      const { container } = render(
        <DataTable label="People" rows={PEOPLE} columns={COLUMNS} {...props} />,
      );

      const picture = expectOnePicture(container);
      const shownText = screen.getByText(text, SHOWN);
      expectBefore(picture, shownText);
    },
  );

  it("shows custom localeText below the picture", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        localeText={{ noRows: "No orders yet." }}
      />,
    );

    const picture = expectOnePicture(container);
    const shownText = screen.getByText("No orders yet.", SHOWN);
    expectBefore(picture, shownText);
  });

  it("keeps the Manage columns button below the text for noColumns", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={COLUMNS}
        columnVisibilityModel={HIDDEN}
      />,
    );

    const picture = expectOnePicture(container);
    const text = screen.getByText(ROWS_LABELS.noColumns, SHOWN);
    const button = screen.getByRole("button", {
      name: ROWS_LABELS.showColumns,
    });
    expectBefore(picture, text);
    expectBefore(text, button);

    await user.click(button);

    expect(apiRef.current?.getState().openPanel).toBe("columns");
  });

  it("shows one picture above the noRows text in cards layout", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        layout="cards"
      />,
    );

    expect(screen.queryAllByRole("columnheader")).toHaveLength(0);
    const picture = expectOnePicture(container);
    const shownText = screen.getByText(ROWS_LABELS.noRows, SHOWN);
    expectBefore(picture, shownText);
  });

  it("shows one picture above the noRows text in list view", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        listView
        listViewColumn={LIST_VIEW_COLUMN}
      />,
    );

    const picture = expectOnePicture(container);
    const shownText = screen.getByText(ROWS_LABELS.noRows, SHOWN);
    expectBefore(picture, shownText);
  });

  it("removes the picture when the first rows arrive in an empty table", () => {
    const { container, rerender } = render(
      <DataTable label="People" rows={NO_PEOPLE} columns={COLUMNS} />,
    );

    expectOnePicture(container);

    rerender(<DataTable label="People" rows={PEOPLE} columns={COLUMNS} />);

    expect(screen.getByText("Ada")).toBeDefined();
    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
  });
});

describe("data source error states", () => {
  it("shows one picture above the error text and Try again button inside role=alert when there are no rows", async () => {
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockRejectedValueOnce(new Error("offline"));
    const { container } = render(
      <DataTable label="People" columns={COLUMNS} dataSource={{ getRows }} />,
    );

    const alert = await screen.findByRole("alert");
    const picture = expectOnePicture(alert);
    expect(container.querySelectorAll(PICTURE_SELECTOR)).toHaveLength(1);
    const text = within(alert).getByText(ROWS_LABELS.loadError);
    const retry = within(alert).getByRole("button", {
      name: ROWS_LABELS.retry,
    });
    expectBefore(picture, text);
    expectBefore(text, retry);
  });

  it("shows one line without a picture when old rows are still there", async () => {
    const firstPage: ReadonlyArray<Person> = Array.from(
      { length: 25 },
      (_, index) => ({ id: index + 1, name: `Person ${index + 1}` }),
    );
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockResolvedValueOnce({ rows: firstPage, rowCount: 50 })
      .mockRejectedValueOnce(new Error("offline"));
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        columns={COLUMNS}
        dataSource={{ getRows }}
        lazyLoading
      />,
    );
    await screen.findByText("Person 1");

    await act(() =>
      apiRef.current?.dataSource.fetchRows(ROOT_ROW_ID, { start: 25, end: 49 }),
    );

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(ROWS_LABELS.loadError)).toBeDefined();
    expect(
      within(alert).getByRole("button", { name: ROWS_LABELS.retry }),
    ).toBeDefined();
    expect(screen.getByText("Person 1")).toBeDefined();
    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
  });

  it("hides the picture on a failed load without rows in a low-height table", async () => {
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockRejectedValueOnce(new Error("offline"));
    const { container } = render(
      <DataTable
        label="People"
        columns={COLUMNS}
        dataSource={{ getRows }}
        height={HEAD_HEIGHT + 207}
        showToolbar
      />,
    );

    setViewportHeight(HEAD_HEIGHT + 207);

    const alert = await screen.findByRole("alert");
    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(within(alert).getByText(ROWS_LABELS.loadError)).toBeDefined();
    expect(
      within(alert).getByRole("button", { name: ROWS_LABELS.retry }),
    ).toBeDefined();
  });

  it("loads rows and removes the alert and picture after pressing Try again", async () => {
    const user = userEvent.setup();
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ rows: PEOPLE, rowCount: PEOPLE.length });
    const { container } = render(
      <DataTable label="People" columns={COLUMNS} dataSource={{ getRows }} />,
    );

    const alert = await screen.findByRole("alert");
    expectOnePicture(alert);

    await user.click(
      within(alert).getByRole("button", { name: ROWS_LABELS.retry }),
    );

    expect(await screen.findByText("Ada")).toBeDefined();
    expect(screen.getByText("Bo")).toBeDefined();
    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("loading states", () => {
  it("shows grey rows without a picture while loading with no rows", () => {
    const { container } = render(
      <DataTable label="People" rows={NO_PEOPLE} columns={COLUMNS} loading />,
    );

    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
  });

  it("shows a progress line without a picture while loading over old rows", () => {
    const { container } = render(
      <DataTable label="People" rows={PEOPLE} columns={COLUMNS} loading />,
    );

    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(
      screen.getByRole("progressbar", { name: ROWS_LABELS.loading }),
    ).toBeDefined();
    expect(screen.getByText("Ada")).toBeDefined();
  });
});

describe("custom empty overlay slots", () => {
  function CustomOverlay() {
    return <p>Custom empty overlay</p>;
  }

  it.each([
    {
      slot: "noRowsOverlay" as const,
      props: { rows: NO_PEOPLE },
      defaultText: ROWS_LABELS.noRows,
    },
    {
      slot: "noResultsOverlay" as const,
      props: { filterModel: { items: [], quickFilterValues: ["zzz"] } },
      defaultText: ROWS_LABELS.noResults,
    },
    {
      slot: "noColumnsOverlay" as const,
      props: { columnVisibilityModel: HIDDEN },
      defaultText: ROWS_LABELS.noColumns,
    },
    {
      slot: "emptyPivotOverlay" as const,
      props: { pivotActive: true, pivotModel: EMPTY_PIVOT },
      defaultText: ROWS_LABELS.emptyPivot,
    },
  ])(
    "replaces the text and the picture when slots.$slot is provided",
    ({ slot, props, defaultText }) => {
      const { container } = render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          {...props}
          slots={{ [slot]: CustomOverlay }}
        />,
      );

      expect(screen.getByText("Custom empty overlay")).toBeDefined();
      expect(screen.queryByText(defaultText)).toBeNull();
      expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    },
  );

  it("renders a custom noRowsOverlay with TableMessage and invokes its button action", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    function CustomNoRows() {
      return (
        <TableMessage text="No orders yet.">
          <button type="button" onClick={onAdd}>
            Add order
          </button>
        </TableMessage>
      );
    }
    const slots = { noRowsOverlay: CustomNoRows };
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        slots={slots}
      />,
    );

    const picture = expectOnePicture(container);
    const text = screen.getByText("No orders yet.");
    const button = screen.getByRole("button", { name: "Add order" });
    expectBefore(picture, text);
    expectBefore(text, button);

    await user.click(button);

    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});

describe("picture visibility by available height", () => {
  it("hides the picture when a table with height has 207 pixels below the column titles", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={NO_PEOPLE}
        columns={COLUMNS}
        height={HEAD_HEIGHT + 207}
        showToolbar
      />,
    );

    setViewportHeight(HEAD_HEIGHT + 207);

    expect(apiRef.current?.getState().viewportHeight).toBe(HEAD_HEIGHT + 207);
    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(screen.getByText(ROWS_LABELS.noRows, SHOWN)).toBeDefined();
  });

  it("shows the picture when a table with height has 208 pixels below the column titles", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={NO_PEOPLE}
        columns={COLUMNS}
        height={HEAD_HEIGHT + 208}
        showToolbar
      />,
    );

    setViewportHeight(HEAD_HEIGHT + 208);

    expect(apiRef.current?.getState().viewportHeight).toBe(HEAD_HEIGHT + 208);
    const picture = expectOnePicture(container);
    expectBefore(picture, screen.getByText(ROWS_LABELS.noRows, SHOWN));
  });

  it("shows the picture while viewportHeight is 0 in a table with height", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={NO_PEOPLE}
        columns={COLUMNS}
        height={150}
        showToolbar
      />,
    );

    expect(apiRef.current?.getState().viewportHeight).toBe(0);
    const picture = expectOnePicture(container);
    expectBefore(picture, screen.getByText(ROWS_LABELS.noRows, SHOWN));
  });

  it("always shows the picture when the table has no height prop", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={NO_PEOPLE}
        columns={COLUMNS}
        showToolbar
      />,
    );

    setViewportHeight(HEAD_HEIGHT + 100);

    expect(apiRef.current?.getState().viewportHeight).toBe(HEAD_HEIGHT + 100);
    const picture = expectOnePicture(container);
    expectBefore(picture, screen.getByText(ROWS_LABELS.noRows, SHOWN));
  });

  it("shows the picture in cards with a height when the flex column fits and the scroll area is low", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        layout="cards"
        height={425}
      />,
    );

    setAreaHeights({ column: 425, viewport: 205 });

    const picture = expectOnePicture(container);
    expectBefore(picture, screen.getByText(ROWS_LABELS.noRows, SHOWN));
  });

  it("keeps showing the picture in cards when the scroll area grows and shrinks inside a tall flex column", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        layout="cards"
        height={425}
      />,
    );

    setAreaHeights({ column: 425, viewport: 205 });
    expectOnePicture(container);

    setAreaHeights({ column: 425, viewport: 425 });
    expectOnePicture(container);

    setAreaHeights({ column: 425, viewport: 205 });
    expectOnePicture(container);
  });

  it("hides the picture in cards at a 207-pixel flex column and shows it at 208 pixels", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        layout="cards"
        height={208}
      />,
    );

    setAreaHeights({ column: 207, viewport: 47 });

    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(screen.getByText(ROWS_LABELS.noRows, SHOWN)).toBeDefined();

    setAreaHeights({ column: 208, viewport: 48 });

    const picture = expectOnePicture(container);
    expectBefore(picture, screen.getByText(ROWS_LABELS.noRows, SHOWN));
  });

  it("shows the picture and Manage columns button when a table with height has no rows and every column hidden", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        columnVisibilityModel={HIDDEN}
        height={418}
      />,
    );

    setAreaHeights({ column: 418, viewport: 210 });

    const picture = expectOnePicture(container);
    const text = screen.getByText(ROWS_LABELS.noColumns, SHOWN);
    const button = screen.getByRole("button", {
      name: ROWS_LABELS.showColumns,
    });
    expectBefore(picture, text);
    expectBefore(text, button);
  });

  it("shows the picture on a failed load without rows in cards with a height when the flex column fits", async () => {
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockRejectedValueOnce(new Error("offline"));
    const { container } = render(
      <DataTable
        label="People"
        columns={COLUMNS}
        dataSource={{ getRows }}
        layout="cards"
        height={425}
      />,
    );

    setAreaHeights({ column: 425, viewport: 190 });

    const alert = await screen.findByRole("alert");
    const picture = expectOnePicture(alert);
    expect(container.querySelectorAll(PICTURE_SELECTOR)).toHaveLength(1);
    const text = within(alert).getByText(ROWS_LABELS.loadError);
    const retry = within(alert).getByRole("button", {
      name: ROWS_LABELS.retry,
    });
    expectBefore(picture, text);
    expectBefore(text, retry);
  });
});

describe("screen reader announcement of empty states", () => {
  it.each(EMPTY_CASES)(
    "announces $name once in the live region",
    ({ props, text }) => {
      const { container } = render(
        <DataTable label="People" rows={PEOPLE} columns={COLUMNS} {...props} />,
      );

      // A second announcement of the same text would add a trailing space.
      expect(spoken(container)).toBe(text);
    },
  );

  it("does not announce the text again when the picture hides at a smaller height", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={NO_PEOPLE}
        columns={COLUMNS}
        height={HEAD_HEIGHT + 208}
        showToolbar
      />,
    );

    setViewportHeight(HEAD_HEIGHT + 208);
    expectOnePicture(container);
    expect(spoken(container)).toBe(ROWS_LABELS.noRows);

    setViewportHeight(HEAD_HEIGHT + 207);
    expect(container.querySelector(PICTURE_SELECTOR)).toBeNull();
    expect(spoken(container)).toBe(ROWS_LABELS.noRows);
  });
});
