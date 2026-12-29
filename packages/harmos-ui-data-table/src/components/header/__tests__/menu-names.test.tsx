import { createRef } from "react";
import { MenuItem } from "@romardoinog/harmos-ui/Menu";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { type PivotModel } from "../../../features/pivoting/types";
import { ActionsCell, ActionsCellItem, DataTable } from "../../../index";
import french from "../../../locales/french";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Sale = {
  id: number;
  team: string;
  size: string;
  temperature: string;
  cups: number;
};

type SaleProps = Partial<DataTableProps<Sale>>;

const SMALL_HOT: Sale = {
  id: 1,
  team: "red",
  size: "Small",
  temperature: "Hot",
  cups: 1,
};

const LARGE_ICED: Sale = {
  id: 2,
  team: "blue",
  size: "Large",
  temperature: "Iced",
  cups: 2,
};

const OTHER_COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "size", headerName: "Size" },
  { field: "temperature", headerName: "Temperature" },
  { field: "cups", headerName: "Cups", type: "number" },
];

const withTeamTitle = (
  headerName: string,
): ReadonlyArray<DataTableColumn<Sale>> => [
  { field: "team", headerName },
  ...OTHER_COLUMNS,
];

const PIVOT: PivotModel = {
  rows: [{ field: "team" }],
  columns: [{ field: "size" }, { field: "temperature" }],
  values: [{ field: "cups", aggFunc: "sum" }],
};

const LAYOUTS = [
  { layout: "table" as const, place: "a table with titles" },
  { layout: "cards" as const, place: "cards" },
];

afterEach(cleanup);

/** Stands in for the items that an app gives to the column menu. */
const OwnItems = ({ field }: { field: string }) => (
  <MenuItem>Own item of {field}</MenuItem>
);

function renderSales(props: SaleProps = {}) {
  const apiRef = createRef<DataTableApi<Sale>>();
  const build = (nextProps: SaleProps) => (
    <DataTable<Sale>
      label="Sales"
      rows={[SMALL_HOT, LARGE_ICED]}
      columns={withTeamTitle("Team")}
      layout="table"
      showToolbar
      apiRef={apiRef}
      {...nextProps}
    />
  );
  const view = render(build(props));
  const api = () => {
    if (apiRef.current == null) throw new Error("the table gave no api");
    return apiRef.current;
  };
  return {
    api,
    user: userEvent.setup(),
    rerenderSales: (nextProps: SaleProps) => view.rerender(build(nextProps)),
  };
}

const button = (name: string) => screen.getByRole("button", { name });

const findMenu = (name: string) => screen.findByRole("menu", { name });

const menuClosed = () =>
  waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

interface Opener {
  user: UserEvent;
  api: () => DataTableApi<Sale>;
}

describe("the name of the column menu in a table with titles", () => {
  it.each<{ way: string; open: (opener: Opener) => Promise<void> }>([
    {
      way: "the button in the title",
      open: ({ user }) => user.click(button("Team column menu")),
    },
    {
      way: "Ctrl and Enter on the title",
      open: async ({ user, api }) => {
        act(() => api().setColumnHeaderFocus("team"));
        await user.keyboard("{Control>}{Enter}{/Control}");
      },
    },
    {
      way: "`showColumnMenu`",
      open: async ({ api }) => act(() => api().showColumnMenu("team")),
    },
  ])("holds the title of the column if $way opens it", async ({ open }) => {
    const { user, api } = renderSales();

    await open({ user, api });

    expect(await findMenu("Team column menu")).toBeDefined();
  });

  it("holds the title of the column if `disableColumnMenu` takes the button away", async () => {
    const { api } = renderSales({ disableColumnMenu: true });
    expect(
      screen.queryByRole("button", { name: "Team column menu" }),
    ).toBeNull();

    act(() => api().showColumnMenu("team"));

    expect(await findMenu("Team column menu")).toBeDefined();
  });

  it("holds the title of the second column after the menu of the first one closed", async () => {
    const { user } = renderSales();
    await user.click(button("Team column menu"));
    expect(await findMenu("Team column menu")).toBeDefined();
    await user.keyboard("{Escape}");
    await menuClosed();

    await user.click(button("Size column menu"));

    expect(await findMenu("Size column menu")).toBeDefined();
  });

  it("holds the groups of a pivot column before its title", async () => {
    const { user, api } = renderSales({ pivotActive: true, pivotModel: PIVOT });
    const pivotFields = api()
      .getVisibleColumns()
      .filter(({ headerName }) => headerName === "Cups")
      .map(({ field }) => field);
    expect(pivotFields).toHaveLength(2);
    const [firstField = "", secondField = ""] = pivotFields;
    // The groups stand above the title, so the button in it names the title alone.
    const pivotButton = (field: string) => {
      const title = api().getColumnHeaderElement(field);
      if (title == null) throw new Error(`no title for ${field}`);
      return within(title).getByRole("button", { name: "Cups column menu" });
    };

    // The pivot sorts its groups in ascending order, so Large comes before Small.
    await user.click(pivotButton(firstField));
    expect(await findMenu("Large · Iced · Cups column menu")).toBeDefined();
    await user.keyboard("{Escape}");
    await menuClosed();

    await user.click(pivotButton(secondField));
    expect(await findMenu("Small · Hot · Cups column menu")).toBeDefined();
    await user.keyboard("{Escape}");
    await menuClosed();

    // The column of the row groups stands under no group of the pivot.
    await user.click(button("Team column menu"));
    expect(await findMenu("Team column menu")).toBeDefined();
  });

  it("is French with the French texts", async () => {
    const { user } = renderSales({ localeText: french });

    await user.click(button("Menu de la colonne Team"));

    expect(await findMenu("Menu de la colonne Team")).toBeDefined();
  });
});

