import createTheme from "@romardoinog/harmos-ui/createTheme";
import ThemeProvider from "@romardoinog/harmos-ui/theme";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  type DataSource,
  type GetRowsResponse,
} from "../../features/data-source/types";
import { DataTable } from "../../index";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";

type Person = { id: number; name: string; city: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ada", city: "Oslo" },
  { id: 2, name: "Bo", city: "Oslo" },
  { id: 3, name: "Cy", city: "Rome" },
];

const NO_PEOPLE: ReadonlyArray<Person> = [];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "city", headerName: "City" },
];

const TABLE_HEIGHT = 600;

afterEach(cleanup);

/** The grey rows. Their cells stand in a box that a screen reader skips, unlike loaded cells. */
function greyRows() {
  const greyCells = screen
    .queryAllByRole("gridcell", { hidden: true })
    .filter((cell) => cell.closest('[aria-hidden="true"]') != null);
  return [...new Set(greyCells.map((cell) => cell.parentElement))];
}

/** The rows with data. The query skips the grey rows, which are hidden from a screen reader. */
const loadedRows = () =>
  screen
    .queryAllByRole("row")
    .filter((row) => within(row).queryAllByRole("gridcell").length > 0);

const renderLoading = (props: Partial<DataTableProps<Person>> = {}) =>
  render(
    <DataTable<Person>
      label="People"
      rows={NO_PEOPLE}
      columns={COLUMNS}
      loading
      {...props}
    />,
  );

/** Gives the scroll area a height, because the DOM of the tests has no layout. */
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

describe("the number of grey rows in a table without rows", () => {
  it("is 10 without loadingRowCount", () => {
    renderLoading();

    expect(greyRows()).toHaveLength(10);
  });

  it("is the loadingRowCount of the table", () => {
    renderLoading({ loadingRowCount: 4 });

    expect(greyRows()).toHaveLength(4);
  });

  it.each([
    { pageSize: 25, expected: 25 },
    { pageSize: 10, expected: 10 },
  ])(
    "stops at the page size $pageSize with loadingRowCount 30",
    ({ pageSize, expected }) => {
      renderLoading({
        loadingRowCount: 30,
        initialState: { pagination: { paginationModel: { pageSize } } },
      });

      expect(greyRows()).toHaveLength(expected);
    },
  );

  it.each([
    { loadingRowCount: 30, expected: 30 },
    { loadingRowCount: 80, expected: 50 },
  ])(
    "is $expected without pages and with loadingRowCount $loadingRowCount",
    ({ loadingRowCount, expected }) => {
      renderLoading({ pagination: false, loadingRowCount });

      expect(greyRows()).toHaveLength(expected);
    },
  );

  it("is 0 with loadingRowCount 0, and the table still says that it loads", () => {
    renderLoading({ loadingRowCount: 0 });

    expect(greyRows()).toHaveLength(0);
    expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
  });

  it("is the loadingRowCount in the card layout", () => {
    renderLoading({ layout: "cards", loadingRowCount: 4 });

    expect(greyRows()).toHaveLength(4);
  });

  it("is the loadingRowCount in the list view", () => {
    renderLoading({
      listView: true,
      listViewColumn: { field: "summary" },
      loadingRowCount: 4,
    });

    expect(greyRows()).toHaveLength(4);
  });

  it("is the loadingRowCount in a table with a height until its view is measured", () => {
    renderLoading({ height: TABLE_HEIGHT, loadingRowCount: 4 });

    expect(greyRows()).toHaveLength(4);
  });

  it("follows a loadingRowCount that changes while the table loads", () => {
    const { rerender } = renderLoading({ loadingRowCount: 4 });
    expect(greyRows()).toHaveLength(4);

    rerender(
      <DataTable<Person>
        label="People"
        rows={NO_PEOPLE}
        columns={COLUMNS}
        loading
        loadingRowCount={6}
      />,
    );

    expect(greyRows()).toHaveLength(6);
  });
});

