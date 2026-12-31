import { useState } from "react";
import Dialog, { DialogTitle } from "@romardoinog/harmos-ui/Dialog";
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
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ColumnsPanelTrigger,
  DataTable,
  QuickFilter,
  Toolbar,
} from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const NAMES = PEOPLE.map((person) => person.name);

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

const CLOSED_CLASSES = ["ms-auto!", "w-auto!", "min-w-0!", "flex-none!"];

/** The classes of the field of a `QuickFilter` without an own `className`. */
const WIDTH_CLASSES = [
  "min-w-[min(--spacing(40),100%)]",
  "flex-1",
  "@2xl:max-w-72",
];

const GONE_CLASSES = ["m-0!", "max-w-none!", "flex-auto!"];

/** Hides the other parts of the toolbar, only on a narrow table. */
const OPEN_TOOLBAR_CLASS =
  "not-print:@max-2xl:[&:has([data-toolbar-search=open])>:not([data-toolbar-search=open],:has([data-toolbar-search=open]))]:hidden";

const WIDE_TOOLBAR_CLASS =
  "not-print:[&:has([data-toolbar-search=open])>:not([data-toolbar-search=open],:has([data-toolbar-search=open]))]:hidden";

function OwnToolbar() {
  return (
    <Toolbar>
      <QuickFilter />
      <ColumnsPanelTrigger />
    </Toolbar>
  );
}

function SearchAlone() {
  return <QuickFilter />;
}

function OwnWidth() {
  return (
    <Toolbar>
      <QuickFilter className="own-width" />
    </Toolbar>
  );
}

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      {...props}
    />,
  );
  return { user: userEvent.setup() };
}

function getRoot() {
  const root = document.querySelector<HTMLElement>("[data-toolbar-search]");
  if (root === null) throw new Error("no [data-toolbar-search]");
  return root;
}

const getSearchbox = () =>
  screen.getByRole<HTMLInputElement>("searchbox", {
    name: PANELS_LABELS.search,
  });

/** The outermost element of the search field: the one around the box of the input. */
function getField() {
  const field = getSearchbox().parentElement?.parentElement;
  if (field === null || field === undefined) throw new Error("no field");
  return field;
}

const getOpenButton = () =>
  screen.getByRole("button", { name: PANELS_LABELS.search });

const queryOpenButton = () =>
  screen.queryByRole("button", { name: PANELS_LABELS.search });

const queryCloseButton = () =>
  screen.queryByRole("button", { name: "Close search" });

const hasDot = (root: HTMLElement) =>
  root.querySelector("[data-search-active]") !== null;

/** Opens the search and waits until its text filters the rows. */
async function searchForBob(user: UserEvent) {
  await user.click(getOpenButton());
  await user.type(getSearchbox(), "bob");
  await waitFor(() => expect(shownNames()).toEqual(["Bob"]));
}

/** The classes of the wrapper, its buttons and the field that start at the width `lg`. */
const listLgClasses = (root: HTMLElement) =>
  [root, ...root.querySelectorAll("*")]
    .flatMap((element) => Array.from(element.classList))
    .filter((name) => name.includes("lg:"));

const shownNames = () =>
  NAMES.filter((name) => screen.queryByRole("gridcell", { name }) !== null);