describe("the name of the column menu in cards", () => {
  it("holds the title of the column", async () => {
    const { api } = renderSales({ layout: "cards" });

    act(() => api().showColumnMenu("team"));

    expect(await findMenu("Team column menu")).toBeDefined();
  });

  it("holds the groups of a pivot column before its title", async () => {
    const { api } = renderSales({
      layout: "cards",
      rows: [SMALL_HOT],
      pivotActive: true,
      pivotModel: PIVOT,
    });
    const column = api()
      .getVisibleColumns()
      .find(({ headerName }) => headerName === "Cups");
    if (column === undefined) throw new Error("the pivot made no column");

    act(() => api().showColumnMenu(column.field));

    expect(await findMenu("Small · Hot · Cups column menu")).toBeDefined();
  });
});

describe.each(LAYOUTS)(
  "the name of the column menu in $place",
  ({ layout }) => {
    it("stays the same with the items of the app from `slots.columnMenu`", async () => {
      const { api } = renderSales({ layout, slots: { columnMenu: OwnItems } });

      act(() => api().showColumnMenu("team"));

      const menu = await findMenu("Team column menu");
      expect(
        within(menu).getByRole("menuitem", { name: "Own item of team" }),
      ).toBeDefined();
    });

    it("follows a new title of the column while the menu is open", async () => {
      const { api, rerenderSales } = renderSales({ layout });
      act(() => api().showColumnMenu("team"));
      expect(await findMenu("Team column menu")).toBeDefined();

      rerenderSales({ layout, columns: withTeamTitle("Club") });

      expect(await findMenu("Club column menu")).toBeDefined();
    });
  },
);

describe("the name of the sort menu", () => {
  it.each(LAYOUTS)("is Sort in $place", async ({ layout }) => {
    const { user } = renderSales({ layout });

    await user.click(button("Sort"));

    expect(await findMenu("Sort")).toBeDefined();
  });
});

describe("the name of the operator menu in a header filter", () => {
  it.each(["Team", "Size"])(
    "holds the title of the column %s",
    async (title) => {
      const { user } = renderSales({ headerFilters: true });

      await user.click(button(`Operator for ${title}`));

      expect(await findMenu(`Operator for ${title}`)).toBeDefined();
    },
  );
});

describe("the name of a menu with a trigger", () => {
  it.each(["Density", "Export"])(
    "is the name of the toolbar button %s",
    async (name) => {
      const { user } = renderSales();

      await user.click(button(name));

      expect(await findMenu(name)).toBeDefined();
    },
  );

  it("is More actions for the menu of `ActionsCell`", async () => {
    const { user } = renderSales({
      rows: [SMALL_HOT],
      columns: [
        { field: "team", headerName: "Team" },
        {
          field: "actions",
          headerName: "Actions",
          type: "actions",
          renderCell: (params) => (
            <ActionsCell {...params}>
              <ActionsCellItem label="Delete" showInMenu />
            </ActionsCell>
          ),
        },
      ],
    });

    await user.click(button("More actions"));

    expect(await findMenu("More actions")).toBeDefined();
  });
});