describe("a loadingRowCount that is not a whole number from 0", () => {
  it.each([
    { loadingRowCount: -3, expected: 0 },
    { loadingRowCount: Number.NaN, expected: 0 },
    { loadingRowCount: 2.5, expected: 2 },
  ])(
    "shows $expected grey rows with loadingRowCount $loadingRowCount",
    ({ loadingRowCount, expected }) => {
      renderLoading({ loadingRowCount });

      expect(greyRows()).toHaveLength(expected);
      expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
    },
  );

  it("shows 50 grey rows with loadingRowCount Infinity and without pages", () => {
    renderLoading({
      pagination: false,
      loadingRowCount: Number.POSITIVE_INFINITY,
    });

    expect(greyRows()).toHaveLength(50);
  });
});

describe("tables where loadingRowCount has no effect", () => {
  it("fills a table with a height with the same number of grey rows", () => {
    const { unmount } = renderLoading({ height: TABLE_HEIGHT });
    setViewportHeight(TABLE_HEIGHT);
    const countWithoutProp = greyRows().length;
    unmount();

    renderLoading({ height: TABLE_HEIGHT, loadingRowCount: 2 });
    setViewportHeight(TABLE_HEIGHT);

    expect(countWithoutProp).toBeGreaterThan(2);
    expect(greyRows()).toHaveLength(countWithoutProp);
  });

  it("shows one grey row per row in a table that has rows", () => {
    renderLoading({
      rows: PEOPLE,
      loadingVariant: "skeleton",
      loadingRowCount: 7,
    });

    expect(greyRows()).toHaveLength(3);
  });

  it("shows a line and no grey rows with loadingVariantWithoutRows linear-progress", () => {
    renderLoading({
      loadingVariantWithoutRows: "linear-progress",
      loadingRowCount: 4,
    });

    expect(screen.getByRole("progressbar")).toBeDefined();
    expect(greyRows()).toHaveLength(0);
  });
});

describe("loadingRowCount with a data source", () => {
  it("shows that many grey rows until the server answers, and then the rows", async () => {
    let answer: (response: GetRowsResponse<Person>) => void = () => {};
    const response = new Promise<GetRowsResponse<Person>>((resolve) => {
      answer = resolve;
    });
    const dataSource: DataSource<Person> = { getRows: () => response };
    render(
      <DataTable<Person>
        label="People"
        columns={COLUMNS}
        dataSource={dataSource}
        loadingRowCount={4}
      />,
    );
    expect(greyRows()).toHaveLength(4);
    expect(loadedRows()).toHaveLength(0);

    await act(async () => answer({ rows: PEOPLE.slice(0, 2), rowCount: 2 }));

    expect(await screen.findByText("Ada")).toBeDefined();
    expect(greyRows()).toHaveLength(0);
    expect(loadedRows()).toHaveLength(2);
  });

  it.each([
    { pageSize: 10, props: { loadingRowCount: 30 }, expected: 10 },
    { pageSize: 5, props: {}, expected: 5 },
  ])(
    "stops at the size $pageSize of the first request in a list that loads while it scrolls, with $props",
    ({ pageSize, props, expected }) => {
      const dataSource: DataSource<Person> = {
        getRows: () => new Promise<GetRowsResponse<Person>>(() => {}),
      };
      render(
        <DataTable<Person>
          label="People"
          columns={COLUMNS}
          dataSource={dataSource}
          lazyLoading
          initialState={{ pagination: { paginationModel: { pageSize } } }}
          {...props}
        />,
      );

      expect(greyRows()).toHaveLength(expected);
    },
  );
});

describe("loadingRowCount in the default props of the theme", () => {
  it.each([
    { name: "applies to a table without the prop", props: {}, expected: 4 },
    {
      name: "gives way to the prop of the table",
      props: { loadingRowCount: 6 },
      expected: 6,
    },
  ])("$name", ({ props, expected }) => {
    const theme = createTheme({
      components: { DataTable: { defaultProps: { loadingRowCount: 4 } } },
    });
    render(
      <ThemeProvider theme={theme}>
        <DataTable<Person>
          label="People"
          rows={NO_PEOPLE}
          columns={COLUMNS}
          loading
          {...props}
        />
      </ThemeProvider>,
    );

    expect(greyRows()).toHaveLength(expected);
  });
});
