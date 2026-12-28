import { createRef, StrictMode } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type DataSource } from "../../features/data-source/types";
import { type FilterItem } from "../../features/filtering/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { type PivotModel } from "../../features/pivoting/types";
import { DataTable, Toolbar, ToolbarButton } from "../../index";
import { PANELS_LABELS } from "../../labels/panels";
import { SHELL_LABELS } from "../../labels/shell";
import arabic from "../../locales/arabic";
import filipino from "../../locales/filipino";
import french from "../../locales/french";
import german from "../../locales/german";
import japanese from "../../locales/japanese";
import spanish from "../../locales/spanish";
import { type DataTableApi } from "../../types/api";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";

type Sale = { id: number; team: string; size: string; cups: number };
type SaleProps = Partial<DataTableProps<Sale>>;

const SALES: ReadonlyArray<Sale> = [
  { id: 1, team: "red", size: "Small", cups: 10 },
  { id: 2, team: "red", size: "Large", cups: 20 },
  { id: 3, team: "blue", size: "Small", cups: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "team", headerName: "Team" },
  { field: "size", headerName: "Size" },
  { field: "cups", headerName: "Cups", type: "number" },
];

const BY_TEAM: PivotModel = {
  rows: [{ field: "team" }],
  columns: [],
  values: [{ field: "cups", aggFunc: "sum" }],
};

const BY_TEAM_AND_SIZE: PivotModel = {
  ...BY_TEAM,
  columns: [{ field: "size" }],
};

const TEAM_RULE: FilterItem = {
  id: 1,
  field: "team",
  operator: "equals",
  value: "red",
};
const CUPS_RULE: FilterItem = {
  id: 2,
  field: "cups",
  operator: ">",
  value: 15,
};
/** Without its value, this rule filters nothing. */
const EMPTY_RULE: FilterItem = {
  id: 3,
  field: "size",
  operator: "contains",
  value: "",
};
const UNKNOWN_OPERATOR_RULE: FilterItem = {
  id: 4,
  field: "team",
  operator: "soundsLike",
  value: "red",
};
const UNKNOWN_FIELD_RULE: FilterItem = {
  id: 5,
  field: "country",
  operator: "equals",
  value: "red",
};
/** The rows 1 and 3 have cups in the pivot column of the size Small. */
const PIVOT_COLUMN_RULE: FilterItem = {
  id: 6,
  field: JSON.stringify(["Small", "cups"]),
  operator: ">=",
  value: 1,
};

const ONE_IGNORED = "The pivot ignores 1 filter";
const TWO_IGNORED = "The pivot ignores 2 filters";
const TOOLBAR_SELECTOR = "[data-table-toolbar]";

function OwnToolbar() {
  return (
    <Toolbar>
      <ToolbarButton>Own action</ToolbarButton>
    </Toolbar>
  );
}

const OWN_TOOLBAR = { toolbar: OwnToolbar };

const LIST_VIEW: SaleProps = {
  listView: true,
  listViewColumn: {
    field: "summary",
    renderCell: ({ row }) => <span>{row.team}</span>,
  },
};

interface LayoutCase {
  layout: string;
  props: SaleProps;
  /** The width of the view in pixels. Without it, the view is not measured and counts as wide. */
  width?: number;
}

/** The default toolbar has the text of `ToolbarSummary` here, and the note is a part of it. */
const TOOLBAR_LAYOUTS: ReadonlyArray<LayoutCase> = [
  { layout: "a table with the default toolbar", props: {} },
  {
    layout: "a wide list view with the default toolbar",
    props: LIST_VIEW,
    width: 800,
  },
];

