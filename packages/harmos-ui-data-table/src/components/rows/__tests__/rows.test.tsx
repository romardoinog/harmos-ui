import { createRef, type RefObject } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DETAIL_FIELD } from "../../../core/fields";
import {
  type DataSource,
  type GetRowsParams,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { type ListViewColumn } from "../../../features/row-layout/types";
import { type RowParams } from "../../../features/rows/types";
import { GROUPING_FIELD } from "../../../features/tree/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";

type Person = {
  id: number;
  name: string;
  city: string;
  total: number;
  remote: boolean;
  note: string | null;
};

const PEOPLE: ReadonlyArray<Person> = [
  {
    id: 1,
    name: "Ada",
    city: "Oslo",
    total: 10,
    remote: true,
    note: "first note",
  },
  { id: 2, name: "Bo", city: "Oslo", total: 20, remote: false, note: null },
  {
    id: 3,
    name: "Cy",
    city: "Rome",
    total: 12,
    remote: true,
    note: "third note",
  },
];

const PINNED: Person = {
  id: 9,
  name: "Zed",
  city: "Bern",
  total: 1,
  remote: false,
  note: "pinned note",
};

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "city", headerName: "City" },
];

const NUMBER_COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  ...COLUMNS,
  { field: "total", headerName: "Total", type: "number" },
  { field: "remote", headerName: "Remote", type: "boolean" },
];

afterEach(cleanup);

const position = (row: HTMLElement) =>
  Number(row.getAttribute("aria-rowindex"));

/** The rows with cells, in the order that the table gives to a screen reader. */
const bodyRows = () =>
  screen
    .queryAllByRole("row")
    .filter((row) => within(row).queryAllByRole("gridcell").length > 0)
    .toSorted((a, b) => position(a) - position(b));

const hasText = (element: HTMLElement, text: string) =>
  (element.textContent ?? "").includes(text);

const findRow = (text: string) =>
  bodyRows().find((row) => hasText(row, text)) ?? null;

function rowOf(text: string) {
  const row = findRow(text);
  if (row == null) throw new Error(`no row with ${text}`);
  return row;
}

/** The one row that belongs to no person: the footer. */
function footerRow() {
  const rows = bodyRows().filter(
    (row) => !PEOPLE.some(({ name }) => hasText(row, name)),
  );
  const [footer] = rows;
  if (footer === undefined || rows.length !== 1) {
    throw new Error(`${rows.length} footer rows`);
  }
  return footer;
}

const shownNames = () =>
  bodyRows().map(
    (row) => PEOPLE.find(({ name }) => hasText(row, name))?.name ?? "",
  );

function cellOf<Row extends object>(
  apiRef: RefObject<DataTableApi<Row> | null>,
  id: number | string,
  field: string,
) {
  const cell = apiRef.current?.getCellElement(id, field);
  if (cell == null) throw new Error(`no cell ${id} ${field}`);
  return cell;
}

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true";

const buttonIn = (element: HTMLElement, name: string) =>
  within(element).getByRole("button", { name });

const usableButtons = (element: HTMLElement, name: string) =>
  within(element)
    .queryAllByRole("button", { name })
    .filter((button) => !isDisabled(button));

const grid = (role: "grid" | "treegrid" = "grid") =>
  screen.getByRole(role, { name: "People" });

type Place = { id: number; path: ReadonlyArray<string>; code: string };

const PLACES: ReadonlyArray<Place> = [
  { id: 1, path: ["Asia"], code: "AS" },
  { id: 2, path: ["Asia", "Japan"], code: "JP" },
  { id: 3, path: ["Asia", "Nepal"], code: "NP" },
  { id: 4, path: ["Europe"], code: "EU" },
];

const getPath = (place: Place) => place.path;

const PLACE_COLUMNS: ReadonlyArray<DataTableColumn<Place>> = [
  { field: "code", headerName: "Code" },
];

function renderTree() {
  const apiRef = createRef<DataTableApi<Place>>();
  render(
    <DataTable
      label="People"
      apiRef={apiRef}
      rows={PLACES}
      columns={PLACE_COLUMNS}
      treeData
      getTreeDataPath={getPath}
    />,
  );
  return apiRef;
}

