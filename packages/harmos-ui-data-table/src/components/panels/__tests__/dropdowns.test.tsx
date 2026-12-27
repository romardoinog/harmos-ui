import { createRef, type ReactNode, StrictMode } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { type ComputedColumn } from "../../../features/computed-columns/types";
import { type FormulaFunction } from "../../../features/formulas/types";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type PanelName } from "../../../types/state";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Item = { id: number; name: string; price: number; qty: number };

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, name: "Apple", price: 10, qty: 3 },
  { id: 2, name: "Pear", price: 7, qty: 5 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
  { field: "price", headerName: "Price", type: "number" },
  { field: "qty", headerName: "Qty", type: "number" },
];

const SUM: ComputedColumn = {
  field: "sum",
  headerName: "Sum",
  formula: "=price*qty",
  type: "number",
};

const ZED_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  "ZED_ONE",
  "ZED_TWO",
].map((functionName) => ({
  functionName,
  minArgs: 1,
  maxArgs: 1,
  signature: `${functionName}(value)`,
  apply: () => 1,
}));

const FILTERS_BUTTON = new RegExp(`^${PANELS_LABELS.filters}`);

const PANELS: ReadonlyArray<{
  panel: PanelName;
  title: string;
  button: string | RegExp;
}> = [
  {
    panel: "columns",
    title: PANELS_LABELS.columns,
    button: PANELS_LABELS.columns,
  },
  { panel: "filters", title: PANELS_LABELS.filters, button: FILTERS_BUTTON },
  { panel: "pivot", title: PANELS_LABELS.pivot, button: PANELS_LABELS.pivot },
];

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

/** The table with a part of the page before it, for a press around the table. */
function renderTable(
  props: Partial<DataTableProps<Item>> = {},
  around: ReactNode = null,
) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <>
      {around}
      <p>Around the table</p>
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        showToolbar
        apiRef={apiRef}
        {...props}
      />
    </>,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user };
}

const openPanel = (api: () => DataTableApi<Item>) => api().getState().openPanel;

const queryDialog = (name: string) => screen.queryByRole("dialog", { name });

const findDialog = (name: string) => screen.findByRole("dialog", { name });

const button = (name: string | RegExp) => screen.getByRole("button", { name });

const cell = (name: string) => screen.getByRole("gridcell", { name });

/** Gives a part that would close or open again the time to do so. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

const expectGone = (name: string) =>
  waitFor(() => expect(queryDialog(name)).toBeNull());

function getRoot() {
  const root = document.querySelector<HTMLElement>("[data-table-root]");
  if (root === null) throw new Error("no [data-table-root]");
  return root;
}

/** The hidden box in the table that a dropdown without a lasting button stands at. */
function getPanelPlace() {
  const place = document.querySelector<HTMLElement>("[data-panel-place]");
  if (place === null) throw new Error("no [data-panel-place]");
  return place;
}

/** Only the press: a whole click would also move the focus by itself. */
const pressAround = () =>
  fireEvent.pointerDown(screen.getByText("Around the table"));

/** Opens a list or a menu with the given control, and takes the option. */
async function choose(user: UserEvent, control: HTMLElement, option: string) {
  if (control instanceof HTMLSelectElement) {
    await user.selectOptions(control, option);
    return;
  }
  await user.click(control);
  await user.click(await screen.findByRole("option", { name: option }));
}