const OWN_LINE_LAYOUTS: ReadonlyArray<LayoutCase> = [
  { layout: "a table without a toolbar", props: { showToolbar: false } },
  {
    layout: "a table with an own slots.toolbar",
    props: { slots: OWN_TOOLBAR },
  },
  {
    layout: "cards without a toolbar",
    props: { layout: "cards", showToolbar: false },
  },
  { layout: "cards with the default toolbar", props: { layout: "cards" } },
  {
    layout: "cards with an own slots.toolbar",
    props: { layout: "cards", slots: OWN_TOOLBAR },
  },
  {
    layout: "the list view without a toolbar",
    props: { ...LIST_VIEW, showToolbar: false },
  },
  {
    layout: "a narrow list view with the default toolbar",
    props: LIST_VIEW,
    width: 500,
  },
];

const ALL_LAYOUTS = [...TOOLBAR_LAYOUTS, ...OWN_LINE_LAYOUTS];

afterEach(cleanup);

function setViewportWidth(width: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("There is no viewport.");
  Object.defineProperty(viewport, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

/** Renders a table with columns, the default toolbar and a pivot model that is not active yet. */
function renderSales(props: SaleProps = {}, width: number | null = null) {
  const apiRef = createRef<DataTableApi<Sale>>();
  const build = (nextProps: SaleProps) => (
    <DataTable<Sale>
      label="Sales"
      rows={SALES}
      columns={COLUMNS}
      layout="table"
      showToolbar
      pivotModel={BY_TEAM}
      apiRef={apiRef}
      {...nextProps}
    />
  );
  const view = render(build(props));
  if (width != null) setViewportWidth(width);
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return {
    api,
    rerenderSales: (nextProps: SaleProps) => view.rerender(build(nextProps)),
  };
}

/** The live region repeats the text of the note, so a query for the shown note skips it. */
const findNotes = () =>
  screen.queryAllByText(/The pivot ignores/, { ignore: "[aria-live]" });

const noteTexts = () => findNotes().map((note) => note.textContent);

function getOnlyNote(): HTMLElement {
  const notes = findNotes();
  expect(notes).toHaveLength(1);
  const [note] = notes;
  if (note == null) throw new Error("There is no note.");
  return note;
}

function spoken(): string {
  const region = document.querySelector('[aria-live="polite"]');
  if (region == null) throw new Error("There is no live region.");
  return region.textContent ?? "";
}

/** The text beside the buttons of the default toolbar. Empty without one. */
const summaryText = () =>
  document.querySelector(`${TOOLBAR_SELECTOR} span[dir="auto"]`)?.textContent ??
  "";

const rowTexts = () => screen.getAllByRole("row").map((row) => row.textContent);

function expectReadableLook(note: HTMLElement) {
  for (const className of ["text-sm", "text-muted", "print:hidden"]) {
    expect(note.classList.contains(className), className).toBe(true);
  }
  expect(note.closest('[aria-hidden="true"]')).toBeNull();
}

describe("the number of ignored filters", () => {
  it.each<{ rules: string; items: ReadonlyArray<FilterItem>; text: string }>([
    { rules: "one complete rule", items: [TEAM_RULE], text: ONE_IGNORED },
    {
      rules: "two complete rules",
      items: [TEAM_RULE, CUPS_RULE],
      text: TWO_IGNORED,
    },
    {
      rules: "a rule whose operator needs no value",
      items: [{ id: 1, field: "team", operator: "isEmpty" }],
      text: ONE_IGNORED,
    },
    {
      rules: "one complete rule beside three that filter nothing",
      items: [EMPTY_RULE, UNKNOWN_OPERATOR_RULE, TEAM_RULE, UNKNOWN_FIELD_RULE],
      text: ONE_IGNORED,
    },
  ])("says '$text' for $rules", ({ items, text }) => {
    renderSales({ pivotActive: true, filterModel: { items } });

    expect(noteTexts()).toEqual([text]);
  });

  it("counts a rule on a computed column", async () => {
    // With the engine here, the table does not wait for it at the start.
    await loadFormulaRuntime();
    renderSales({
      pivotActive: true,
      computedColumns: [
        {
          field: "double",
          headerName: "Double",
          formula: "=cups * 2",
          type: "number",
        },
      ],
      filterModel: {
        items: [{ id: 1, field: "double", operator: ">", value: 30 }],
      },
    });

    await waitFor(() => expect(noteTexts()).toEqual([ONE_IGNORED]));
  });

  it.each<{ kind: string; props: SaleProps }>([
    {
      kind: "a column with filterable: false",
      props: {
        columns: COLUMNS.map((column) => ({ ...column, filterable: false })),
      },
    },
    {
      kind: "a hidden column",
      props: { columnVisibilityModel: { team: false } },
    },
  ])(
    "counts a rule on $kind, which also filters without the pivot",
    ({ props }) => {
      const { api } = renderSales({
        filterModel: { items: [TEAM_RULE] },
        ...props,
      });
      expect(summaryText()).toBe("1 filter · 2 of 3 rows");

      act(() => api().setPivotActive(true));

      expect(noteTexts()).toEqual([ONE_IGNORED]);
    },
  );

  it("separates the thousands of a large number", () => {
    const items = Array.from({ length: 1200 }, (_, index) => ({
      ...TEAM_RULE,
      id: index + 1,
    }));
    renderSales({ pivotActive: true, filterModel: { items } });

    expect(noteTexts()).toEqual(["The pivot ignores 1,200 filters"]);
  });
});

describe("no note without an ignored filter", () => {
  it.each<{ reason: string; props: SaleProps }>([
    {
      reason: "the pivot is off",
      props: { pivotActive: false, filterModel: { items: [TEAM_RULE] } },
    },
    { reason: "there is no rule", props: { pivotActive: true } },
    {
      reason: "disablePivoting is set",
      props: {
        pivotActive: true,
        disablePivoting: true,
        filterModel: { items: [TEAM_RULE] },
      },
    },
    {
      reason: "the rule has no value",
      props: { pivotActive: true, filterModel: { items: [EMPTY_RULE] } },
    },
    {
      reason: "the operator is unknown",
      props: {
        pivotActive: true,
        filterModel: { items: [UNKNOWN_OPERATOR_RULE] },
      },
    },
    {
      reason: "the field is unknown",
      props: {
        pivotActive: true,
        filterModel: { items: [UNKNOWN_FIELD_RULE] },
      },
    },
    {
      reason: "the rule is on a column that the pivot made",
      props: {
        pivotActive: true,
        pivotModel: BY_TEAM_AND_SIZE,
        filterModel: { items: [PIVOT_COLUMN_RULE] },
      },
    },
    {
      reason: "only the search filters",
      props: {
        pivotActive: true,
        filterModel: { items: [], quickFilterValues: ["red"] },
      },
    },
    {
      reason: 'filterMode is "server"',
      props: {
        pivotActive: true,
        filterMode: "server",
        filterModel: { items: [TEAM_RULE] },
      },
    },
    {
      reason: "the pivot has no field for its rows",
      props: {
        pivotActive: true,
        pivotModel: { ...BY_TEAM, rows: [] },
        filterModel: { items: [TEAM_RULE] },
      },
    },
    {
      reason: "the only field for the rows of the pivot is hidden",
      props: {
        pivotActive: true,
        pivotModel: { ...BY_TEAM, rows: [{ field: "team", hidden: true }] },
        filterModel: { items: [TEAM_RULE] },
      },
    },
  ])("shows no note if $reason", ({ props }) => {
    renderSales(props);

    expect(noteTexts()).toEqual([]);
    expect(spoken()).not.toContain("The pivot ignores");
  });

  it("shows no note if pivotingColDef gives a pivot column the field of the rule", () => {
    renderSales({
      pivotActive: true,
      pivotingColDef: (originalField) => ({ field: originalField }),
      filterModel: { items: [CUPS_RULE] },
    });

    // The rule filters the pivot column, whose rows 2 and 3 have more than 15 cups.
    expect(summaryText()).toBe("1 filter · 2 of 3 rows");
    expect(noteTexts()).toEqual([]);
  });

  it("shows no note with a dataSource, because the server gets the filter", async () => {
    const getRows = vi.fn<DataSource<Sale>["getRows"]>(() =>
      Promise.resolve({ rows: SALES.slice(0, 1), rowCount: 1 }),
    );
    const apiRef = createRef<DataTableApi<Sale>>();
    render(
      <DataTable<Sale>
        label="Sales"
        columns={COLUMNS}
        dataSource={{
          getRows,
          getGroupKey: ({ team }) => team,
          getChildrenCount: () => 0,
        }}
        layout="table"
        showToolbar
        apiRef={apiRef}
        pivotActive
        pivotModel={BY_TEAM}
        filterModel={{ items: [TEAM_RULE] }}
      />,
    );
    await waitFor(() => expect(getRows).toHaveBeenCalled());
    // Lets the answer of the server arrive.
    await act(async () => {});

    expect(apiRef.current?.isPivotActive()).toBe(true);
    expect(noteTexts()).toEqual([]);
    expect(spoken()).not.toContain("The pivot ignores");
  });
});

describe("the place of the note", () => {
  it.each(TOOLBAR_LAYOUTS)(
    "stands alone in the toolbar of $layout",
    ({ props, width }) => {
      renderSales(
        {
          pivotActive: true,
          filterModel: { items: [TEAM_RULE] },
          ...props,
        },
        width,
      );

      const note = getOnlyNote();
      expect(note.textContent).toBe(ONE_IGNORED);
      expect(note.closest(TOOLBAR_SELECTOR)).not.toBeNull();
      expectReadableLook(note);
    },
  );

  it.each(OWN_LINE_LAYOUTS)(
    "is one line of its own above the rows in $layout",
    ({ props, width }) => {
      renderSales(
        {
          pivotActive: true,
          filterModel: { items: [TEAM_RULE] },
          ...props,
        },
        width,
      );

      const note = getOnlyNote();
      expect(note.textContent).toBe(ONE_IGNORED);
      expect(note.closest(TOOLBAR_SELECTOR)).toBeNull();
      expect(
        note.compareDocumentPosition(screen.getByRole("grid")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).not.toBe(0);
      expectReadableLook(note);
    },
  );

  it("moves between the toolbar and its own line when the layout changes", () => {
    const props: SaleProps = {
      pivotActive: true,
      filterModel: { items: [TEAM_RULE] },
    };
    const { rerenderSales } = renderSales(props);
    expect(getOnlyNote().closest(TOOLBAR_SELECTOR)).not.toBeNull();

    rerenderSales({ ...props, layout: "cards" });
    expect(getOnlyNote().closest(TOOLBAR_SELECTOR)).toBeNull();
    // The note only moved, so a screen reader has nothing new to hear.
    expect(spoken()).toBe("");

    rerenderSales({ ...props, layout: "table" });
    expect(getOnlyNote().closest(TOOLBAR_SELECTOR)).not.toBeNull();
    expect(spoken()).toBe("");
  });
});

describe("the note beside the other texts of the toolbar", () => {
  it("follows the row count of a search", () => {
    renderSales({
      pivotActive: true,
      filterModel: { items: [TEAM_RULE], quickFilterValues: ["red"] },
    });

    expect(summaryText()).toBe("2 of 3 rows · The pivot ignores 1 filter");
    expect(findNotes()).toHaveLength(1);
  });

  it("counts only the rule on the app column next to a rule on a pivot column", () => {
    renderSales({
      pivotActive: true,
      pivotModel: BY_TEAM_AND_SIZE,
      filterModel: { items: [TEAM_RULE, PIVOT_COLUMN_RULE] },
    });

    expect(summaryText()).toBe(
      "1 filter · 2 of 3 rows · The pivot ignores 1 filter",
    );
    expect(findNotes()).toHaveLength(1);
  });
});

describe("the note after a change", () => {
  it.each(ALL_LAYOUTS)(
    "follows setPivotActive and setFilterModel in $layout",
    ({ props, width }) => {
      const { api } = renderSales(
        {
          initialState: { filter: { filterModel: { items: [TEAM_RULE] } } },
          ...props,
        },
        width,
      );
      expect(noteTexts()).toEqual([]);

      act(() => api().setPivotActive(true));
      expect(noteTexts()).toEqual([ONE_IGNORED]);

      act(() => api().setFilterModel({ items: [TEAM_RULE, CUPS_RULE] }));
      expect(noteTexts()).toEqual([TWO_IGNORED]);

      act(() => api().setFilterModel({ items: [] }));
      expect(noteTexts()).toEqual([]);

      act(() => api().setFilterModel({ items: [CUPS_RULE] }));
      expect(noteTexts()).toEqual([ONE_IGNORED]);

      act(() => api().setPivotActive(false));
      expect(noteTexts()).toEqual([]);
    },
  );

  it("follows a controlled pivotActive and filterModel", () => {
    const { rerenderSales } = renderSales({
      pivotActive: false,
      filterModel: { items: [TEAM_RULE] },
    });
    expect(noteTexts()).toEqual([]);

    rerenderSales({ pivotActive: true, filterModel: { items: [TEAM_RULE] } });
    expect(noteTexts()).toEqual([ONE_IGNORED]);
    expect(spoken()).toBe(ONE_IGNORED);

    rerenderSales({
      pivotActive: true,
      filterModel: { items: [TEAM_RULE, CUPS_RULE] },
    });
    expect(noteTexts()).toEqual([TWO_IGNORED]);
    expect(spoken()).toBe(TWO_IGNORED);

    rerenderSales({ pivotActive: true, filterModel: { items: [] } });
    expect(noteTexts()).toEqual([]);

    rerenderSales({ pivotActive: true, filterModel: { items: [CUPS_RULE] } });
    expect(noteTexts()).toEqual([ONE_IGNORED]);

    rerenderSales({ pivotActive: false, filterModel: { items: [CUPS_RULE] } });
    expect(noteTexts()).toEqual([]);
  });

  it("goes with the last field for the rows of the pivot and returns with it", () => {
    const { api } = renderSales({
      // Without the prop, the table keeps the model that `setPivotModel` changes.
      pivotModel: undefined,
      initialState: { pivoting: { model: BY_TEAM, active: true } },
      filterModel: { items: [TEAM_RULE] },
    });
    expect(noteTexts()).toEqual([ONE_IGNORED]);

    act(() => api().setPivotModel({ ...BY_TEAM, rows: [] }));
    expect(noteTexts()).toEqual([]);

    act(() => api().setPivotModel(BY_TEAM));
    expect(noteTexts()).toEqual([ONE_IGNORED]);
  });
});

describe("what a screen reader hears about the note", () => {
  it.each(ALL_LAYOUTS)(
    "hears the text after setPivotActive(true) in $layout",
    ({ props, width }) => {
      const { api } = renderSales(
        { filterModel: { items: [TEAM_RULE] }, ...props },
        width,
      );
      expect(spoken()).toBe("");

      act(() => api().setPivotActive(true));

      expect(spoken()).toBe(ONE_IGNORED);
    },
  );

  it.each(ALL_LAYOUTS)(
    "hears nothing at the start with an active pivot in $layout, and the text is in the page",
    ({ props, width }) => {
      renderSales(
        {
          pivotActive: true,
          filterModel: { items: [TEAM_RULE] },
          ...props,
        },
        width,
      );

      expect(noteTexts()).toEqual([ONE_IGNORED]);
      expect(spoken()).toBe("");
    },
  );

  it("hears the new number after a second rule", () => {
    const { api } = renderSales({
      pivotActive: true,
      initialState: { filter: { filterModel: { items: [TEAM_RULE] } } },
    });
    expect(spoken()).toBe("");

    act(() => api().setFilterModel({ items: [TEAM_RULE, CUPS_RULE] }));

    expect(spoken()).toBe(TWO_IGNORED);
  });

  it("hears nothing if another rule leaves the number the same", () => {
    const { api } = renderSales({
      pivotActive: true,
      initialState: { filter: { filterModel: { items: [TEAM_RULE] } } },
    });

    act(() => api().setFilterModel({ items: [CUPS_RULE] }));

    expect(noteTexts()).toEqual([ONE_IGNORED]);
    expect(spoken()).toBe("");
  });

  it("hears nothing at the start with an active pivot in StrictMode", () => {
    render(
      <StrictMode>
        <DataTable<Sale>
          label="Sales"
          rows={SALES}
          columns={COLUMNS}
          layout="table"
          showToolbar
          pivotActive
          pivotModel={BY_TEAM}
          filterModel={{ items: [TEAM_RULE] }}
        />
      </StrictMode>,
    );

    expect(noteTexts()).toEqual([ONE_IGNORED]);
    expect(spoken()).toBe("");
  });

  it("does not hear the text again after new rows", () => {
    const props: SaleProps = {
      pivotActive: true,
      filterModel: { items: [TEAM_RULE] },
    };
    const { api, rerenderSales } = renderSales(props);

    rerenderSales({
      ...props,
      rows: [...SALES, { id: 4, team: "green", size: "Large", cups: 50 }],
    });
    expect(rowTexts()).toContainEqual(expect.stringMatching(/green.*50/));
    expect(noteTexts()).toEqual([ONE_IGNORED]);
    expect(spoken()).not.toContain("The pivot ignores");

    act(() => api().updateRows([{ id: 3, cups: 45 }]));
    expect(rowTexts()).toContainEqual(expect.stringMatching(/blue.*45/));
    expect(noteTexts()).toEqual([ONE_IGNORED]);
    expect(spoken()).not.toContain("The pivot ignores");
  });

  it("hears the text each time that the pivot starts", () => {
    const { api } = renderSales({ filterModel: { items: [TEAM_RULE] } });

    act(() => api().setPivotActive(true));
    const first = spoken();
    expect(first).toBe(ONE_IGNORED);

    act(() => api().setPivotActive(false));
    act(() => api().setPivotActive(true));

    // A repeated text gets a no-break space, because a screen reader reads only a change.
    expect(spoken().trim()).toBe(ONE_IGNORED);
    expect(spoken()).not.toBe(first);
  });
});

describe("the note after a text of the same moment", () => {
  it("follows the move of a field to the rows in the pivot panel", async () => {
    const user = userEvent.setup();
    renderSales({
      // Without the prop, the table keeps the model that the panel changes.
      pivotModel: undefined,
      initialState: {
        openPanel: "pivot",
        pivoting: { model: { ...BY_TEAM, rows: [] }, active: true },
      },
      filterModel: { items: [TEAM_RULE] },
    });
    await screen.findByRole("dialog", { name: PANELS_LABELS.pivot });
    expect(noteTexts()).toEqual([]);

    await user.click(
      screen.getByRole("button", {
        name: PANELS_LABELS.pivotFieldMenu("Team"),
      }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: PANELS_LABELS.addToRows }),
    );

    await waitFor(() => expect(noteTexts()).toEqual([ONE_IGNORED]));
    const moved = PANELS_LABELS.pivotFieldMoved(
      "Team",
      PANELS_LABELS.pivotRows,
      1,
    );
    expect(spoken()).toBe(`${moved}. ${ONE_IGNORED}`);
  });

  it("follows the row count of a search that comes with the rule", () => {
    const { api } = renderSales({ pivotActive: true });
    expect(spoken()).toBe("");

    act(() =>
      api().setFilterModel({ items: [TEAM_RULE], quickFilterValues: ["red"] }),
    );

    expect(spoken()).toBe("2 of 3 rows. The pivot ignores 1 filter");
  });

  it("follows the range of the page that the pivot opens", () => {
    const { api } = renderSales({
      // The rule leaves four rows on two pages. The pivot has the two teams on one page.
      rows: [
        ...SALES,
        { id: 4, team: "red", size: "Small", cups: 50 },
        { id: 5, team: "red", size: "Large", cups: 60 },
      ],
      pageSizeOptions: [2],
      initialState: {
        pagination: { paginationModel: { page: 1, pageSize: 2 } },
      },
      filterModel: { items: [TEAM_RULE] },
    });
    expect(api().getPaginationModel()).toEqual({ page: 1, pageSize: 2 });
    expect(spoken()).toBe("");

    act(() => api().setPivotActive(true));

    expect(api().getPaginationModel()).toEqual({ page: 0, pageSize: 2 });
    const range = SHELL_LABELS.displayedRows({
      from: 1,
      to: 2,
      count: 2,
      estimated: null,
    });
    expect(spoken()).toBe(`${range}. ${ONE_IGNORED}`);
  });

  it("does not bring back a text of an earlier moment", async () => {
    const { api } = renderSales({ filterModel: { items: [TEAM_RULE] } });
    act(() => api().setSortModel([{ field: "team", sort: "asc" }]));
    expect(spoken()).toBe(SHELL_LABELS.sortedBy("Team", "asc"));

    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    act(() => api().setPivotActive(true));

    expect(spoken()).toBe(ONE_IGNORED);
  });
});

describe("the note in each language", () => {
  const LANGUAGES = [
    { language: "Arabic", labels: arabic },
    { language: "Filipino", labels: filipino },
    { language: "French", labels: french },
    { language: "German", labels: german },
    { language: "Japanese", labels: japanese },
    { language: "Spanish", labels: spanish },
  ];

  it.each(
    LANGUAGES.flatMap(({ language, labels }) => [
      { language, labels, count: 1, items: [TEAM_RULE], english: ONE_IGNORED },
      {
        language,
        labels,
        count: 2,
        items: [TEAM_RULE, CUPS_RULE],
        english: TWO_IGNORED,
      },
    ]),
  )(
    "has a translated text for $count in $language",
    ({ labels, items, english }) => {
      renderSales({
        pivotActive: true,
        filterModel: { items },
        localeText: labels,
      });

      const text = summaryText();
      expect(text.trim()).not.toBe("");
      expect(text).not.toBe(english);
      expect(text).not.toContain("#");
    },
  );
});

describe("the note with localeText of the app", () => {
  it.each([
    { place: "the toolbar", showToolbar: true },
    { place: "its own line", showToolbar: false },
  ])("shows the text of ignoredFilters in $place", ({ showToolbar }) => {
    renderSales({
      pivotActive: true,
      showToolbar,
      filterModel: { items: [TEAM_RULE] },
      localeText: { ignoredFilters: (count) => `Ignored: ${count}` },
    });

    const notes = screen.getAllByText("Ignored: 1", { ignore: "[aria-live]" });
    expect(notes).toHaveLength(1);
    expect(noteTexts()).toEqual([]);
  });

  it("changes the shown text with a new localeText, and a screen reader hears nothing", () => {
    const props: SaleProps = {
      pivotActive: true,
      filterModel: { items: [TEAM_RULE] },
    };
    const { rerenderSales } = renderSales(props);
    expect(noteTexts()).toEqual([ONE_IGNORED]);

    rerenderSales({
      ...props,
      localeText: { ignoredFilters: (count) => `Ignored: ${count}` },
    });

    expect(noteTexts()).toEqual([]);
    expect(summaryText()).toBe("Ignored: 1");
    expect(spoken()).toBe("");
  });
});

describe("the values of a pivot with an ignored filter", () => {
  it("are the same as without the filter", () => {
    renderSales({ pivotActive: true });
    const withoutRule = rowTexts();
    cleanup();

    renderSales({ pivotActive: true, filterModel: { items: [TEAM_RULE] } });

    expect(rowTexts()).toEqual(withoutRule);
    // The rule allows only the red team, and the blue one still shows its sum.
    expect(rowTexts()).toContainEqual(expect.stringMatching(/red.*30/));
    expect(rowTexts()).toContainEqual(expect.stringMatching(/blue.*40/));
  });
});
