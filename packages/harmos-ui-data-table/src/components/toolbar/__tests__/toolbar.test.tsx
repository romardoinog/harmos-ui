import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ColumnsPanelTrigger,
  DataTable,
  DensityMenu,
  ExportCsvTrigger,
  ExportExcelTrigger,
  ExportPrintTrigger,
  FilterPanelTrigger,
  PivotPanelTrigger,
  QuickFilter,
  RedoButton,
  Toolbar,
  ToolbarButton,
  UndoButton,
} from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type PanelName } from "../../../types/state";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 40 },
  { id: 3, name: "Carol", age: 50 },
];

const NAMES = PEOPLE.map((person) => person.name);

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

const FILTERS_BUTTON = new RegExp(`^${PANELS_LABELS.filters}`);

const downloads: Array<string> = [];
const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:table");

beforeEach(() => {
  downloads.length = 0;
  createObjectURL.mockClear();
  // jsdom has no downloads. These stand for the download of the browser.
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: () => {},
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download);
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const frame of document.querySelectorAll("iframe")) frame.remove();
});

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user: userEvent.setup() };
}

const shownNames = () =>
  NAMES.filter(
    (name) => screen.queryByRole("gridcell", { name, hidden: true }) !== null,
  );

const button = (name: string | RegExp) => screen.getByRole("button", { name });

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true" ||
  element.hasAttribute("data-disabled");

const findMenuItem = (name: string) =>
  waitFor(() => {
    const item =
      screen.queryByRole("menuitem", { name }) ??
      screen.queryByRole("menuitemradio", { name }) ??
      screen.queryByRole("menuitemcheckbox", { name });
    if (item === null) throw new Error(`no menu item ${name}`);
    return item;
  });

const readText = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });

/** Replaces `print` of each frame that the export adds to the page. */
function watchPrint() {
  const print = vi.fn();
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLIFrameElement && node.contentWindow) {
          node.contentWindow.print = print;
        }
      }
    }
  });
  observer.observe(document.body, { childList: true });
  return { print, stop: () => observer.disconnect() };
}

function AllTriggers() {
  return (
    <Toolbar>
      <ColumnsPanelTrigger>Choose columns</ColumnsPanelTrigger>
      <FilterPanelTrigger>Choose filters</FilterPanelTrigger>
      <PivotPanelTrigger>Choose pivot</PivotPanelTrigger>
      <DensityMenu />
    </Toolbar>
  );
}

function ThreeButtons() {
  return (
    <Toolbar>
      <ToolbarButton>First</ToolbarButton>
      <ToolbarButton>Second</ToolbarButton>
      <ToolbarButton>Third</ToolbarButton>
    </Toolbar>
  );
}

function MergedTrigger() {
  return (
    <Toolbar>
      <ColumnsPanelTrigger render={<ToolbarButton />}>
        Choose columns
      </ColumnsPanelTrigger>
    </Toolbar>
  );
}

function SearchToolbar() {
  return (
    <Toolbar>
      <QuickFilter />
    </Toolbar>
  );
}

function ExportToolbar() {
  return (
    <Toolbar>
      <ExportCsvTrigger>Save CSV</ExportCsvTrigger>
      <ExportExcelTrigger>Save Excel</ExportExcelTrigger>
      <ExportPrintTrigger>Print table</ExportPrintTrigger>
    </Toolbar>
  );
}

function HistoryToolbar() {
  return (
    <Toolbar>
      <UndoButton />
      <RedoButton />
    </Toolbar>
  );
}

describe("default toolbar", () => {
  it("is a horizontal toolbar with the search, the panels, the export and the actions", () => {
    renderTable({
      toolbarActions: <button type="button">Add person</button>,
    });

    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");
    const inToolbar = within(toolbar);
    for (const name of [
      PANELS_LABELS.columns,
      FILTERS_BUTTON,
      PANELS_LABELS.pivot,
      PANELS_LABELS.export,
    ]) {
      expect(inToolbar.getByRole("button", { name })).toBeDefined();
    }
    expect(
      screen.getByRole("searchbox", { name: PANELS_LABELS.search }),
    ).toBeDefined();
    expect(button("Add person")).toBeDefined();
  });
});