describe("panel dropdowns", () => {
  it.each(PANELS)(
    "shows the $panel panel as a dialog in a portal, without a title and a close button",
    async ({ panel, title, button: name }) => {
      const { api, user } = renderTable();

      await user.click(button(name));

      const dialog = await findDialog(title);
      expect(openPanel(api)).toBe(panel);
      expect(getRoot().contains(dialog)).toBe(false);
      expect(getRoot().querySelector("section")).toBeNull();
      const shownTitles = within(dialog)
        .queryAllByText(title)
        .filter((element) => !element.classList.contains("sr-only"));
      expect(shownTitles).toEqual([]);
      expect(
        within(dialog).queryByRole("button", { name: /^close/i }),
      ).toBeNull();
      expect(within(dialog).queryByRole("separator")).toBeNull();
    },
  );

  it.each(PANELS)(
    "marks the $panel trigger and closes with a second click on it",
    async ({ title, button: name }) => {
      const { api, user } = renderTable();
      const trigger = button(name);
      expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");

      await user.click(trigger);
      await findDialog(title);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");

      await user.click(trigger);
      await expectGone(title);
      await settle();

      expect(queryDialog(title)).toBeNull();
      expect(openPanel(api)).toBeNull();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    },
  );

  it.each(PANELS)(
    "closes the $panel panel with a press on a cell",
    async ({ title, button: name }) => {
      const { api, user } = renderTable();
      const outside = cell("Apple");
      await user.click(button(name));
      await findDialog(title);

      await user.click(outside);

      await expectGone(title);
      expect(openPanel(api)).toBeNull();
    },
  );

  it.each(PANELS)(
    "closes the $panel panel with a press on the page around the table",
    async ({ title, button: name }) => {
      const { api, user } = renderTable();
      const outside = screen.getByText("Around the table");
      await user.click(button(name));
      await findDialog(title);

      await user.click(outside);

      await expectGone(title);
      expect(openPanel(api)).toBeNull();
    },
  );

  it.each(PANELS)(
    "keeps the $panel panel open with a press inside",
    async ({ panel, title, button: name }) => {
      const { api, user } = renderTable();
      await user.click(button(name));
      const dialog = await findDialog(title);

      await user.click(dialog);
      await settle();

      expect(queryDialog(title)).not.toBeNull();
      expect(openPanel(api)).toBe(panel);
    },
  );

  it.each(PANELS)(
    "keeps the $panel panel open with a press on the scrollbar of its dialog",
    async ({ panel, title, button: name }) => {
      const { api, user } = renderTable();
      await user.click(button(name));
      const dialog = await findDialog(title);
      expect(dialog.classList.contains("overflow-y-auto")).toBe(true);

      // A press on a scrollbar has the element that scrolls as its target.
      fireEvent.pointerDown(dialog);
      await settle();

      expect(queryDialog(title)).toBe(dialog);
      expect(openPanel(api)).toBe(panel);
    },
  );

  it.each(PANELS)(
    "does not give the focus back to the $panel trigger after a press outside",
    async ({ title, button: name }) => {
      const { api, user } = renderTable();
      const trigger = button(name);
      await user.click(trigger);
      const dialog = await findDialog(title);
      await waitFor(() =>
        expect(dialog.contains(document.activeElement)).toBe(true),
      );

      pressAround();

      // A press that is not on a button closes at once, without a wait for its click.
      expect(openPanel(api)).toBeNull();
      await expectGone(title);
      await settle();
      expect(document.activeElement).not.toBe(trigger);
    },
  );

  it("applies a text that still waits in a filter field with a press outside", async () => {
    const { api, user } = renderTable({
      // Longer than the test runs, so only the close of the panel can apply the text.
      filterDebounceMs: 60_000,
      initialState: {
        filter: {
          filterModel: {
            items: [{ id: 1, field: "name", operator: "contains" }],
          },
        },
      },
    });
    await user.click(button(FILTERS_BUTTON));
    const dialog = await findDialog(PANELS_LABELS.filters);
    await user.type(
      within(dialog).getByRole("textbox", { name: PANELS_LABELS.filterValue }),
      "pear",
    );

    pressAround();

    await expectGone(PANELS_LABELS.filters);
    await waitFor(() =>
      expect(api().getFilterModel().items[0]?.value).toBe("pear"),
    );
  });

  it("keeps the columns panel open while a person hides a column", async () => {
    const { user } = renderTable();
    await user.click(button(PANELS_LABELS.columns));
    const dialog = within(await findDialog(PANELS_LABELS.columns));
    const toggle =
      dialog.queryByRole("checkbox", { name: "Qty" }) ??
      dialog.getByRole("switch", { name: "Qty" });

    await user.click(toggle);
    await settle();

    expect(queryDialog(PANELS_LABELS.columns)).not.toBeNull();
    expect(
      screen.queryByRole("columnheader", { name: /^Qty/, hidden: true }),
    ).toBeNull();
  });

  it("keeps the filters panel open while a person picks from the list of a column", async () => {
    const { api, user } = renderTable();
    await user.click(button(FILTERS_BUTTON));
    const dialog = await findDialog(PANELS_LABELS.filters);

    await choose(
      user,
      within(dialog).getByRole("combobox", {
        name: PANELS_LABELS.filterColumnField,
      }),
      "Price",
    );
    await settle();

    expect(queryDialog(PANELS_LABELS.filters)).not.toBeNull();
    expect(openPanel(api)).toBe("filters");
    expect(api().getFilterModel().items[0]?.field).toBe("price");
  });

  it("keeps the pivot panel open while a person picks from the menu of a field", async () => {
    const { api, user } = renderTable();
    await user.click(button(PANELS_LABELS.pivot));
    const dialog = await findDialog(PANELS_LABELS.pivot);
    const [fieldMenu] = within(dialog).getAllByRole("button", {
      name: PANELS_LABELS.pivotFieldMenu("Name"),
    });
    if (fieldMenu === undefined) throw new Error("no field menu");

    await user.click(fieldMenu);
    await user.click(
      await screen.findByRole("menuitem", { name: PANELS_LABELS.addToRows }),
    );
    await settle();

    expect(queryDialog(PANELS_LABELS.pivot)).not.toBeNull();
    expect(openPanel(api)).toBe("pivot");
    expect(
      api()
        .getPivotModel()
        .rows.map(({ field }) => field),
    ).toEqual(["name"]);
  });

  it("closes one panel and opens the other one with a click on another trigger", async () => {
    const { api, user } = renderTable();
    const columns = button(PANELS_LABELS.columns);
    const pivot = button(PANELS_LABELS.pivot);
    await user.click(columns);
    await findDialog(PANELS_LABELS.columns);

    await user.click(pivot);

    await findDialog(PANELS_LABELS.pivot);
    await expectGone(PANELS_LABELS.columns);
    await settle();
    expect(queryDialog(PANELS_LABELS.pivot)).not.toBeNull();
    expect(openPanel(api)).toBe("pivot");
    expect(columns.getAttribute("aria-expanded")).toBe("false");
    expect(pivot.getAttribute("aria-expanded")).toBe("true");
  });

  it.each<{
    panel: PanelName;
    title: string;
    button: string | RegExp;
    role: "searchbox" | "textbox";
    field: string;
  }>([
    {
      panel: "columns",
      title: PANELS_LABELS.columns,
      button: PANELS_LABELS.columns,
      role: "searchbox",
      field: PANELS_LABELS.searchColumns,
    },
    {
      panel: "filters",
      title: PANELS_LABELS.filters,
      button: FILTERS_BUTTON,
      role: "textbox",
      field: PANELS_LABELS.filterValue,
    },
    {
      panel: "pivot",
      title: PANELS_LABELS.pivot,
      button: PANELS_LABELS.pivot,
      role: "searchbox",
      field: PANELS_LABELS.searchFields,
    },
  ])(
    "moves the focus into the $panel panel and gives it back on Escape",
    async ({ title, button: name, role, field }) => {
      const { api, user } = renderTable();
      const trigger = button(name);

      await user.click(trigger);
      const dialog = await findDialog(title);
      await waitFor(() =>
        expect(document.activeElement).toBe(
          within(dialog).getByRole(role, { name: field }),
        ),
      );
      await user.keyboard("{Escape}");

      await expectGone(title);
      await waitFor(() => expect(document.activeElement).toBe(trigger));
      expect(openPanel(api)).toBeNull();
    },
  );

  it.each(PANELS)(
    "shows the $panel panel of the initial state and takes no focus",
    async ({ panel, title }) => {
      const { api } = renderTable({ initialState: { openPanel: panel } });

      const dialog = await findDialog(title);
      await settle();

      expect(openPanel(api)).toBe(panel);
      expect(dialog.contains(document.activeElement)).toBe(false);
      expect(document.activeElement).toBe(document.body);
    },
  );

  it.each(PANELS)(
    "opens the $panel panel that waited for the columns without taking the focus, and takes it after a person opens it again",
    async ({ panel, title, button: name }) => {
      const user = userEvent.setup();
      const apiRef = createRef<DataTableApi<Item>>();
      const draw = (columns: ReadonlyArray<DataTableColumn<Item>>) => (
        <>
          <input aria-label="Outside" />
          <DataTable
            label="Items"
            rows={ITEMS}
            columns={columns}
            showToolbar
            apiRef={apiRef}
            initialState={{ openPanel: panel }}
          />
        </>
      );
      const { rerender } = render(draw([]));
      const outside = screen.getByRole("textbox", { name: "Outside" });
      act(() => outside.focus());
      await settle();
      expect(queryDialog(title)).toBeNull();

      rerender(draw(COLUMNS));
      const dialog = await findDialog(title);
      await settle();

      expect(apiRef.current?.getState().openPanel).toBe(panel);
      expect(dialog.contains(document.activeElement)).toBe(false);
      expect(document.activeElement).toBe(outside);

      await user.click(button(name));
      await expectGone(title);
      await settle();
      await user.click(button(name));
      const again = await findDialog(title);

      await waitFor(() =>
        expect(again.contains(document.activeElement)).toBe(true),
      );
    },
  );

  it.each(PANELS)(
    "opens and closes the $panel panel through the api",
    async ({ panel, title }) => {
      const { api } = renderTable();

      act(() => api().showPanel(panel));
      await findDialog(title);
      expect(openPanel(api)).toBe(panel);

      act(() => api().hidePanel());
      await expectGone(title);
      expect(openPanel(api)).toBeNull();
    },
  );

  it.each(PANELS)(
    "opens the $panel panel without a toolbar",
    async ({ panel, title }) => {
      const { api, user } = renderTable({ showToolbar: false });

      act(() => api().showPanel(panel));
      const dialog = await findDialog(title);
      expect(getRoot().contains(dialog)).toBe(false);

      await user.click(cell("Apple"));
      await expectGone(title);
      expect(openPanel(api)).toBeNull();
    },
  );

  it.each([
    {
      item: HEADER_LABELS.manageColumns,
      panel: "columns",
      title: PANELS_LABELS.columns,
    },
    {
      item: HEADER_LABELS.filterColumn,
      panel: "filters",
      title: PANELS_LABELS.filters,
    },
  ])(
    "keeps the $panel panel open that the column menu opens without a toolbar",
    async ({ item, panel, title }) => {
      const { api, user } = renderTable({ showToolbar: false });

      await user.click(button(HEADER_LABELS.columnMenu("Name")));
      await user.click(await screen.findByRole("menuitem", { name: item }));
      await findDialog(title);
      await settle();

      expect(queryDialog(title)).not.toBeNull();
      expect(openPanel(api)).toBe(panel);
    },
  );

  it.each([
    { panel: "columns", slot: "columnsPanel", title: PANELS_LABELS.columns },
    { panel: "filters", slot: "filterPanel", title: PANELS_LABELS.filters },
    { panel: "pivot", slot: "pivotPanel", title: PANELS_LABELS.pivot },
  ] as const)(
    "puts the own $slot into the dropdown",
    async ({ panel, slot, title }) => {
      renderTable({
        initialState: { openPanel: panel },
        slots: { [slot]: () => <p>Own panel</p> },
      });

      const dialog = await findDialog(title);

      expect(within(dialog).getByText("Own panel")).toBeDefined();
    },
  );
});

