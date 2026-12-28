import { createRef, type ReactNode } from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { type FocusTarget } from "../../features/focus/types";
import { ActionsCell, ActionsCellItem, DataTable } from "../../index";
import { ROWS_LABELS } from "../../labels/rows";
import { type DataTableApi } from "../../types/api";

type Person = { id: number; name: string; note: string };

afterEach(cleanup);

/** Renders one row with an actions column between two text columns. */
function renderActions(actions: ReactNode, dir = "ltr") {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <div dir={dir}>
      <DataTable<Person>
        label="People"
        apiRef={apiRef}
        rows={[{ id: 1, name: "Ada", note: "old" }]}
        columns={[
          { field: "name" },
          {
            field: "actions",
            headerName: "Actions",
            type: "actions",
            renderCell: (params) => (
              <ActionsCell {...params}>{actions}</ActionsCell>
            ),
          },
          { field: "note" },
        ]}
      />
    </div>,
  );
  const api = apiRef.current;
  if (api == null) throw new Error("no api");
  return { api, user: userEvent.setup() };
}

const ACTIONS = (
  <>
    <ActionsCellItem label="Edit" icon="e" />
    <ActionsCellItem label="Lock" icon="l" disabled />
    <ActionsCellItem label="Open" icon="o" href="/people/1" />
    <ActionsCellItem label="Delete" showInMenu />
  </>
);

const edit = () => screen.getByRole("button", { name: "Edit" });
const open = () => screen.getByRole("link", { name: "Open" });
const more = () =>
  screen.getByRole("button", { name: ROWS_LABELS.moreActions });

const cell = (field: string): FocusTarget => ({ kind: "cell", id: 1, field });

describe("the arrows inside of an actions cell", () => {
  it("walk over the usable actions and the menu button", async () => {
    const { api, user } = renderActions(ACTIONS);
    act(() => api.setCellFocus(1, "actions"));
    expect(document.activeElement).toBe(edit());

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(open());
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(more());
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(document.activeElement).toBe(edit());

    expect(api.getState().focused).toEqual(cell("actions"));
  });

  it.each([
    { from: "the last action", start: more, key: "ArrowRight", to: "note" },
    { from: "the first action", start: edit, key: "ArrowLeft", to: "name" },
  ])("go to the cell `$to` from $from", async ({ start, key, to }) => {
    const { api, user } = renderActions(ACTIONS);
    act(() => api.setCellFocus(1, "actions"));
    act(() => start().focus());

    await user.keyboard(`{${key}}`);

    expect(api.getState().focused).toEqual(cell(to));
    expect(api.getCellElement(1, to)?.contains(document.activeElement)).toBe(
      true,
    );
  });

  it("follow the reading direction of a right-to-left page", async () => {
    const { api, user } = renderActions(ACTIONS, "rtl");
    act(() => api.setCellFocus(1, "actions"));

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(open());
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(edit());
    await user.keyboard("{ArrowRight}");

    expect(api.getState().focused).toEqual(cell("name"));
  });

  it.each(["Control", "Alt", "Meta"])(
    "do nothing in the cell with %s",
    async (modifier) => {
      const { api, user } = renderActions(ACTIONS);
      act(() => api.setCellFocus(1, "actions"));

      await user.keyboard(`{${modifier}>}{ArrowRight}{/${modifier}}`);

      expect(document.activeElement).toBe(edit());
    },
  );

  it("leave the cell at once with Shift", async () => {
    const { api, user } = renderActions(ACTIONS);
    act(() => api.setCellFocus(1, "actions"));

    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");

    expect(api.getState().focused).toEqual(cell("note"));
  });

  it("belong to the menu while it is open", async () => {
    const { api, user } = renderActions(ACTIONS);
    act(() => api.setCellFocus(1, "actions"));
    act(() => more().focus());
    await user.keyboard("{Enter}");
    const item = await screen.findByRole("menuitem", { name: "Delete" });
    await waitFor(() => expect(document.activeElement).toBe(item));

    await user.keyboard("{ArrowLeft}");

    expect(document.activeElement).toBe(item);
    expect(api.getState().focused).toEqual(cell("actions"));
  });
});

describe("the children of an actions cell", () => {
  it("can stand in nested fragments, in the order of the code", () => {
    const copying = (
      <>
        <ActionsCellItem label="Copy" icon="c" />
        <ActionsCellItem label="Delete" showInMenu />
      </>
    );
    const sending = (
      <>
        <ActionsCellItem label="Print" icon="p" />
        <ActionsCellItem label="Send" icon="s" />
      </>
    );
    renderActions(
      <>
        <ActionsCellItem label="Edit" icon="e" />
        {copying}
        {sending}
      </>,
    );

    const toolbar = screen.getByRole("toolbar", { name: "Actions" });
    const labels = within(toolbar)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));

    expect(labels).toEqual([
      "Edit",
      "Copy",
      "Print",
      "Send",
      ROWS_LABELS.moreActions,
    ]);
  });

  it("can be a text beside the actions", () => {
    renderActions(
      <>
        {"New "}
        <ActionsCellItem label="Edit" icon="e" />
        {null}
      </>,
    );

    const toolbar = screen.getByRole("toolbar", { name: "Actions" });

    expect(toolbar.textContent).toBe("New e");
  });

  it("have no menu button without `showInMenu`", () => {
    renderActions(<ActionsCellItem label="Edit" icon="e" />);

    expect(edit()).toBeDefined();
    expect(
      screen.queryByRole("button", { name: ROWS_LABELS.moreActions }),
    ).toBeNull();
  });
});