describe("tree data", () => {
  it("opens and closes a parent with its button and counts its children", async () => {
    const user = userEvent.setup();
    renderTree();
    const tree = grid("treegrid");
    expect(
      within(tree).getByRole("columnheader", {
        name: new RegExp(ROWS_LABELS.groupColumn),
      }),
    ).toBeDefined();
    expect(hasText(rowOf("Asia"), "(2)")).toBe(true);
    expect(findRow("Japan")).toBeNull();
    expect(
      within(rowOf("Europe")).queryByRole("button", {
        name: ROWS_LABELS.expandGroup,
      }),
    ).toBeNull();

    await user.click(buttonIn(rowOf("Asia"), ROWS_LABELS.expandGroup));
    expect(findRow("Japan")).not.toBeNull();
    expect(findRow("Nepal")).not.toBeNull();

    await user.click(buttonIn(rowOf("Asia"), ROWS_LABELS.collapseGroup));
    expect(findRow("Japan")).toBeNull();
  });

  it.each([" ", "{Enter}"])(
    "opens a parent once with %j on its focused button",
    async (key) => {
      const user = userEvent.setup();
      renderTree();
      const toggle = buttonIn(rowOf("Asia"), ROWS_LABELS.expandGroup);
      act(() => toggle.focus());

      await user.keyboard(key);

      expect(findRow("Japan")).not.toBeNull();
    },
  );

  it("opens a parent with Space on its focused group cell", async () => {
    const user = userEvent.setup();
    const apiRef = renderTree();
    await user.click(cellOf(apiRef, 1, GROUPING_FIELD));

    await user.keyboard(" ");

    expect(findRow("Japan")).not.toBeNull();
  });
});

const BY_CITY: ReadonlyArray<string> = ["city"];
const LEAF_NAME = { leafField: "name" };
const NO_COUNT = { hideDescendantCount: true };

describe("row grouping", () => {
  it("shows the key and the count of a group, and its rows after it opens", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowGroupingModel={BY_CITY}
      />,
    );
    expect(hasText(rowOf("Oslo"), "(2)")).toBe(true);
    expect(findRow("Ada")).toBeNull();

    await user.click(buttonIn(rowOf("Oslo"), ROWS_LABELS.expandGroup));

    expect(findRow("Ada")).not.toBeNull();
    expect(findRow("Cy")).toBeNull();
  });

  it("counts only the rows that pass the filter", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowGroupingModel={BY_CITY}
        filterModel={{
          items: [{ field: "name", operator: "contains", value: "Ada" }],
        }}
      />,
    );

    expect(hasText(rowOf("Oslo"), "(1)")).toBe(true);
  });

  it("leaves the count out with hideDescendantCount", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowGroupingModel={BY_CITY}
        groupingColDef={NO_COUNT}
      />,
    );

    expect(hasText(rowOf("Oslo"), "(2)")).toBe(false);
  });

  it.each([
    { name: "nothing without leafField", groupingColDef: undefined, text: "" },
    {
      name: "the leafField value",
      groupingColDef: LEAF_NAME,
      text: "Ada",
    },
  ])("shows $name in the group cell of a row", ({ groupingColDef, text }) => {
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={COLUMNS}
        rowGroupingModel={BY_CITY}
        groupingColDef={groupingColDef}
        defaultGroupingExpansionDepth={-1}
      />,
    );

    expect(cellOf(apiRef, 1, GROUPING_FIELD).textContent).toBe(text);
  });
});

type Folder = { id: string; name: string; children: number };

const DOCS: Folder = { id: "docs", name: "Docs", children: 1 };
const CHILDREN: GetRowsResponse<Folder> = {
  rows: [{ id: "readme", name: "Readme", children: 0 }],
  rowCount: 1,
};

function createFolderSource(
  getChildren: () => Promise<GetRowsResponse<Folder>>,
) {
  const getRows = vi.fn(
    (params: GetRowsParams): Promise<GetRowsResponse<Folder>> =>
      params.groupKeys.length === 0
        ? Promise.resolve({ rows: [DOCS], rowCount: 1 })
        : getChildren(),
  );
  const dataSource: DataSource<Folder> = {
    getRows,
    getGroupKey: (row) => row.name,
    getChildrenCount: (row) => row.children,
  };
  return { dataSource, getRows };
}