describe("composed toolbar", () => {
  it("replaces the default toolbar with the parts of the app", () => {
    renderTable({ slots: { toolbar: MergedTrigger } });

    expect(button("Choose columns")).toBeDefined();
    expect(
      screen.queryByRole("button", { name: PANELS_LABELS.export }),
    ).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it.each<[string, PanelName]>([
    ["Choose columns", "columns"],
    ["Choose filters", "filters"],
    ["Choose pivot", "pivot"],
  ])("opens and closes a panel with %s", async (name, panel) => {
    const { api, user } = renderTable({ slots: { toolbar: AllTriggers } });
    const trigger = button(name);

    await user.click(trigger);
    expect(api().getState().openPanel).toBe(panel);

    await user.click(trigger);
    await waitFor(() => expect(api().getState().openPanel).toBeNull());
  });

  it.each<[string, Partial<DataTableProps<Person>>, string]>([
    [
      "disableColumnSelector",
      { disableColumnSelector: true },
      "Choose columns",
    ],
    ["disableColumnFilter", { disableColumnFilter: true }, "Choose filters"],
    ["disablePivoting", { disablePivoting: true }, "Choose pivot"],
    [
      "disableDensitySelector",
      { disableDensitySelector: true },
      PANELS_LABELS.density,
    ],
  ])("takes the action away with %s", (_option, props, name) => {
    renderTable({ slots: { toolbar: AllTriggers }, ...props });

    const toolbar = within(screen.getByRole("toolbar"));
    expect(toolbar.getAllByRole("button").length).toBeGreaterThanOrEqual(3);
    const gone = toolbar.queryByRole("button", { name });
    expect(gone === null || isDisabled(gone)).toBe(true);
  });

  it("leaves the buttons of disabled options out of the default toolbar", () => {
    renderTable({
      disableColumnSelector: true,
      disableColumnFilter: true,
      disablePivoting: true,
      disableDensitySelector: true,
    });

    expect(button(PANELS_LABELS.export)).toBeDefined();
    for (const name of [
      PANELS_LABELS.columns,
      FILTERS_BUTTON,
      PANELS_LABELS.pivot,
      PANELS_LABELS.density,
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("merges a trigger and a ToolbarButton into one button", async () => {
    const { api, user } = renderTable({ slots: { toolbar: MergedTrigger } });

    const buttons = screen.getAllByRole("button", { name: "Choose columns" });
    expect(buttons).toHaveLength(1);
    const trigger = button("Choose columns");
    expect(within(trigger).queryByRole("button")).toBeNull();
    await user.click(trigger);

    expect(api().getState().openPanel).toBe("columns");
  });
});

describe("toolbar keyboard", () => {
  it("moves between the buttons with the arrows, Home and End", async () => {
    const { user } = renderTable({ slots: { toolbar: ThreeButtons } });

    await user.tab();
    expect(document.activeElement).toBe(button("First"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(button("Second"));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(button("First"));
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(button("Third"));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(button("First"));
  });

  it("is one Tab stop that keeps the last button", async () => {
    const { user } = renderTable({ slots: { toolbar: ThreeButtons } });

    await user.tab();
    await user.keyboard("{ArrowRight}");
    await user.tab();
    expect(screen.getByRole("toolbar").contains(document.activeElement)).toBe(
      false,
    );
    await user.tab({ shift: true });

    expect(document.activeElement).toBe(button("Second"));
  });
});

describe("quick filter", () => {
  function renderSearch(props: Partial<DataTableProps<Person>> = {}) {
    vi.useFakeTimers();
    const { api } = renderTable(props);
    const box = () =>
      screen.getByRole<HTMLInputElement>("searchbox", {
        name: PANELS_LABELS.search,
      });
    const type = (value: string) =>
      fireEvent.change(box(), { target: { value } });
    const wait = (milliseconds: number) =>
      act(() => {
        vi.advanceTimersByTime(milliseconds);
      });
    const values = () => api().getFilterModel().quickFilterValues ?? [];
    return { api, box, type, wait, values };
  }

  it("filters 150 ms after the last key", () => {
    const { type, wait, values } = renderSearch();

    type("b");
    wait(100);
    type("bo");
    wait(149);
    expect(values()).toEqual([]);
    expect(shownNames()).toEqual(NAMES);
    wait(1);

    expect(values()).toEqual(["bo"]);
    expect(shownNames()).toEqual(["Bob"]);
  });

  it("splits the text on spaces and keeps the rows with every word", () => {
    const { type, wait, values } = renderSearch({
      slots: { toolbar: SearchToolbar },
    });

    type("alice   30 ");
    wait(150);

    expect(values()).toEqual(["alice", "30"]);
    expect(shownNames()).toEqual(["Alice"]);
  });

  it.each<[string, (box: HTMLElement) => void]>([
    ["Escape", (box) => fireEvent.keyDown(box, { key: "Escape" })],
    [
      "the clear button",
      () => fireEvent.click(button(PANELS_LABELS.clearSearch)),
    ],
  ])("is emptied by %s", (_name, clear) => {
    const { box, type, wait, values } = renderSearch();
    type("bob");
    wait(150);
    expect(shownNames()).toEqual(["Bob"]);

    act(() => clear(box()));
    wait(150);

    expect(box().value).toBe("");
    expect(values()).toEqual([]);
    expect(shownNames()).toEqual(NAMES);
  });

  it("shows the words that the app sets", () => {
    const { api, box, wait } = renderSearch();

    act(() => api().setQuickFilterValues(["alice", "30"]));
    wait(150);

    expect(box().value).toBe("alice 30");
  });
});

describe("export menu", () => {
  async function chooseExport(
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) {
    await user.click(button(PANELS_LABELS.export));
    await user.click(await findMenuItem(name));
  }

  it("offers three formats and saves a CSV file of the rows", async () => {
    const { user } = renderTable();

    await user.click(button(PANELS_LABELS.export));
    await findMenuItem(PANELS_LABELS.exportExcel);
    await findMenuItem(PANELS_LABELS.exportPrint);
    await user.click(await findMenuItem(PANELS_LABELS.exportCsv));

    await waitFor(() =>
      expect(downloads).toEqual([expect.stringMatching(/\.csv$/)]),
    );
    const [file] = createObjectURL.mock.calls[0] ?? [];
    if (file === undefined) throw new Error("no file");
    const text = await readText(file);
    for (const value of ["Name", "Age", ...NAMES]) {
      expect(text).toContain(value);
    }
  });

  it("saves an Excel file and tells the app when it starts and ends", async () => {
    const onExcelExportStateChange = vi.fn();
    const { user } = renderTable({ onExcelExportStateChange });

    await chooseExport(user, PANELS_LABELS.exportExcel);

    await waitFor(() =>
      expect(downloads).toEqual([expect.stringMatching(/\.xlsx$/)]),
    );
    expect(onExcelExportStateChange.mock.calls).toEqual([
      ["pending"],
      ["finished"],
    ]);
  });

  it("opens the print dialog of the browser", async () => {
    const { print, stop } = watchPrint();
    const { user } = renderTable();

    await chooseExport(user, PANELS_LABELS.exportPrint);

    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    stop();
  });

  it("runs each export from a trigger of an own toolbar", async () => {
    const { print, stop } = watchPrint();
    const { user } = renderTable({ slots: { toolbar: ExportToolbar } });

    await user.click(button("Save CSV"));
    await user.click(button("Save Excel"));
    await user.click(button("Print table"));

    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(downloads).toHaveLength(2));
    expect(downloads).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/\.csv$/),
        expect.stringMatching(/\.xlsx$/),
      ]),
    );
    stop();
  });
});

describe("density menu", () => {
  it.each<["compact" | "comfortable"]>([["compact"], ["comfortable"]])(
    "sets the %s density",
    async (density) => {
      const onDensityChange = vi.fn();
      const { api, user } = renderTable({
        slots: { toolbar: AllTriggers },
        onDensityChange,
      });

      await user.click(button(PANELS_LABELS.density));
      await user.click(await findMenuItem(PANELS_LABELS.densities[density]));

      expect(api().getDensity()).toBe(density);
      expect(onDensityChange).toHaveBeenCalledWith(density);
    },
  );
});

describe("undo and redo", () => {
  it("are off without a step and then run the step both ways", async () => {
    const step = {
      undo: vi.fn(),
      redo: vi.fn(),
      isValid: () => true,
    };
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const { api, user } = renderTable({
      slots: { toolbar: HistoryToolbar },
      onUndo,
      onRedo,
    });
    const undo = () => button(PANELS_LABELS.undo);
    const redo = () => button(PANELS_LABELS.redo);
    expect(isDisabled(undo())).toBe(true);
    expect(isDisabled(redo())).toBe(true);

    act(() => api().history.add(step));
    expect(isDisabled(undo())).toBe(false);
    await user.click(undo());

    await waitFor(() => expect(isDisabled(redo())).toBe(false));
    expect(step.undo).toHaveBeenCalledTimes(1);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(isDisabled(undo())).toBe(true);

    await user.click(redo());

    await waitFor(() => expect(isDisabled(undo())).toBe(false));
    expect(step.redo).toHaveBeenCalledTimes(1);
    expect(onRedo).toHaveBeenCalledTimes(1);
  });
});

function CustomToolbarWithoutGroup() {
  return (
    <Toolbar>
      <QuickFilter />
      <ColumnsPanelTrigger />
    </Toolbar>
  );
}

describe("toolbar container and solid icons", () => {
  it("groups built-in toolbar buttons inside [data-toolbar-group] and leaves search and actions outside", () => {
    renderTable({
      onUndo: () => {},
      onRedo: () => {},
      toolbarActions: <button type="button">Add person</button>,
    });

    const toolbar = screen.getByRole("toolbar");
    const group = toolbar.querySelector<HTMLElement>("[data-toolbar-group]");
    expect(group).not.toBeNull();
    if (group === null) return;

    // T3.1: the outer box hides with not-has-[button]:hidden instead of empty:hidden.
    for (const className of ["min-h-8", "not-has-[button]:hidden"]) {
      expect(group.classList.contains(className)).toBe(true);
    }

    const inGroup = within(group);
    for (const name of [
      PANELS_LABELS.columns,
      FILTERS_BUTTON,
      PANELS_LABELS.pivot,
      HEADER_LABELS.addComputedColumn,
      PANELS_LABELS.density,
      PANELS_LABELS.export,
      PANELS_LABELS.undo,
      PANELS_LABELS.redo,
    ]) {
      expect(inGroup.getByRole("button", { name })).toBeDefined();
    }

    const searchbox = screen.getByRole("searchbox", {
      name: PANELS_LABELS.search,
    });
    const actionButton = button("Add person");
    expect(group.contains(searchbox)).toBe(false);
    expect(group.contains(actionButton)).toBe(false);
  });

  it("draws no outline, fill or shadow around the toolbar buttons", () => {
    renderTable();

    const group = screen
      .getByRole("toolbar")
      .querySelector<HTMLElement>("[data-toolbar-group]");
    expect(group).not.toBeNull();
    if (group === null) return;

    for (const className of [
      "border",
      "border-edge",
      "bg-field-fill",
      "shadow-(--control-shadow)",
    ]) {
      expect(group.classList.contains(className)).toBe(false);
    }
  });

  it.each([
    {
      control: "the search",
      getBox: () =>
        screen.getByRole("searchbox", { name: PANELS_LABELS.search })
          .parentElement,
    },
    {
      control: "Rows per page",
      getBox: () =>
        screen.getByRole("combobox", { name: SHELL_LABELS.rowsPerPage }),
    },
  ])("gives $control the outline of the table's frame", ({ getBox }) => {
    // T4.2: pageSizeOptions below the 3-row count keeps the Rows per page selector visible.
    renderTable({ pageSizeOptions: [2] });

    const box = getBox();
    expect(box).not.toBeNull();
    if (box === null) return;
    expect(box.classList.contains("border-edge")).toBe(true);
    expect(box.classList.contains("border-field")).toBe(false);
  });

  it("centers toolbar items without negative bottom margin on the toolbar or its buttons", () => {
    renderTable({
      onUndo: () => {},
      toolbarActions: <button type="button">Add person</button>,
    });

    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.classList.contains("items-center")).toBe(true);
    expect(toolbar.classList.contains("items-end")).toBe(false);
    expect(toolbar.classList.contains("-mb-1")).toBe(false);
    expect(toolbar.classList.contains("pointer-fine:-mb-1")).toBe(false);

    const toolbarSlot = toolbar.parentElement;
    expect(toolbarSlot).not.toBeNull();
    if (toolbarSlot !== null) {
      expect(toolbarSlot.classList.contains("-mb-1")).toBe(false);
      expect(toolbarSlot.classList.contains("items-end")).toBe(false);
    }

    const buttons = within(toolbar).getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      expect(btn.classList.contains("-mb-1")).toBe(false);
      expect(btn.classList.contains("pointer-fine:-mb-1")).toBe(false);
      expect(btn.classList.contains("items-end")).toBe(false);
    }

    const actionsWrapper = button("Add person").parentElement;
    expect(actionsWrapper).not.toBeNull();
    if (actionsWrapper !== null) {
      expect(actionsWrapper.classList.contains("pointer-fine:-mb-1")).toBe(
        false,
      );
      expect(actionsWrapper.classList.contains("items-end")).toBe(false);
    }
  });

  it("does not render [data-toolbar-group] in a custom Toolbar slot", () => {
    renderTable({ slots: { toolbar: CustomToolbarWithoutGroup } });

    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.querySelector("[data-toolbar-group]")).toBeNull();
    expect(
      within(toolbar).getByRole("searchbox", { name: PANELS_LABELS.search }),
    ).toBeDefined();
    expect(
      within(toolbar).getByRole("button", { name: PANELS_LABELS.columns }),
    ).toBeDefined();
  });

  it.each<[string, string | RegExp]>([
    ["ColumnsPanelTrigger", PANELS_LABELS.columns],
    ["FilterPanelTrigger", FILTERS_BUTTON],
    ["PivotPanelTrigger", PANELS_LABELS.pivot],
    ["ComputedColumnsPanelTrigger", HEADER_LABELS.addComputedColumn],
    ["DensityMenu", PANELS_LABELS.density],
    ["ExportMenu", PANELS_LABELS.export],
    ["UndoButton", PANELS_LABELS.undo],
    ["RedoButton", PANELS_LABELS.redo],
  ])("renders a solid filled icon inside %s", (_trigger, name) => {
    renderTable({ onUndo: () => {}, onRedo: () => {} });

    const triggerButton = button(name);
    const svgs = triggerButton.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
    for (const svg of svgs) {
      expect(svg.getAttribute("fill")).toBe("currentColor");
      expect(svg.getAttribute("fill")).not.toBe("none");
      expect(svg.hasAttribute("stroke")).toBe(false);
    }
  });

  // T3.1: the outer box holds inner groups with empty:hidden and hides with not-has-[button]:hidden.
  it("keeps [data-toolbar-group] with not-has-[button]:hidden and empty inner groups when all built-in controls are hidden", () => {
    renderTable({
      disableColumnSelector: true,
      disableColumnFilter: true,
      disableColumnSorting: true,
      disablePivoting: true,
      disableComputedColumns: true,
      disableDensitySelector: true,
      historyStackSize: 0,
      columns: COLUMNS.map((column) => ({ ...column, disableExport: true })),
    });

    const group = screen
      .getByRole("toolbar")
      .querySelector<HTMLElement>("[data-toolbar-group]");
    expect(group).not.toBeNull();
    if (group === null) return;

    expect(group.classList.contains("not-has-[button]:hidden")).toBe(true);
    expect(within(group).queryAllByRole("button")).toHaveLength(0);
    expect(group.children).toHaveLength(2);
    for (const child of Array.from(group.children)) {
      expect(child.classList.contains("empty:hidden")).toBe(true);
      expect(child.children).toHaveLength(0);
    }
  });

  it("does not clip the active filter badge on [data-toolbar-group]", () => {
    renderTable();

    const filtersButton = button(FILTERS_BUTTON);
    const group = filtersButton.closest<HTMLElement>("[data-toolbar-group]");
    expect(group).not.toBeNull();
    if (group === null) return;

    expect(group.classList.contains("overflow-hidden")).toBe(false);
    expect(group.classList.contains("overflow-clip")).toBe(false);
  });
});

