import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CHECK_FIELD, getGroupingField } from "../../../core/fields";
import { type DataSource } from "../../../features/data-source/types";
import { CELL_FIELD_ATTRIBUTE } from "../../../features/focus/utils/find-element";
import { GROUPING_FIELD } from "../../../features/tree/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = {
  id: number;
  name: string;
  city: string;
  team: string;
  note: string | null;
};

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ada", city: "Oslo", team: "red", note: null },
  { id: 2, name: "Bo", city: "Oslo", team: "blue", note: "first note" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "city", headerName: "City" },
  { field: "team", headerName: "Team" },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const table = (changed: Partial<DataTableProps<Person>>) => (
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
      {...changed}
    />
  );
  const { container, rerender } = render(table({}));
  const change = (changed: Partial<DataTableProps<Person>>) =>
    rerender(table(changed));
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  const spoken = () => {
    const region = container.querySelector('[aria-live="polite"]');
    if (region == null) throw new Error("There is no live region.");
    return region.textContent;
  };
  return { api, spoken, change };
}

describe("the text of a table without rows", () => {
  it.each<[string, Partial<DataTableProps<Person>>, string]>([
    ["a table without rows", { rows: [] }, ROWS_LABELS.noRows],
    [
      "a table without shown columns",
      { columnVisibilityModel: { name: false, city: false, team: false } },
      ROWS_LABELS.noColumns,
    ],
  ])("is announced for %s", (_case, props, text) => {
    const { spoken } = renderTable(props);

    expect(spoken()).toBe(text);
  });

  it("is announced once after a search without a match", () => {
    const { api, spoken } = renderTable();

    act(() => api().setQuickFilterValues(["zzz"]));

    expect(spoken()).toBe(ROWS_LABELS.noResults);
  });

  it("is not announced again after a change of density", () => {
    const { api, spoken } = renderTable();
    act(() => api().setQuickFilterValues(["zzz"]));

    act(() => api().setDensity("compact"));

    // A second announcement of the same text would add a space at its end.
    expect(spoken()).toBe(ROWS_LABELS.noResults);
  });

  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["rows show", {}],
    ["the rows still load", { rows: [], loading: true }],
  ])("is not announced while %s", (_case, props) => {
    const { api, spoken } = renderTable(props);

    act(() => api().setDensity("compact"));

    expect(spoken()).toBe("");
  });

  it("is left to an overlay of the app", () => {
    function Own() {
      return <p>Nothing here</p>;
    }
    const { spoken } = renderTable({
      rows: [],
      slots: { noRowsOverlay: Own },
    });

    expect(screen.getByText("Nothing here")).toBeDefined();
    expect(spoken()).toBe("");
  });

  it.each([
    ["table", "cards"],
    ["cards", "table"],
  ] as const)(
    "is announced once if a table with a height changes from %s to %s",
    (from, to) => {
      const { spoken, change } = renderTable({
        rows: [],
        height: 400,
        layout: from,
      });

      change({ layout: to });

      expect(
        screen.getByText(ROWS_LABELS.noRows, { ignore: "[aria-live]" }),
      ).toBeDefined();
      // A second announcement of the same text would add a space at its end.
      expect(spoken()).toBe(ROWS_LABELS.noRows);
    },
  );

  it("is announced for a new reason after a change of layout", () => {
    const { api, spoken, change } = renderTable({ rows: [], height: 400 });
    change({ layout: "cards" });

    act(() => api().setQuickFilterValues(["zzz"]));

    expect(spoken()).toBe(ROWS_LABELS.noResults);
  });
});

const GROUP_TITLE = "Group";

/** With the column that a `leafField` names. */
const NOTE_COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  ...COLUMNS,
  { field: "note", headerName: "Note" },
];

/** The cards of the rows of a `DataTable`, with every group and tree row open. */
function renderCards(props: Partial<DataTableProps<Person>>) {
  return renderTable({
    layout: "cards",
    defaultGroupingExpansionDepth: -1,
    groupingColDef: { headerName: GROUP_TITLE },
    ...props,
  });
}

function getRow(api: DataTableApi<Person>, id: number | string) {
  const row = api.getRowElement(id);
  if (row == null) throw new Error(`There is no row ${id}.`);
  return within(row);
}

function getGroupRow() {
  const row = screen
    .getAllByRole("row")
    .find((element) => element.getAttribute("data-type") === "group");
  if (row === undefined) throw new Error("There is no group row.");
  return within(row);
}

const BY_CITY: Partial<DataTableProps<Person>> = {
  rowGroupingModel: ["city"],
};

