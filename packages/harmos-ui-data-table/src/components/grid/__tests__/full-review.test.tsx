import { createRef, Fragment } from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CHECK_FIELD } from "../../../core/fields";
import { DETAIL_PANEL_ATTRIBUTE } from "../../../features/focus/utils/find-element";
import { ActionsCell, ActionsCellItem, DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type CellParams, type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Task {
  id: number;
  name: string;
  /** The state of the one action of the row. */
  action: "on" | "disabled" | "none";
  /** In milliseconds. */
  due: number;
  note: string | null;
}

const TASKS: ReadonlyArray<Task> = [1, 2, 3].map((id) => ({
  id,
  name: `Task ${id}`,
  action: "on",
  due: Date.UTC(2026, 0, id),
  note: null,
}));

const NAME: DataTableColumn<Task> = { field: "name", headerName: "Name" };

const icon = <span aria-hidden="true">*</span>;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderTable(props: Partial<DataTableProps<Task>> = {}) {
  const apiRef = createRef<DataTableApi<Task>>();
  const user = userEvent.setup();
  const build = (next: Partial<DataTableProps<Task>>) => (
    <>
      <button type="button">Outside</button>
      <DataTable<Task>
        label="Tasks"
        rows={TASKS}
        columns={[NAME]}
        apiRef={apiRef}
        {...next}
      />
    </>
  );
  const view = render(build(props));
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  const cell = (id: number, field: string) => {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`no cell ${id} ${field}`);
    return element;
  };
  const update = (next: Partial<DataTableProps<Task>>) =>
    view.rerender(build({ ...props, ...next }));
  return { api, cell, user, update };
}

/** The parts of the grid that the Tab key reaches. */
const tabStops = () => [
  ...screen
    .getByRole("grid", { name: "Tasks" })
    .querySelectorAll('[tabindex="0"]'),
];

const ACTION_COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  NAME,
  {
    field: "actions",
    type: "actions",
    renderCell: (params) => (
      <ActionsCell {...params}>
        {params.row.action === "none" ? null : (
          <ActionsCellItem
            label="Finish"
            icon={icon}
            disabled={params.row.action === "disabled"}
          />
        )}
      </ActionsCell>
    ),
  },
];

async function renderWithFocusedAction() {
  const table = renderTable({ columns: ACTION_COLUMNS });
  const button = within(table.cell(2, "actions")).getByRole("button", {
    name: "Finish",
  });
  await table.user.click(button);
  expect(document.activeElement).toBe(button);
  const change = (action: Task["action"]) =>
    act(async () => table.api().updateRows([{ id: 2, action }]));
  return { ...table, change };
}

const CHANGES = [
  { change: "is removed", action: "none" },
  { change: "is disabled", action: "disabled" },
] as const;

describe("a row action that has the focus", () => {
  it.each(CHANGES)(
    "leaves the focus and the one tab stop in its cell when it $change",
    async ({ action }) => {
      const { cell, change } = await renderWithFocusedAction();

      await change(action);

      await waitFor(() => expect(tabStops()).toHaveLength(1));
      expect(cell(2, "actions").contains(document.activeElement)).toBe(true);
      expect(document.activeElement).toBe(tabStops()[0]);
    },
  );
});

describe("a row action that is disabled with the focus and enabled again", () => {
  async function renderWithDisabledAction() {
    const table = await renderWithFocusedAction();
    await table.change("disabled");
    const actionCell = table.cell(2, "actions");
    await waitFor(() => expect(document.activeElement).toBe(actionCell));
    return { ...table, actionCell };
  }

  it("takes the focus back from its cell", async () => {
    const { actionCell, change } = await renderWithDisabledAction();

    await change("on");

    const button = within(actionCell).getByRole("button", { name: "Finish" });
    await waitFor(() => expect(document.activeElement).toBe(button));
    expect(tabStops()).toEqual([button]);
  });

  it("leaves the focus on a control outside that a person went to", async () => {
    const { change, user } = await renderWithDisabledAction();
    const outside = screen.getByRole("button", { name: "Outside" });
    await user.click(outside);

    await change("on");

    expect(document.activeElement).toBe(outside);
    expect(tabStops()).toHaveLength(1);
  });

  it("leaves the focus on another cell that a person went to", async () => {
    const { cell, change, user } = await renderWithDisabledAction();
    await user.click(cell(1, "name"));

    await change("on");

    expect(document.activeElement).toBe(cell(1, "name"));
    expect(tabStops()).toEqual([cell(1, "name")]);
  });
});

describe("a row action that had the focus before a person left the table", () => {
  it.each(CHANGES)(
    "leaves the focus on a control outside when it $change",
    async ({ action }) => {
      const { user, change } = await renderWithFocusedAction();
      const outside = screen.getByRole("button", { name: "Outside" });
      await user.click(outside);

      await change(action);

      await waitFor(() => expect(tabStops()).toHaveLength(1));
      expect(document.activeElement).toBe(outside);
    },
  );

  it.each(CHANGES)(
    "leaves the focus on the page itself when it $change",
    async ({ action }) => {
      const { change } = await renderWithFocusedAction();
      act(() => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      });
      expect(document.activeElement).toBe(document.body);

      await change(action);

      await waitFor(() => expect(tabStops()).toHaveLength(1));
      expect(document.activeElement).toBe(document.body);
    },
  );
});

const FIRST_OPEN: ReadonlySet<number> = new Set([1]);

const getAutoHeight = () => "auto" as const;