const FOLDER_COLUMNS: ReadonlyArray<DataTableColumn<Folder>> = [
  { field: "id", headerName: "Key" },
];

async function openDocs(dataSource: DataSource<Folder>) {
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      columns={FOLDER_COLUMNS}
      dataSource={dataSource}
      treeData
    />,
  );
  const toggle = await screen.findByRole("button", {
    name: ROWS_LABELS.expandGroup,
  });
  await user.click(toggle);
  return user;
}

/** Finds an error in a row, as a text or as the name of an icon or a button. */
const errorIn = (row: HTMLElement) =>
  within(row).queryByText(ROWS_LABELS.loadError) ??
  within(row).queryByLabelText(ROWS_LABELS.loadError) ??
  within(row).queryByTitle(ROWS_LABELS.loadError);

describe("a group of a data source", () => {
  it("shows that its rows load, and then the rows", async () => {
    let resolve: (response: GetRowsResponse<Folder>) => void = () => {};
    const pending = new Promise<GetRowsResponse<Folder>>((done) => {
      resolve = done;
    });
    const { dataSource } = createFolderSource(() => pending);
    await openDocs(dataSource);
    expect(
      within(rowOf("Docs")).getByRole("progressbar", {
        name: ROWS_LABELS.loading,
      }),
    ).toBeDefined();

    await act(async () => resolve(CHILDREN));

    expect(findRow("Readme")).not.toBeNull();
    expect(within(rowOf("Docs")).queryByRole("progressbar")).toBeNull();
  });

  it("shows an error in the group, and asks again when the group opens again", async () => {
    const getChildren = vi
      .fn<() => Promise<GetRowsResponse<Folder>>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(CHILDREN);
    const { dataSource } = createFolderSource(getChildren);
    const user = await openDocs(dataSource);
    await vi.waitFor(() => expect(errorIn(rowOf("Docs"))).not.toBeNull());

    await user.click(buttonIn(rowOf("Docs"), ROWS_LABELS.collapseGroup));
    await user.click(buttonIn(rowOf("Docs"), ROWS_LABELS.expandGroup));

    await vi.waitFor(() => expect(findRow("Readme")).not.toBeNull());
    expect(errorIn(rowOf("Docs"))).toBeNull();
    expect(getChildren).toHaveBeenCalledTimes(2);
  });
});

const sumModel = { total: "sum" };

describe("aggregation", () => {
  it.each([
    { name: "plain", valueFormatter: undefined, text: "42" },
    {
      name: "with the formatter of the column",
      valueFormatter: (value: unknown) => `$${String(value)}`,
      text: "$42",
    },
  ])("shows the total in the footer row, $name", ({ valueFormatter, text }) => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={[
          { field: "name" },
          { field: "total", type: "number", valueFormatter },
        ]}
        aggregationModel={sumModel}
      />,
    );

    expect(footerRow().textContent).toContain(text);
  });

  it("shows a count, not yes or no, for a boolean column", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={NUMBER_COLUMNS}
        aggregationModel={{ remote: "size(true)" }}
      />,
    );
    const footer = footerRow();

    expect(footer.textContent).toContain("2");
    expect(within(footer).queryByLabelText(ROWS_LABELS.no)).toBeNull();
    expect(within(footer).queryByLabelText(ROWS_LABELS.yes)).toBeNull();
    expect(footer.textContent).not.toContain(ROWS_LABELS.yes);
  });

  it("shows the result of each group in its own row", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={NUMBER_COLUMNS}
        rowGroupingModel={BY_CITY}
        aggregationModel={sumModel}
      />,
    );

    expect(hasText(rowOf("Oslo"), "30")).toBe(true);
    expect(hasText(rowOf("Rome"), "12")).toBe(true);
  });
});

const getDetail = ({ row }: RowParams<Person>) =>
  row.note == null ? null : <p>{row.note}</p>;

function renderDetails(
  props: {
    detailPanelExpandedRowIds?: ReadonlySet<number | string>;
    onDetailPanelExpandedRowIdsChange?: (
      ids: ReadonlySet<number | string>,
    ) => void;
  } = {},
) {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      apiRef={apiRef}
      rows={PEOPLE}
      columns={COLUMNS}
      getDetailPanelContent={getDetail}
      {...props}
    />,
  );
  return apiRef;
}