describe("the group column on the card of a row in a group", () => {
  it("is left out without a value, and the group keeps it", () => {
    const { api } = renderCards({ ...BY_CITY, checkboxSelection: true });
    const card = getRow(api(), 1);

    expect(card.getByText("Ada")).toBeDefined();
    expect(card.queryByText(GROUP_TITLE)).toBeNull();
    // The checkbox has no value either, but it stays.
    expect(api().getCellElement(1, CHECK_FIELD)).not.toBeNull();
    const group = getGroupRow();
    expect(group.getByText(GROUP_TITLE)).toBeDefined();
    expect(group.getByText("Oslo")).toBeDefined();
  });

  it("is left out if the renderer of the grouped column draws no row", () => {
    const { api } = renderCards({
      ...BY_CITY,
      columns: [
        { field: "name", headerName: "Name" },
        {
          field: "city",
          headerName: "City",
          renderCell: ({ formattedValue }) => <b>{formattedValue}</b>,
        },
      ],
    });

    expect(getRow(api(), 1).queryByText(GROUP_TITLE)).toBeNull();
    expect(getGroupRow().getByText(GROUP_TITLE)).toBeDefined();
  });

  it("is left out if its own renderCell returns null for the row", () => {
    const { api } = renderCards({
      ...BY_CITY,
      groupingColDef: {
        headerName: GROUP_TITLE,
        renderCell: ({ rowNode, formattedValue }) =>
          rowNode.type === "leaf" ? null : formattedValue,
      },
    });

    expect(getRow(api(), 1).queryByText(GROUP_TITLE)).toBeNull();
  });

  it("stays with the value of its leafField", () => {
    const { api } = renderCards({
      ...BY_CITY,
      columns: NOTE_COLUMNS,
      groupingColDef: { headerName: GROUP_TITLE, leafField: "note" },
    });
    const card = getRow(api(), 2);

    expect(card.getByText(GROUP_TITLE)).toBeDefined();
    expect(api().getCellElement(2, GROUPING_FIELD)?.textContent).toContain(
      "first note",
    );
  });

  it("stays with an output of its own renderCell", () => {
    const { api } = renderCards({
      ...BY_CITY,
      groupingColDef: {
        headerName: GROUP_TITLE,
        renderCell: ({ rowNode, formattedValue }) =>
          rowNode.type === "leaf" ? "Open profile" : formattedValue,
      },
    });
    const card = getRow(api(), 1);

    expect(card.getByText(GROUP_TITLE)).toBeDefined();
    expect(card.getByText("Open profile")).toBeDefined();
  });

  it("stays as a cell in the table layout", () => {
    const { api } = renderCards({ ...BY_CITY, layout: "table" });

    const cell = api()
      .getRowElement(1)
      ?.querySelector(`[${CELL_FIELD_ATTRIBUTE}="${GROUPING_FIELD}"]`);

    expect(cell).toBeInstanceOf(HTMLElement);
  });
});

type Branch = Person & { childCount: number };

describe("the group column on the card of a group row from a server", () => {
  it("is left out for the levels that the row does not name", async () => {
    const top: Branch = {
      id: 1,
      name: "",
      city: "Oslo",
      team: "",
      note: null,
      childCount: 2,
    };
    const dataSource: DataSource<Branch> = {
      getRows: async () => ({ rows: [top], rowCount: 1 }),
      getGroupKey: (row) => row.city,
      getChildrenCount: (row) => row.childCount,
    };
    const columns: ReadonlyArray<DataTableColumn<Branch>> = [
      { field: "name", headerName: "Name" },
      { field: "city", headerName: "City" },
      { field: "team", headerName: "Team" },
    ];
    const apiRef = createRef<DataTableApi<Branch>>();
    render(
      <DataTable<Branch>
        label="People"
        apiRef={apiRef}
        layout="cards"
        columns={columns}
        dataSource={dataSource}
        rowGroupingModel={["city", "team"]}
        rowGroupingColumnMode="multiple"
        groupingColDef={({ fields }) => ({
          headerName: `By ${fields.join()}`,
        })}
      />,
    );

    // The city column and the column of the city groups both show the name.
    await screen.findAllByText("Oslo");
    const card = getGroupRow();

    expect(card.getByText("By city")).toBeDefined();
    expect(card.queryByText("By team")).toBeNull();
    const cell = apiRef.current?.getCellElement(1, getGroupingField("city"));
    expect(cell?.textContent).toContain("Oslo");
  });
});

const TREE_PATHS: ReadonlyMap<number, ReadonlyArray<string>> = new Map([
  [1, ["Ada"]],
  [2, ["Ada", "Bo"]],
  [3, ["Ada", "Cy"]],
]);

const TREE_ROWS: ReadonlyArray<Person> = [
  { id: 1, name: "Ada", city: "Oslo", team: "red", note: null },
  { id: 2, name: "Bo", city: "Oslo", team: "blue", note: "first note" },
  { id: 3, name: "Cy", city: "Rome", team: "blue", note: null },
];