/** Safari gives a clicked button no focus, which `getsFocus: false` stands for. */
const APP_BUTTONS = [
  { way: "without a toolbar", showToolbar: false, getsFocus: true },
  {
    way: "without a toolbar, from a button that gets no focus",
    showToolbar: false,
    getsFocus: false,
  },
  {
    way: "with a toolbar, from a button that gets no focus",
    showToolbar: true,
    getsFocus: false,
  },
];

/** Elements outside of the table that can close a dropdown with their own click. */
const ELSEWHERE: ReadonlyArray<{
  kind: string;
  draw: (onClick: () => void) => ReactNode;
}> = [
  {
    kind: "a button",
    draw: (onClick) => (
      <button type="button" onClick={onClick}>
        Elsewhere
      </button>
    ),
  },
  {
    kind: "an element with the role button",
    draw: (onClick) => (
      <div role="button" tabIndex={0} onClick={onClick} onKeyDown={onClick}>
        Elsewhere
      </div>
    ),
  },
  {
    kind: "a switch",
    draw: (onClick) => (
      <div
        role="switch"
        aria-checked={false}
        tabIndex={0}
        onClick={onClick}
        onKeyDown={onClick}
      >
        Elsewhere
      </div>
    ),
  },
];

describe("panel dropdowns and a button outside of them", () => {
  it.each(ELSEWHERE)(
    "closes with a press on $kind only after the handler of its click",
    async ({ draw }) => {
      const openAtClick: Array<unknown> = [];
      const table = renderTable(
        {},
        draw(() => openAtClick.push(openPanel(table.api))),
      );
      await table.user.click(button(PANELS_LABELS.columns));
      const dialog = await findDialog(PANELS_LABELS.columns);
      const elsewhere = screen.getByText("Elsewhere");

      fireEvent.pointerDown(elsewhere);
      await settle();

      expect(queryDialog(PANELS_LABELS.columns)).toBe(dialog);
      expect(openPanel(table.api)).toBe("columns");

      fireEvent.click(elsewhere);

      await expectGone(PANELS_LABELS.columns);
      expect(openAtClick).toEqual(["columns"]);
      expect(openPanel(table.api)).toBeNull();
    },
  );

  it("stays open with a click inside after a press on a button that ends without a click", async () => {
    const { api, user } = renderTable({}, <button type="button">Away</button>);
    await user.click(button(PANELS_LABELS.columns));
    const dialog = await findDialog(PANELS_LABELS.columns);

    fireEvent.pointerDown(button("Away"));
    await user.click(dialog);
    await settle();

    expect(queryDialog(PANELS_LABELS.columns)).toBe(dialog);
    expect(openPanel(api)).toBe("columns");
  });
});