describe("detail panels", () => {
  it("opens several panels and closes one with the button of its row", async () => {
    const user = userEvent.setup();
    renderDetails();
    expect(
      screen.getByRole("columnheader", { name: ROWS_LABELS.detailColumn }),
    ).toBeDefined();
    expect(screen.queryByText("first note")).toBeNull();
    const first = buttonIn(rowOf("Ada"), ROWS_LABELS.expandDetails);
    const third = buttonIn(rowOf("Cy"), ROWS_LABELS.expandDetails);

    await user.click(first);
    await user.click(third);
    expect(screen.getByText("first note")).toBeDefined();
    expect(screen.getByText("third note")).toBeDefined();

    await user.click(buttonIn(rowOf("Ada"), ROWS_LABELS.collapseDetails));
    expect(screen.queryByText("first note")).toBeNull();
    expect(screen.getByText("third note")).toBeDefined();
  });

  it("disables the button of a row without content", () => {
    renderDetails();

    expect(isDisabled(buttonIn(rowOf("Bo"), ROWS_LABELS.expandDetails))).toBe(
      true,
    );
  });

  it.each([" ", "{Enter}"])(
    "opens a panel once with %j on its focused button",
    async (key) => {
      const user = userEvent.setup();
      renderDetails();
      const toggle = buttonIn(rowOf("Ada"), ROWS_LABELS.expandDetails);
      act(() => toggle.focus());

      await user.keyboard(key);

      expect(screen.getByText("first note")).toBeDefined();
    },
  );

  it.each([
    { field: "name", keys: "{Control>}{Enter}{/Control}" },
    { field: DETAIL_FIELD, keys: " " },
  ])(
    "toggles a panel with $keys on the focused $field cell",
    async ({ field, keys }) => {
      const user = userEvent.setup();
      const apiRef = renderDetails();
      await user.click(cellOf(apiRef, 1, field));

      await user.keyboard(keys);
      expect(screen.getByText("first note")).toBeDefined();

      await user.keyboard(keys);
      expect(screen.queryByText("first note")).toBeNull();
    },
  );

  it("reports the ids and waits for the prop in a controlled table", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderDetails({
      detailPanelExpandedRowIds: new Set(),
      onDetailPanelExpandedRowIdsChange: onChange,
    });

    await user.click(buttonIn(rowOf("Ada"), ROWS_LABELS.expandDetails));

    expect(onChange).toHaveBeenLastCalledWith(new Set([1]));
    expect(screen.queryByText("first note")).toBeNull();
  });

  it("shows a panel that the app opens", () => {
    const apiRef = renderDetails();

    act(() => apiRef.current?.toggleDetailPanel(3));

    expect(screen.getByText("third note")).toBeDefined();
    expect(buttonIn(rowOf("Cy"), ROWS_LABELS.collapseDetails)).toBeDefined();
  });
});

it("gives a pinned row no detail button and no drag handle", () => {
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      pinnedRows={{ top: [PINNED] }}
      getDetailPanelContent={getDetail}
      rowReordering
    />,
  );

  expect(usableButtons(rowOf("Zed"), ROWS_LABELS.expandDetails)).toHaveLength(
    0,
  );
  expect(usableButtons(rowOf("Zed"), ROWS_LABELS.moveRow)).toHaveLength(0);
});

