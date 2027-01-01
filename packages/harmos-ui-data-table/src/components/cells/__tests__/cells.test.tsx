import { createRef, type RefObject } from "react";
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

import { type ValueOption } from "../../../features/editing/types";
import { type RowId } from "../../../features/rows/types";
import { ActionsCell, ActionsCellItem, DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";

type Item = { id: number; value: unknown };

afterEach(cleanup);

function cellOf<Row extends object>(
  apiRef: RefObject<DataTableApi<Row> | null>,
  id: number,
  field: string,
) {
  const cell = apiRef.current?.getCellElement(id, field);
  if (cell == null) throw new Error(`no cell ${id} ${field}`);
  return cell;
}

/** Renders one column with one value, and returns its cell. */
function renderValue(
  value: unknown,
  column: Omit<DataTableColumn<Item>, "field">,
) {
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <DataTable
      label="Items"
      apiRef={apiRef}
      rows={[{ id: 1, value }]}
      columns={[{ field: "value", width: 600, ...column }]}
    />,
  );
  return cellOf(apiRef, 1, "value");
}

/** Finds a word that a cell shows, or that names an icon in it. */
const says = (cell: HTMLElement, word: string) =>
  within(cell).queryByText(word) ??
  within(cell).queryByLabelText(word) ??
  within(cell).queryByTitle(word);

describe("default cells", () => {
  it.each([
    { value: true, shown: ROWS_LABELS.yes, hidden: ROWS_LABELS.no },
    { value: false, shown: ROWS_LABELS.no, hidden: ROWS_LABELS.yes },
  ])("says $shown for a boolean $value", ({ value, shown, hidden }) => {
    const cell = renderValue(value, { type: "boolean" });

    expect(says(cell, shown)).not.toBeNull();
    expect(says(cell, hidden)).toBeNull();
  });

  it("says neither yes nor no for an empty boolean", () => {
    const cell = renderValue(null, { type: "boolean" });

    expect(says(cell, ROWS_LABELS.yes)).toBeNull();
    expect(says(cell, ROWS_LABELS.no)).toBeNull();
  });

  it.each([
    { type: "string" as const, value: null },
    { type: "date" as const, value: undefined },
  ])("shows a dash for an empty $type", ({ type, value }) => {
    expect(renderValue(value, { type }).textContent).toBe("—");
  });

  it("shows the number 0", () => {
    expect(renderValue(0, { type: "number" }).textContent).toBe("0");
  });

  const day = new Date(2025, 0, 15, 10, 30);

  it.each(["date" as const, "dateTime" as const])(
    "shows a %s with the date format of the browser",
    (type) => {
      const cell = renderValue(day, { type });

      expect(cell.textContent).toContain(new Intl.DateTimeFormat().format(day));
    },
  );

  it.each([
    {
      name: "the label of an option",
      value: "ph",
      valueOptions: [{ value: "ph", label: "Philippines" }],
      text: "Philippines",
    },
    {
      name: "a plain option",
      value: "Open",
      valueOptions: ["Open", "Closed"],
      text: "Open",
    },
  ])("shows $name of a singleSelect", ({ value, valueOptions, text }) => {
    const cell = renderValue(value, { type: "singleSelect", valueOptions });

    expect(cell.textContent).toBe(text);
  });

  it("shows the label of each value of a multiSelect", () => {
    const cell = renderValue(["a", "e"], {
      type: "multiSelect",
      valueOptions: [
        { value: "a", label: "Admin" },
        { value: "e", label: "Editor" },
      ],
    });

    expect(within(cell).getByText("Admin")).toBeDefined();
    expect(within(cell).getByText("Editor")).toBeDefined();
  });
});

const ROLES: ReadonlyArray<ValueOption> = [
  { value: "a", label: "Admin" },
  { value: "e", label: "Editor" },
];

interface OptionsParams {
  id: RowId | null;
  row: Item | null;
  field: string;
}

/** Renders two rows of a multiSelect column, with a total row that holds the values of both. */
function renderRoleTotal() {
  const admin: Item = { id: 1, value: ["a"] };
  const valueOptions = vi.fn<
    (params: OptionsParams) => ReadonlyArray<ValueOption>
  >(() => ROLES);
  render(
    <DataTable<Item>
      label="Items"
      rows={[admin, { id: 2, value: ["e"] }]}
      columns={[
        { field: "value", type: "multiSelect", width: 600, valueOptions },
      ]}
      aggregationFunctions={{
        all: { apply: ({ values }) => values.flat() },
      }}
      aggregationModel={{ value: "all" }}
    />,
  );
  const total = document.querySelector<HTMLElement>(
    '[role="row"][data-type="footer"]',
  );
  const totalId = total?.getAttribute("data-row-id");
  if (total == null || totalId == null) throw new Error("no total row");
  const callsFor = (id: RowId) =>
    valueOptions.mock.calls
      .map(([params]) => params)
      .filter((params) => String(params.id) === String(id));
  return { admin, total, totalId, valueOptions, callsFor };
}