describe("panel dropdowns with a button of the app", () => {
  it.each(
    APP_BUTTONS.flatMap((way) => PANELS.map((item) => ({ ...item, ...way }))),
  )(
    "opens and closes the $panel panel of a table $way",
    async ({ panel, title, showToolbar, getsFocus }) => {
      const user = userEvent.setup();
      const apiRef = createRef<DataTableApi<Item>>();
      const api = () => {
        if (apiRef.current == null) throw new Error("no api");
        return apiRef.current;
      };
      function toggle() {
        if (openPanel(api) == null) api().showPanel(panel);
        else api().hidePanel();
      }
      render(
        <>
          <button
            type="button"
            onClick={toggle}
            onMouseDown={(event) => {
              if (!getsFocus) event.preventDefault();
            }}
          >
            <span>Toggle panel</span>
          </button>
          <DataTable
            label="Items"
            rows={ITEMS}
            columns={COLUMNS}
            showToolbar={showToolbar}
            apiRef={apiRef}
          />
        </>,
      );
      // The press lands on the text inside of the button.
      const press = () => user.click(screen.getByText("Toggle panel"));

      await press();
      await findDialog(title);
      expect(openPanel(api)).toBe(panel);

      await press();
      await expectGone(title);
      await settle();

      expect(queryDialog(title)).toBeNull();
      expect(openPanel(api)).toBeNull();
      if (!getsFocus) {
        const appButton = button("Toggle panel");
        expect(document.activeElement).not.toBe(appButton);
      }
    },
  );
});