describe("closed search in toolbar keyboard navigation", () => {
  it("focuses closed Search with End and moves between it and the preceding item in LTR", async () => {
    const { user } = renderTable();
    const columnsButton = button(PANELS_LABELS.columns);
    const exportButton = button(PANELS_LABELS.export);
    const searchButton = button(PANELS_LABELS.search);

    columnsButton.focus();
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(searchButton);

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(exportButton);

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(searchButton);
  });

  it("reaches closed Search with ArrowLeft and returns with ArrowRight in RTL", async () => {
    render(
      <div style={{ direction: "rtl" }}>
        <DataTable label="People" rows={PEOPLE} columns={COLUMNS} showToolbar />
      </div>,
    );
    const user = userEvent.setup();
    const exportButton = button(PANELS_LABELS.export);
    const searchButton = button(PANELS_LABELS.search);

    exportButton.focus();
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(searchButton);

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(exportButton);
  });

  it("opens with Enter, focuses the searchbox, and lets arrow keys move the caret", async () => {
    const { user } = renderTable();
    const searchButton = button(PANELS_LABELS.search);

    searchButton.focus();
    await user.keyboard("{Enter}");

    const input = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    expect(document.activeElement).toBe(input);

    await user.type(input, "ab");
    expect(input.selectionStart).toBe(2);

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(1);

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(2);
  });
});