describe("collapsed toolbar search", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["the default toolbar", {}],
    ["an own Toolbar", { slots: { toolbar: OwnToolbar } }],
  ])("starts closed behind a Search button in %s", (_toolbar, props) => {
    renderTable(props);

    const root = getRoot();
    expect(root.getAttribute("data-toolbar-search")).toBe("closed");
    const openButton = within(root).getByRole("button", {
      name: PANELS_LABELS.search,
    });
    expect(openButton.getAttribute("aria-expanded")).toBe("false");
    for (const name of CLOSED_CLASSES) {
      expect(root.classList.contains(name)).toBe(true);
    }
    expect(root.contains(getField())).toBe(true);
    expect(getField().classList.contains("hidden")).toBe(true);
    expect(listLgClasses(root)).toEqual([]);
    expect(queryCloseButton()).toBeNull();
  });

  // T5.3 (decision 24): the open empty collapsed search now shows a close button.
  it("opens the field with the focus on a click on Search, with a close button", async () => {
    const { user } = renderTable();
    const root = getRoot();

    await user.click(getOpenButton());

    expect(root.getAttribute("data-toolbar-search")).toBe("open");
    expect(queryOpenButton()).toBeNull();
    for (const name of ["ms-auto", ...WIDTH_CLASSES]) {
      expect(root.classList.contains(name)).toBe(true);
    }
    for (const name of GONE_CLASSES) {
      expect(root.classList.contains(name)).toBe(false);
    }
    expect(getField().classList.contains("hidden")).toBe(false);
    expect(document.activeElement).toBe(getSearchbox());
    expect(queryCloseButton()).not.toBeNull();
    expect(listLgClasses(root)).toEqual([]);
  });

  it("gives the open search the own className of QuickFilter for its width", async () => {
    const { user } = renderTable({ slots: { toolbar: OwnWidth } });
    const root = getRoot();

    await user.click(getOpenButton());

    for (const name of ["ms-auto", "own-width"]) {
      expect(root.classList.contains(name)).toBe(true);
    }
    for (const name of WIDTH_CLASSES) {
      expect(root.classList.contains(name)).toBe(false);
    }
  });

  it.each<[string, () => HTMLElement]>([
    ["on a cell", () => screen.getByRole("gridcell", { name: "Bob" })],
    [
      "on another toolbar button",
      () => screen.getByRole("button", { name: PANELS_LABELS.columns }),
    ],
  ])(
    "closes with a press %s and keeps the text and the filter",
    async (_where, getTarget) => {
      const { user } = renderTable({ slots: { toolbar: OwnToolbar } });
      const root = getRoot();
      await searchForBob(user);

      await user.click(getTarget());

      await waitFor(() =>
        expect(root.getAttribute("data-toolbar-search")).toBe("closed"),
      );
      expect(getSearchbox().value).toBe("bob");
      expect(shownNames()).toEqual(["Bob"]);
      expect(hasDot(root)).toBe(true);
    },
  );

  it.each<[string, (target: HTMLElement) => boolean]>([
    ["a click", (target) => fireEvent.click(target)],
    ["the menu of the browser", (target) => fireEvent.contextMenu(target)],
    ["the start of a scroll", (target) => fireEvent.pointerCancel(target)],
    [
      "a click of the middle button",
      (target) =>
        fireEvent(
          target,
          new MouseEvent("auxclick", { bubbles: true, button: 1 }),
        ),
    ],
  ])(
    "closes a press outside only when it ends with %s",
    async (_end, endPress) => {
      const { user } = renderTable();
      const root = getRoot();
      await user.click(getOpenButton());
      const target = screen.getByRole("gridcell", { name: "Bob" });

      fireEvent.pointerDown(target);

      expect(root.getAttribute("data-toolbar-search")).toBe("open");

      // A browser moves the focus during the press.
      act(() => target.focus());

      expect(document.activeElement).toBe(target);
      expect(root.getAttribute("data-toolbar-search")).toBe("open");

      endPress(target);

      expect(root.getAttribute("data-toolbar-search")).toBe("closed");
    },
  );

  it("stays open with a press that starts inside and ends outside", async () => {
    const { user } = renderTable();
    const root = getRoot();
    await user.click(getOpenButton());

    // The click of such a press goes to the nearest element around both ends: the frame.
    const frame = document.querySelector("[data-table-toolbar]")?.parentElement;
    if (frame == null) throw new Error("no frame");

    fireEvent.pointerDown(getSearchbox());
    fireEvent.click(frame);

    expect(root.getAttribute("data-toolbar-search")).toBe("open");
  });

  it("closes when Tab leaves the search after a middle-button press inside", async () => {
    const { user } = renderTable();
    const root = getRoot();
    await user.click(getOpenButton());
    const box = getSearchbox();

    fireEvent.pointerDown(box, { button: 1 });
    fireEvent(box, new MouseEvent("auxclick", { bubbles: true, button: 1 }));

    expect(root.getAttribute("data-toolbar-search")).toBe("open");

    // T5.3: the first Tab reaches Close search; the second Tab leaves the search.
    await user.tab();
    await user.tab();

    await waitFor(() =>
      expect(root.getAttribute("data-toolbar-search")).toBe("closed"),
    );
  });

  it("closes when Tab leaves the search after a press outside that ended without an event", async () => {
    const { user } = renderTable();
    const root = getRoot();
    await user.click(getOpenButton());

    // For example a press on the scrollbar of the page, which also moves no focus.
    fireEvent.pointerDown(document.body);

    expect(root.getAttribute("data-toolbar-search")).toBe("open");
    expect(document.activeElement).toBe(getSearchbox());

    // T5.3: the first Tab reaches Close search; the second Tab leaves the search.
    await user.tab();
    await user.tab();

    await waitFor(() =>
      expect(root.getAttribute("data-toolbar-search")).toBe("closed"),
    );
  });

  it("stays open with a click on the clear button", async () => {
    const { user } = renderTable();
    const root = getRoot();
    await searchForBob(user);

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.clearSearch }),
    );

    expect(root.getAttribute("data-toolbar-search")).toBe("open");
    expect(getSearchbox().value).toBe("");
    await waitFor(() => expect(shownNames()).toEqual(NAMES));
  });

  it.each([
    { key: "Tab", shift: false },
    { key: "Shift+Tab", shift: true },
  ])("closes when $key leaves the search", async ({ shift }) => {
    const { user } = renderTable();
    const root = getRoot();
    await user.click(getOpenButton());

    // T5.3: forward Tab visits Close search before leaving; Shift+Tab leaves at once.
    await user.tab({ shift });
    if (!shift) await user.tab();

    await waitFor(() =>
      expect(root.getAttribute("data-toolbar-search")).toBe("closed"),
    );
  });

  it("empties the box with Escape, and closes with Escape in the empty box", async () => {
    const { user } = renderTable();
    const root = getRoot();
    await searchForBob(user);

    await user.keyboard("{Escape}");

    expect(root.getAttribute("data-toolbar-search")).toBe("open");
    expect(getSearchbox().value).toBe("");
    await waitFor(() => expect(shownNames()).toEqual(NAMES));

    await user.keyboard("{Escape}");

    expect(root.getAttribute("data-toolbar-search")).toBe("closed");
    expect(document.activeElement).toBe(getOpenButton());
  });

  it("keeps the Escape that closes the empty search from the elements around the table", async () => {
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it only records the keys that reach it.
      <div onKeyDown={onKeyDown}>
        <DataTable<Person>
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          showToolbar
        />
      </div>,
    );
    const user = userEvent.setup();
    await user.click(getOpenButton());

    await user.keyboard("{Escape}");

    expect(getRoot().getAttribute("data-toolbar-search")).toBe("closed");
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("closes only the search with Escape in a Dialog, and the Dialog with the next one", async () => {
    const onClose = vi.fn();
    function TableInDialog() {
      const [isOpen, setIsOpen] = useState(true);
      return (
        <Dialog
          open={isOpen}
          onClose={() => {
            setIsOpen(false);
            onClose();
          }}
        >
          <DialogTitle>Team</DialogTitle>
          <DataTable<Person>
            label="People"
            rows={PEOPLE}
            columns={COLUMNS}
            showToolbar
          />
        </Dialog>
      );
    }
    render(<TableInDialog />);
    const user = userEvent.setup();
    const queryDialog = () => screen.queryByRole("dialog", { name: "Team" });
    await screen.findByRole("dialog", { name: "Team" });
    await user.click(getOpenButton());

    await user.keyboard("{Escape}");

    expect(getRoot().getAttribute("data-toolbar-search")).toBe("closed");
    expect(document.activeElement).toBe(getOpenButton());
    expect(onClose).not.toHaveBeenCalled();
    expect(queryDialog()).not.toBeNull();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(queryDialog()).toBeNull());
  });

  it("clears the query on Escape from Clear search, focuses the input, and closes on the next Escape without closing a Dialog", async () => {
    const onClose = vi.fn();
    function TableInDialog() {
      const [isOpen, setIsOpen] = useState(true);
      return (
        <Dialog
          open={isOpen}
          onClose={() => {
            setIsOpen(false);
            onClose();
          }}
        >
          <DialogTitle>Team</DialogTitle>
          <DataTable<Person>
            label="People"
            rows={PEOPLE}
            columns={COLUMNS}
            showToolbar
          />
        </Dialog>
      );
    }
    render(<TableInDialog />);
    const user = userEvent.setup();
    await screen.findByRole("dialog", { name: "Team" });
    await searchForBob(user);

    const clearButton = screen.getByRole("button", {
      name: PANELS_LABELS.clearSearch,
    });
    await user.tab();
    expect(document.activeElement).toBe(clearButton);

    await user.keyboard("{Escape}");

    expect(getRoot().getAttribute("data-toolbar-search")).toBe("open");
    expect(getSearchbox().value).toBe("");
    expect(document.activeElement).toBe(getSearchbox());
    await waitFor(() => expect(shownNames()).toEqual(NAMES));
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");

    expect(getRoot().getAttribute("data-toolbar-search")).toBe("closed");
    expect(document.activeElement).toBe(getOpenButton());
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "Team" })).not.toBeNull();
  });

  it("marks the closed search only while it holds a text", async () => {
    const { user } = renderTable();
    const root = getRoot();
    const pressOutside = () =>
      user.click(screen.getByRole("columnheader", { name: /^Name/ }));
    expect(hasDot(root)).toBe(false);

    await user.click(getOpenButton());
    await user.type(getSearchbox(), "bob");
    await pressOutside();
    expect(hasDot(root)).toBe(true);

    await user.click(getOpenButton());
    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.clearSearch }),
    );
    await pressOutside();
    expect(root.getAttribute("data-toolbar-search")).toBe("closed");
    expect(hasDot(root)).toBe(false);
  });

  it("hides the active dot and omits aria-description for a whitespace-only query while keeping spaces between words editable", async () => {
    const { user } = renderTable({ filterDebounceMs: 20 });
    const root = getRoot();
    const pressOutside = () =>
      user.click(screen.getByRole("columnheader", { name: /^Name/ }));

    // Whitespace-only query: no dot and no aria-description after closing.
    await user.click(getOpenButton());
    await user.type(getSearchbox(), "   ");
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
    await pressOutside();

    expect(root.getAttribute("data-toolbar-search")).toBe("closed");
    expect(hasDot(root)).toBe(false);
    expect(getOpenButton().getAttribute("aria-description")).toBeNull();

    // Words with spaces remain editable in the expanded field and produce a meaningful description.
    await user.click(getOpenButton());
    await user.clear(getSearchbox());
    await user.type(getSearchbox(), "alice bob");
    expect(getSearchbox().value).toBe("alice bob");
    await pressOutside();

    expect(hasDot(root)).toBe(true);
    expect(getOpenButton().getAttribute("aria-description")).toBe("alice bob");
  });

  it("hides the other parts of the toolbar only on a narrow table", async () => {
    const { user } = renderTable();

    await user.click(getOpenButton());

    const { classList } = screen.getByRole("toolbar");
    expect(classList.contains(OPEN_TOOLBAR_CLASS)).toBe(true);
    expect(classList.contains(WIDE_TOOLBAR_CLASS)).toBe(false);
  });

  it("stays a plain search field without a Toolbar around it", () => {
    renderTable({ slots: { toolbar: SearchAlone } });

    expect(document.querySelector("[data-toolbar-search]")).toBeNull();
    expect(queryOpenButton()).toBeNull();
    expect(getField().classList.contains("hidden")).toBe(false);
  });
});