describe("panel dropdown of a table around one with a toolbar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** The table around an element, not one inside of it. */
  function getTableOf(element: Element) {
    const root = element.closest<HTMLElement>("[data-table-root]");
    if (root === null) throw new Error("no table around the element");
    return root;
  }

  it("stands at its own place, and gives no button of the inner table the focus on Escape", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Item>>();
    const api = () => {
      if (apiRef.current == null) throw new Error("no api");
      return apiRef.current;
    };
    render(
      <DataTable
        label="Outer"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        getDetailPanelContent={() => (
          <DataTable label="Inner" rows={ITEMS} columns={COLUMNS} showToolbar />
        )}
      />,
    );
    act(() => api().toggleDetailPanel(1));
    const outer = getTableOf(screen.getByRole("grid", { name: "Outer" }));
    const inner = getTableOf(screen.getByRole("grid", { name: "Inner" }));
    const innerTrigger = within(inner).getByRole("button", {
      name: PANELS_LABELS.columns,
    });
    const place = Array.from(outer.querySelectorAll("[data-panel-place]")).find(
      (element) => getTableOf(element) === outer,
    );
    if (place === undefined) throw new Error("no place in the outer table");
    // jsdom has no layout, but the dropdown measures the element that it stands at.
    const measure = vi.spyOn(Element.prototype, "getBoundingClientRect");

    act(() => api().showPanel("columns"));
    const dialog = await findDialog(PANELS_LABELS.columns);
    await waitFor(() =>
      expect(dialog.contains(document.activeElement)).toBe(true),
    );

    await waitFor(() => expect(measure.mock.contexts).toContain(place));
    expect(measure.mock.contexts).not.toContain(innerTrigger);

    await user.keyboard("{Escape}");
    await expectGone(PANELS_LABELS.columns);
    await settle();

    expect(inner.contains(document.activeElement)).toBe(false);
  });
});