const getNote = ({ row }: { row: Task }) =>
  row.note == null ? null : <p>{row.note}</p>;

describe("a detail panel with an automatic height", () => {
  it("is measured when its content arrives after the row is open", async () => {
    const observed = new Set<Element>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(element: Element) {
          observed.add(element);
        }
        unobserve(element: Element) {
          observed.delete(element);
        }
        disconnect() {}
      },
    );
    const { api } = renderTable({
      getDetailPanelContent: getNote,
      getDetailPanelHeight: getAutoHeight,
      detailPanelExpandedRowIds: FIRST_OPEN,
    });
    const selector = `[${DETAIL_PANEL_ATTRIBUTE}]`;
    expect(document.querySelector(selector)).toBeNull();

    await act(async () => api().updateRows([{ id: 1, note: "Late note" }]));

    const panel = screen.getByText("Late note").closest(selector);
    if (panel == null) throw new Error("the note stands in no detail panel");
    expect(observed.has(panel)).toBe(true);
  });
});

const HUNDRED: ReadonlyArray<Task> = Array.from(
  { length: 100 },
  (_, index) => ({
    id: index + 1,
    name: `Task ${index + 1}`,
    action: "on",
    due: 0,
    note: null,
  }),
);

describe("the message of a long table without columns", () => {
  it.each([
    { name: "follows the scroll of the page without a height", isSticky: true },
    { name: "keeps its place with a height", height: 400, isSticky: false },
  ])("$name", ({ height, isSticky }) => {
    renderTable({
      rows: HUNDRED,
      pagination: false,
      columnVisibilityModel: { name: false },
      height,
    });

    // The live region repeats the text, so the query for the shown text skips it.
    const message = screen.getByText(ROWS_LABELS.noColumns, {
      ignore: "[aria-live]",
    });
    expect(message.closest(".sticky.self-start") != null).toBe(isSticky);
  });
});

describe("a date column whose `valueGetter` makes a new date at each read", () => {
  it("draws none of its cells again while the focus moves in another column", async () => {
    const renderDue = vi.fn(({ formattedValue }: CellParams<Task>) => (
      <b>{formattedValue}</b>
    ));
    const { cell, user } = renderTable({
      columns: [
        NAME,
        {
          field: "due",
          headerName: "Due",
          type: "date",
          valueGetter: (_value, row) => new Date(row.due),
          renderCell: renderDue,
        },
      ],
    });
    await user.click(cell(1, "name"));
    expect(renderDue).toHaveBeenCalled();
    renderDue.mockClear();

    await user.keyboard("{ArrowDown}{ArrowDown}");

    expect(document.activeElement).toBe(cell(3, "name"));
    expect(renderDue).toHaveBeenCalledTimes(0);
  });
});

describe("the button of an editable long text", () => {
  it("opens no editor with a double-click", async () => {
    const { api, cell, user } = renderTable({
      columns: [{ ...NAME, type: "longText", editable: true }],
    });

    await user.dblClick(
      within(cell(1, "name")).getByRole("button", {
        name: ROWS_LABELS.showFullText,
      }),
    );

    expect(api().getCellMode(1, "name")).toBe("view");
  });
});

describe("the cells of the list view with checkboxes", () => {
  it.each([
    { name: "alone", rowReordering: false },
    { name: "in a table whose rows can move", rowReordering: true },
  ])("count from the checkbox $name", ({ rowReordering }) => {
    const { cell } = renderTable({
      checkboxSelection: true,
      rowReordering,
      listView: true,
      listViewColumn: {
        field: "summary",
        renderCell: ({ row }) => <span>{row.name}</span>,
      },
    });

    expect(cell(1, CHECK_FIELD).getAttribute("aria-colindex")).toBe("1");
    expect(cell(1, "summary").getAttribute("aria-colindex")).toBe("2");
  });
});

describe("the actions of a row inside of fragments", () => {
  it("all show, in the cell or in its menu, and React misses no key", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { cell, user } = renderTable({
      columns: [
        NAME,
        {
          field: "actions",
          type: "actions",
          renderCell: (params) => (
            <ActionsCell {...params}>
              <Fragment key="change">
                <ActionsCellItem label="Edit" icon={icon} />
                <ActionsCellItem label="Archive" icon={icon} showInMenu />
                <Fragment key="more">
                  <ActionsCellItem label="Copy" icon={icon} />
                  <ActionsCellItem label="Delete" icon={icon} showInMenu />
                </Fragment>
              </Fragment>
              <Fragment key="open">
                <ActionsCellItem label="Open" icon={icon} />
                <ActionsCellItem label="Share" icon={icon} showInMenu />
              </Fragment>
            </ActionsCell>
          ),
        },
      ],
    });
    const buttons = within(cell(1, "actions")).getAllByRole("button");
    expect(
      buttons.map((button) => button.getAttribute("aria-label")).toSorted(),
    ).toEqual(["Copy", "Edit", ROWS_LABELS.moreActions, "Open"].toSorted());

    await user.click(
      within(cell(1, "actions")).getByRole("button", {
        name: ROWS_LABELS.moreActions,
      }),
    );

    expect(await screen.findAllByRole("menuitem")).toHaveLength(3);
    for (const name of ["Archive", "Delete", "Share"]) {
      expect(screen.getByRole("menuitem", { name })).toBeDefined();
    }
    const messages = log.mock.calls.map((call) => call.map(String).join(" "));
    expect(messages.filter((message) => /\bkey\b/.test(message))).toEqual([]);
  });
});