describe("valueOptions of a multiSelect column", () => {
  it("gets a null row for the total row, never an empty object", () => {
    const { total, totalId, valueOptions, callsFor } = renderRoleTotal();
    // The total row draws the chips of the array, so its cell asked for the options.
    expect(within(total).getByText("Admin")).toBeDefined();
    expect(within(total).getByText("Editor")).toBeDefined();

    const rows = valueOptions.mock.calls.map(([params]) => params.row);
    expect(rows).not.toContainEqual({});
    expect(new Set(callsFor(totalId).map(({ row }) => row))).toEqual(
      new Set([null]),
    );
  });

  it("gets the object of the app as the row of a normal row", () => {
    const { admin, callsFor } = renderRoleTotal();

    const calls = callsFor(admin.id);

    expect(calls.length).toBeGreaterThan(0);
    for (const { row } of calls) expect(row).toBe(admin);
  });
});

const BIO = "Ada wrote the first program for a machine that did not exist yet.";

function renderLongText(onRowClick = vi.fn()) {
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <DataTable
      label="Items"
      apiRef={apiRef}
      rows={[
        { id: 1, value: "short" },
        { id: 2, value: BIO },
      ]}
      columns={[
        { field: "id" },
        { field: "value", type: "longText", width: 120 },
      ]}
      onRowClick={onRowClick}
    />,
  );
  const cell = cellOf(apiRef, 2, "value");
  const expand = within(cell).getByRole("button", {
    name: ROWS_LABELS.showFullText,
  });
  return { apiRef, cell, expand };
}

describe("long text cell", () => {
  it("opens the full text without a click on the row, and Escape closes it", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const { expand } = renderLongText(onRowClick);
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(expand);
    expect((await screen.findByRole("dialog")).textContent).toContain(BIO);
    expect(onRowClick).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("opens and closes the full text with Space", async () => {
    const user = userEvent.setup();
    const { cell, expand } = renderLongText();
    await user.click(cell);
    act(() => expand.focus());

    await user.keyboard(" ");
    expect((await screen.findByRole("dialog")).textContent).toContain(BIO);

    act(() => expand.focus());
    await user.keyboard(" ");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("puts its button in the tab order only in the focused cell", async () => {
    const user = userEvent.setup();
    const { cell, expand } = renderLongText();
    expect(expand.getAttribute("tabindex")).toBe("-1");

    await user.click(cell);

    expect(expand.getAttribute("tabindex")).toBe("0");
  });
});

type Person = { id: number; name: string };

const icon = <span aria-hidden="true">*</span>;

function renderActions(handlers: {
  onEdit?: () => void;
  onDelete?: () => void;
  onRowClick?: () => void;
  keepsMenuOpen?: boolean;
}) {
  const { onEdit, onDelete, onRowClick, keepsMenuOpen } = handlers;
  const columns: ReadonlyArray<DataTableColumn<Person>> = [
    { field: "name", headerName: "Name" },
    {
      field: "actions",
      type: "actions",
      width: 200,
      renderCell: (params) => (
        <ActionsCell {...params}>
          <ActionsCellItem label="Edit" icon={icon} onClick={onEdit} />
          <ActionsCellItem label="Open profile" icon={icon} href="/people/1" />
          <ActionsCellItem
            label="Delete"
            icon={icon}
            showInMenu
            closeMenuOnClick={keepsMenuOpen === true ? false : undefined}
            onClick={onDelete}
          />
        </ActionsCell>
      ),
    },
  ];
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="Items"
      apiRef={apiRef}
      rows={[{ id: 1, name: "Ada" }]}
      columns={columns}
      onRowClick={onRowClick}
    />,
  );
  return cellOf(apiRef, 1, "actions");
}

const openMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  cell: HTMLElement,
) => {
  await user.click(
    within(cell).getByRole("button", { name: ROWS_LABELS.moreActions }),
  );
  return screen.findByRole("menuitem", { name: "Delete" });
};

describe("actions cell", () => {
  it("runs a shown action without a click on the row", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onRowClick = vi.fn();
    const cell = renderActions({ onEdit, onRowClick });

    await user.click(within(cell).getByRole("button", { name: "Edit" }));

    expect(onEdit).toHaveBeenCalledOnce();
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("renders an action with href as a link", () => {
    const cell = renderActions({});

    const link = within(cell).getByRole("link", { name: "Open profile" });

    expect(link.getAttribute("href")).toBe("/people/1");
  });

  it("keeps a showInMenu action in the menu, and closes it after the action", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const onRowClick = vi.fn();
    const cell = renderActions({ onDelete, onRowClick });
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();

    await user.click(await openMenu(user, cell));

    expect(onDelete).toHaveBeenCalledOnce();
    expect(onRowClick).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menuitem")).toBeNull());
  });

  it("keeps the menu open with closeMenuOnClick false", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const cell = renderActions({ onDelete, keepsMenuOpen: true });

    await user.click(await openMenu(user, cell));

    expect(onDelete).toHaveBeenCalledOnce();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeDefined();
  });

  it("keeps its buttons out of the tab order while another cell has the focus", () => {
    const cell = renderActions({});

    const buttons = within(cell).getAllByRole("button");

    expect(buttons.map((button) => button.getAttribute("tabindex"))).toEqual([
      "-1",
      "-1",
    ]);
  });
});