describe("panel dropdown of the empty overlay", () => {
  it("stands at a hidden box of the table, and stays open while its button goes away", async () => {
    const { api, user } = renderTable({
      showToolbar: false,
      initialState: {
        columns: {
          columnVisibilityModel: { name: false, price: false, qty: false },
        },
      },
    });

    await user.click(button(ROWS_LABELS.showColumns));
    const dialog = await findDialog(PANELS_LABELS.columns);
    const place = getPanelPlace();
    expect(getRoot().contains(place)).toBe(true);
    expect(place.getAttribute("aria-hidden")).toBe("true");

    const inDialog = within(dialog);
    await user.click(
      inDialog.queryByRole("checkbox", { name: "Name" }) ??
        inDialog.getByRole("switch", { name: "Name" }),
    );
    await settle();

    expect(
      screen.queryByRole("button", { name: ROWS_LABELS.showColumns }),
    ).toBeNull();
    expect(queryDialog(PANELS_LABELS.columns)).toBe(dialog);
    expect(openPanel(api)).toBe("columns");
    expect(getPanelPlace()).toBe(place);
  });
});

describe("panel dropdowns in StrictMode", () => {
  it.each<{
    title: string;
    button: string | RegExp;
    role: "searchbox" | "textbox";
    field: string;
  }>([
    {
      title: PANELS_LABELS.filters,
      button: FILTERS_BUTTON,
      role: "textbox",
      field: PANELS_LABELS.filterValue,
    },
    {
      title: PANELS_LABELS.columns,
      button: PANELS_LABELS.columns,
      role: "searchbox",
      field: PANELS_LABELS.searchColumns,
    },
  ])(
    "puts the focus into the $field field after a click on the $title trigger",
    async ({ title, button: name, role, field }) => {
      const user = userEvent.setup();
      render(
        <StrictMode>
          <DataTable
            label="Items"
            rows={ITEMS}
            columns={COLUMNS}
            showToolbar
            initialState={{
              filter: {
                filterModel: {
                  items: [
                    {
                      id: 1,
                      field: "name",
                      operator: "contains",
                      value: "p",
                    },
                  ],
                },
              },
            }}
          />
        </StrictMode>,
      );

      await user.click(button(name));
      const dialog = await findDialog(title);
      await settle();

      expect(document.activeElement).toBe(
        within(dialog).getByRole(role, { name: field }),
      );
    },
  );

  it.each(PANELS)(
    "shows the $panel panel of the initial state and takes no focus",
    async ({ panel, title }) => {
      const apiRef = createRef<DataTableApi<Item>>();
      render(
        <StrictMode>
          <DataTable
            label="Items"
            rows={ITEMS}
            columns={COLUMNS}
            showToolbar
            apiRef={apiRef}
            initialState={{ openPanel: panel }}
          />
        </StrictMode>,
      );

      await findDialog(title);
      await settle();

      expect(apiRef.current?.getState().openPanel).toBe(panel);
      expect(document.activeElement).toBe(document.body);
    },
  );
});