const TREE: Partial<DataTableProps<Person>> = {
  rows: TREE_ROWS,
  treeData: true,
  getTreeDataPath: (row) => TREE_PATHS.get(row.id) ?? [],
};

const BY_NOTE: Partial<DataTableProps<Person>> = {
  ...TREE,
  columns: NOTE_COLUMNS,
  groupingColDef: { headerName: GROUP_TITLE, leafField: "note" },
};

describe("the group column on the card of a tree row", () => {
  it("is left out without a value, and stays with one", () => {
    const { api } = renderCards(BY_NOTE);

    expect(getRow(api(), 3).getByText("Cy")).toBeDefined();
    expect(getRow(api(), 3).queryByText(GROUP_TITLE)).toBeNull();
    expect(getRow(api(), 2).getByText(GROUP_TITLE)).toBeDefined();
  });

  it("stays with the name of the row in its path", () => {
    const { api } = renderCards(TREE);

    expect(getRow(api(), 3).getByText(GROUP_TITLE)).toBeDefined();
    expect(api().getCellElement(3, GROUPING_FIELD)?.textContent).toContain(
      "Cy",
    );
  });

  it("keeps the button that closes a row, also without a value", () => {
    const { api } = renderCards(BY_NOTE);

    expect(
      getRow(api(), 1).getByRole("button", { name: ROWS_LABELS.collapseGroup }),
    ).toBeDefined();
  });
});

type ServerGroup = {
  id: number;
  city: string;
  name: string | null;
  team: string | null;
  note: string | null;
  childCount: number;
};

const EMPTY_GROUP: ServerGroup = {
  id: 1,
  city: "Oslo",
  name: null,
  team: null,
  note: null,
  childCount: 2,
};

/** A table that groups by city on a server, with the one group row `top`. */
async function renderServerGroup(
  top: ServerGroup,
  layout: "table" | "cards" = "cards",
) {
  const dataSource: DataSource<ServerGroup> = {
    getRows: async () => ({ rows: [top], rowCount: 1 }),
    getGroupKey: (row) => row.city,
    getChildrenCount: (row) => row.childCount,
  };
  const apiRef = createRef<DataTableApi<ServerGroup>>();
  render(
    <DataTable<ServerGroup>
      label="People"
      apiRef={apiRef}
      layout={layout}
      columns={[
        { field: "name", headerName: "Name" },
        { field: "city", headerName: "City" },
        { field: "team", headerName: "Team" },
        { field: "note", headerName: "Note" },
      ]}
      dataSource={dataSource}
      rowGroupingModel={["city"]}
      groupingColDef={{ headerName: GROUP_TITLE }}
    />,
  );
  // The city column and the column of the groups both show the name.
  await screen.findAllByText("Oslo");
  const cellText = (field: string) =>
    apiRef.current?.getCellElement(top.id, field)?.textContent;
  return { cellText };
}

describe("a column without a value on the card of a group row", () => {
  it("is left out for a group from a server", async () => {
    await renderServerGroup(EMPTY_GROUP);
    const card = getGroupRow();

    expect(card.getByText(GROUP_TITLE)).toBeDefined();
    expect(card.getByText("City")).toBeDefined();
    expect(card.queryByText("Name")).toBeNull();
    expect(card.queryByText("Team")).toBeNull();
    expect(card.queryByText("Note")).toBeNull();
    expect(card.queryByText("—")).toBeNull();
  });

  it("keeps a column with a value of a group from a server", async () => {
    await renderServerGroup({ ...EMPTY_GROUP, team: "red" });
    const card = getGroupRow();

    expect(card.getByText("Team")).toBeDefined();
    expect(card.getByText("red")).toBeDefined();
  });

  it("stays as an empty cell of a server group in the table layout", async () => {
    const { cellText } = await renderServerGroup(EMPTY_GROUP, "table");

    expect(cellText("name")).toBe("");
    expect(cellText("note")).toBe("");
  });

  it("is left out without a dash for a group that the table makes", () => {
    renderCards(BY_CITY);
    const card = getGroupRow();

    expect(card.queryByText("Team")).toBeNull();
    expect(card.queryByText("—")).toBeNull();
  });
});

describe("a column without a value on a tree row with children", () => {
  const TREE_WITH_NOTE: Partial<DataTableProps<Person>> = {
    ...TREE,
    columns: NOTE_COLUMNS,
  };

  it("shows the dash on a card", () => {
    const { api } = renderCards(TREE_WITH_NOTE);

    expect(getRow(api(), 1).getByText("Note")).toBeDefined();
    expect(api().getCellElement(1, "note")?.textContent).toContain("—");
  });

  it("stays blank in the table layout", () => {
    const { api } = renderCards({ ...TREE_WITH_NOTE, layout: "table" });

    expect(api().getCellElement(1, "note")?.textContent).toBe("");
  });
});