describe("row reordering", () => {
  it("shows a titled column with one handle per row", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowReordering
      />,
    );

    expect(
      screen.getByRole("columnheader", { name: ROWS_LABELS.reorderColumn }),
    ).toBeDefined();
    expect(usableButtons(grid(), ROWS_LABELS.moveRow)).toHaveLength(3);
  });

  it.each([
    { name: "without rowReordering", props: {}, count: 0 },
    {
      name: "while the rows are sorted",
      props: {
        rowReordering: true,
        sortModel: [{ field: "name", sort: "asc" as const }],
      },
      count: 0,
    },
    {
      name: "for a row that isRowReorderable rejects",
      props: {
        rowReordering: true,
        isRowReorderable: ({ row }: { row: Person | null }) =>
          row?.name !== "Bo",
      },
      count: 2,
    },
  ])("offers $count handles $name", ({ props, count }) => {
    render(
      <DataTable label="People" rows={PEOPLE} columns={COLUMNS} {...props} />,
    );

    expect(usableButtons(grid(), ROWS_LABELS.moveRow)).toHaveLength(count);
  });

  it.each([
    { key: "ArrowDown", from: 1, to: 1, names: ["Bo", "Ada", "Cy"] },
    { key: "ArrowUp", from: 2, to: 0, names: ["Bo", "Ada", "Cy"] },
    { key: "End", from: 1, to: 2, names: ["Bo", "Cy", "Ada"] },
    { key: "Home", from: 3, to: 0, names: ["Cy", "Ada", "Bo"] },
  ])(
    "moves a row with Alt and $key and reads the new position",
    async ({ key, from, to, names }) => {
      const user = userEvent.setup();
      const onRowOrderChange = vi.fn();
      const apiRef = createRef<DataTableApi<Person>>();
      render(
        <DataTable
          label="People"
          apiRef={apiRef}
          rows={PEOPLE}
          columns={COLUMNS}
          rowReordering
          onRowOrderChange={onRowOrderChange}
        />,
      );
      await user.click(cellOf(apiRef, from, "name"));

      await user.keyboard(`{Alt>}{${key}}{/Alt}`);

      const message = await screen.findByText(ROWS_LABELS.rowMoved(to + 1, 3));
      expect(message.closest("[aria-live]")).not.toBeNull();
      expect(shownNames()).toEqual(names);
      expect(onRowOrderChange).toHaveBeenCalledOnce();
      expect(onRowOrderChange).toHaveBeenCalledWith(
        expect.objectContaining({ oldIndex: from - 1, targetIndex: to }),
      );
    },
  );

  it("moves a row with the keyboard from its focused handle", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowReordering
      />,
    );
    const handle = buttonIn(rowOf("Ada"), ROWS_LABELS.moveRow);
    act(() => handle.focus());

    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

    expect(shownNames()).toEqual(["Bo", "Ada", "Cy"]);
  });

  it("says that the first row cannot move up", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={COLUMNS}
        rowReordering
      />,
    );
    await user.click(cellOf(apiRef, 1, "name"));

    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");

    expect(await screen.findByText(ROWS_LABELS.rowNotMoved)).toBeDefined();
    expect(shownNames()).toEqual(["Ada", "Bo", "Cy"]);
  });
});

const LIST_COLUMN: ListViewColumn<Person> = {
  field: "summary",
  renderCell: ({ row }) => <p>{`${row.name} from ${row.city}`}</p>,
};

describe("list view", () => {
  it("shows one cell per row with the content of the list column", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={NUMBER_COLUMNS}
        listView
        listViewColumn={LIST_COLUMN}
      />,
    );

    expect(bodyRows()).toHaveLength(3);
    expect(within(rowOf("Ada")).getAllByRole("gridcell")).toHaveLength(1);
    expect(rowOf("Ada").textContent).toBe("Ada from Oslo");
  });

  it("keeps the checkbox of a row", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={COLUMNS}
        listView
        listViewColumn={LIST_COLUMN}
        checkboxSelection
      />,
    );
    const box = within(rowOf("Ada")).getByRole("checkbox", {
      name: SHELL_LABELS.selectRow,
    });

    await user.click(box);

    expect(rowOf("Ada").getAttribute("aria-selected")).toBe("true");
    expect(rowOf("Bo").getAttribute("aria-selected")).not.toBe("true");
  });
});

const HIDDEN = { name: false, city: false };
const EMPTY_PIVOT = { rows: [], columns: [], values: [] };
const NO_PEOPLE: ReadonlyArray<Person> = [];
const OVERLAY_TEXTS = [
  ROWS_LABELS.noRows,
  ROWS_LABELS.noResults,
  ROWS_LABELS.noColumns,
  ROWS_LABELS.emptyPivot,
];
/** The live region repeats the text of an empty table, so a query for the shown text skips it. */
const SHOWN = { ignore: "[aria-live]" };