describe("computed column dropdown", () => {
  const NEW = EDITING_LABELS.newComputedColumn;

  function renderComputed(props: Partial<DataTableProps<Item>> = {}) {
    const onChange = vi.fn<(next: ReadonlyArray<ComputedColumn>) => void>();
    const table = renderTable({
      initialState: { computedColumns: { model: [SUM] } },
      onComputedColumnsChange: onChange,
      disableFormulaAutocomplete: true,
      ...props,
    });
    return { ...table, onChange };
  }

  const getTrigger = () => button(HEADER_LABELS.addComputedColumn);

  const titleField = () =>
    screen.getByRole("textbox", { name: EDITING_LABELS.computedColumnTitle });

  const formulaField = () =>
    screen.getByLabelText(EDITING_LABELS.computedColumnFormula, {
      selector: "input, textarea",
    });

  /** Opens the dropdown of a new column from its trigger. */
  async function open(user: UserEvent) {
    const trigger = getTrigger();
    await user.click(trigger);
    const dialog = await findDialog(NEW);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    return { trigger, dialog };
  }

  it("opens a dialog with its heading, fields and buttons from the trigger", async () => {
    const { user } = renderComputed();
    const trigger = getTrigger();
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    const { dialog } = await open(user);

    const inDialog = within(dialog);
    expect(inDialog.getByRole("heading", { name: NEW })).toBeDefined();
    expect(dialog.contains(titleField())).toBe(true);
    expect(dialog.contains(formulaField())).toBe(true);
    expect(
      inDialog.getByRole("combobox", {
        name: EDITING_LABELS.computedColumnType,
      }),
    ).toBeDefined();
    expect(
      inDialog.getByRole("textbox", {
        name: EDITING_LABELS.computedColumnDescription,
      }),
    ).toBeDefined();
    for (const name of [EDITING_LABELS.cancel, EDITING_LABELS.save]) {
      expect(inDialog.getByRole("button", { name })).toBeDefined();
    }
  });

  it("closes the editor of an existing column with a press outside", async () => {
    const { api, user, onChange } = renderComputed();
    const outside = cell("Apple");
    const name = EDITING_LABELS.computedColumn;
    act(() => api().showComputedColumnEditor("sum"));
    const dialog = await findDialog(name);
    expect(within(dialog).getByRole("heading", { name })).toBeDefined();
    await user.clear(formulaField());
    await user.type(formulaField(), "=price+qty");

    await user.click(outside);

    await expectGone(name);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each<{
    way: string;
    saves: number;
    close: (user: UserEvent, trigger: HTMLElement) => Promise<void>;
  }>([
    {
      way: "a press on a cell",
      saves: 0,
      close: (user) => user.click(cell("Apple")),
    },
    {
      way: "a press around the table",
      saves: 0,
      close: (user) => user.click(screen.getByText("Around the table")),
    },
    { way: "Escape", saves: 0, close: (user) => user.keyboard("{Escape}") },
    {
      way: "Cancel",
      saves: 0,
      close: (user) => user.click(button(EDITING_LABELS.cancel)),
    },
    {
      way: "Save",
      saves: 1,
      close: (user) => user.click(button(EDITING_LABELS.save)),
    },
    {
      way: "a second click on the trigger",
      saves: 0,
      close: (user, trigger) => user.click(trigger),
    },
  ])("closes with $way", async ({ saves, close }) => {
    const { user, onChange } = renderComputed();
    const { trigger } = await open(user);
    await user.type(titleField(), "Total");
    await user.type(formulaField(), "=price");

    await close(user, trigger);

    await expectGone(NEW);
    await settle();
    expect(queryDialog(NEW)).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(onChange).toHaveBeenCalledTimes(saves);
  });

  it.each<{
    way: string;
    isBack: boolean;
    close: (user: UserEvent) => Promise<void> | void;
  }>([
    {
      way: "Escape",
      isBack: true,
      close: (user) => user.keyboard("{Escape}"),
    },
    {
      way: "a press outside",
      isBack: false,
      close: () => void pressAround(),
    },
  ])(
    "gives the focus back to the trigger after $way: $isBack",
    async ({ isBack, close }) => {
      const { user } = renderComputed();
      const { trigger, dialog } = await open(user);
      await waitFor(() =>
        expect(dialog.contains(document.activeElement)).toBe(true),
      );

      await close(user);

      await expectGone(NEW);
      await settle();
      expect(document.activeElement === trigger).toBe(isBack);
    },
  );

  it("stays open with a press on the scrollbar of its dialog", async () => {
    const { user } = renderComputed();
    const { dialog } = await open(user);
    expect(dialog.classList.contains("overflow-y-auto")).toBe(true);

    fireEvent.pointerDown(dialog);
    await settle();

    expect(queryDialog(NEW)).toBe(dialog);
  });

  it("stays open with a press in the list of the type", async () => {
    const { user } = renderComputed();
    const { dialog } = await open(user);

    await choose(
      user,
      within(dialog).getByRole("combobox", {
        name: EDITING_LABELS.computedColumnType,
      }),
      EDITING_LABELS.computedColumnTypes.string,
    );
    await settle();

    expect(queryDialog(NEW)).not.toBeNull();
  });

  it.each([
    { menu: EDITING_LABELS.insertField },
    { menu: EDITING_LABELS.insertFunction },
  ])("stays open with a press in the menu $menu", async ({ menu }) => {
    const { user } = renderComputed();
    const { dialog } = await open(user);

    await user.click(within(dialog).getByRole("button", { name: menu }));
    const [item] = await screen.findAllByRole("menuitem");
    if (item === undefined) throw new Error("no menu item");
    await user.click(item);
    await settle();

    expect(queryDialog(NEW)).not.toBeNull();
  });

  it("stays open with a press in the formula suggestions", async () => {
    const { user } = renderComputed({
      disableFormulaAutocomplete: false,
      formulaFunctions: ZED_FUNCTIONS,
    });
    await open(user);
    await user.type(formulaField(), "=ZED");
    const list = await screen.findByRole("listbox", {
      name: EDITING_LABELS.formulaSuggestions,
    });
    const [option] = within(list).getAllByRole("option");
    if (option === undefined) throw new Error("no suggestion");

    await user.click(option);
    await settle();

    expect(queryDialog(NEW)).not.toBeNull();
  });
});