describe("overlays", () => {
  it.each([
    {
      name: "a table without rows",
      props: { rows: NO_PEOPLE },
      text: ROWS_LABELS.noRows,
    },
    {
      name: "a filter that removes every row",
      props: {
        filterModel: {
          items: [{ field: "name", operator: "contains", value: "zzz" }],
        },
      },
      text: ROWS_LABELS.noResults,
    },
    {
      name: "a search that removes every row",
      props: { filterModel: { items: [], quickFilterValues: ["zzz"] } },
      text: ROWS_LABELS.noResults,
    },
    {
      name: "a table with every column hidden",
      props: { columnVisibilityModel: HIDDEN },
      text: ROWS_LABELS.noColumns,
    },
    {
      name: "a pivot without fields",
      props: { pivotActive: true, pivotModel: EMPTY_PIVOT },
      text: ROWS_LABELS.emptyPivot,
    },
  ])("explains $name", ({ props, text }) => {
    render(
      <DataTable label="People" rows={PEOPLE} columns={COLUMNS} {...props} />,
    );

    expect(screen.getByText(text, SHOWN)).toBeDefined();
    if (text !== ROWS_LABELS.emptyPivot) {
      for (const other of OVERLAY_TEXTS) {
        if (other !== text) expect(screen.queryByText(other)).toBeNull();
      }
    }
  });

  it("opens the columns panel from the state without columns", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={COLUMNS}
        columnVisibilityModel={HIDDEN}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: ROWS_LABELS.showColumns }),
    );

    expect(apiRef.current?.getState().openPanel).toBe("columns");
  });

  it("offers no columns panel with disableColumnSelector", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        columnVisibilityModel={HIDDEN}
        disableColumnSelector
      />,
    );

    expect(screen.getByText(ROWS_LABELS.noColumns, SHOWN)).toBeDefined();
    expect(
      screen.queryByRole("button", { name: ROWS_LABELS.showColumns }),
    ).toBeNull();
  });

  it.each([
    { rows: PEOPLE, props: {}, bars: 1 },
    {
      rows: PEOPLE,
      props: { loadingVariant: "skeleton" as const },
      bars: 0,
    },
    { rows: NO_PEOPLE, props: {}, bars: 0 },
    {
      rows: NO_PEOPLE,
      props: { loadingVariantWithoutRows: "linear-progress" as const },
      bars: 1,
    },
    {
      rows: NO_PEOPLE,
      props: { loadingVariantWithoutRows: "circular-progress" as const },
      bars: 1,
    },
  ])(
    "shows $bars progress bars while $rows.length rows load with $props",
    ({ rows, props, bars }) => {
      render(
        <DataTable
          label="People"
          rows={rows}
          columns={COLUMNS}
          loading
          {...props}
        />,
      );

      expect(
        screen.queryAllByRole("progressbar", { name: ROWS_LABELS.loading }),
      ).toHaveLength(bars);
      expect(grid().getAttribute("aria-busy")).toBe("true");
      expect(screen.queryByText(ROWS_LABELS.noRows)).toBeNull();
    },
  );

  it("keeps the rows while setLoading shows the progress bar", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={COLUMNS}
      />,
    );

    act(() => apiRef.current?.setLoading(true));
    expect(
      screen.getByRole("progressbar", { name: ROWS_LABELS.loading }),
    ).toBeDefined();
    expect(shownNames()).toEqual(["Ada", "Bo", "Cy"]);

    act(() => apiRef.current?.setLoading(false));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("shows the error of a data source and loads again with retry", async () => {
    const user = userEvent.setup();
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ rows: PEOPLE, rowCount: 3 });
    const dataSource: DataSource<Person> = { getRows };
    render(
      <DataTable label="People" columns={COLUMNS} dataSource={dataSource} />,
    );
    expect(screen.queryByText(ROWS_LABELS.noRows)).toBeNull();
    expect(await screen.findByText(ROWS_LABELS.loadError)).toBeDefined();
    expect(screen.queryByText(ROWS_LABELS.noRows)).toBeNull();

    await user.click(screen.getByRole("button", { name: ROWS_LABELS.retry }));

    await vi.waitFor(() => expect(shownNames()).toEqual(["Ada", "Bo", "Cy"]));
    expect(screen.queryByText(ROWS_LABELS.loadError)).toBeNull();
    expect(getRows).toHaveBeenCalledTimes(2);
  });
});
