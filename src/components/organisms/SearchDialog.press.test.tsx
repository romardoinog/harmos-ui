// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { renderInRouter } from "../../__tests__/renderInRouter";
import SearchDialog from "./SearchDialog";

const LINUX = "Mozilla/5.0 (X11; Linux x86_64)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";

const setUserAgent = (userAgent: string) => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
};

// The dialog loads the form at its first opening. Loading it here keeps that wait out of the tests.
beforeAll(async () => {
  await import("./SearchForm");
});

beforeEach(() => {
  setUserAgent(LINUX);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const queryDialog = () => screen.queryByRole("dialog", { name: "Search" });

const findDialog = () => screen.findByRole("dialog", { name: "Search" });

const findField = () =>
  screen.findByRole<HTMLInputElement>("combobox", {
    name: "Search the documentation",
  });

const openSearch = async () => {
  const router = await renderInRouter(<SearchDialog />);
  fireEvent.click(screen.getByRole("button", { name: "Search Ctrl K" }));
  const field = await findField();
  return { router, field };
};

const type = (field: HTMLInputElement, text: string) => {
  fireEvent.change(field, { target: { value: text } });
};

/** A browser submits the form at Enter in its field. happy-dom does not, so the test submits it. */
const pressEnter = (field: HTMLInputElement) => {
  expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(true);
  const { form } = field;
  if (form == null) throw new Error("The field has no form");
  fireEvent.submit(form);
};

const getOptions = () => screen.getAllByRole("option");

const getOption = (index: number): HTMLElement => {
  const option = getOptions()[index];
  if (option == null) throw new Error(`There is no result ${index}`);
  return option;
};

/** Checks that one result only is active, and that the field names it. */
const expectActive = (field: HTMLInputElement, index: number) => {
  const options = getOptions();
  expect(options.map((option) => option.getAttribute("aria-selected"))).toEqual(
    options.map((_, place) => String(place === index)),
  );
  expect(field.getAttribute("aria-activedescendant")).toBe(getOption(index).id);
};

describe("opening the search", () => {
  it("opens with the button Search Ctrl K", async () => {
    await renderInRouter(<SearchDialog />);

    expect(queryDialog()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Search Ctrl K" }));

    expect(await findDialog()).toBeDefined();
    expect(await findField()).toBeDefined();
  });

  it.each([
    ["Ctrl+K on another computer", LINUX, { key: "k", ctrlKey: true }],
    ["Ctrl+K with Caps Lock", LINUX, { key: "K", ctrlKey: true }],
    ["Cmd+K on a Mac", MAC, { key: "k", metaKey: true }],
    ["/ on another computer", LINUX, { key: "/" }],
    ["/ on a Mac", MAC, { key: "/" }],
    // A guard: some keyboards need Shift to type `/`.
    ["Shift+/", LINUX, { key: "/", shiftKey: true }],
  ])("opens with %s", async (_, userAgent, key) => {
    setUserAgent(userAgent);
    await renderInRouter(<SearchDialog />);

    const wasLeftToTheBrowser = fireEvent.keyDown(document.body, key);

    expect(wasLeftToTheBrowser).toBe(false);
    expect(await findDialog()).toBeDefined();
  });
});

describe("a key that leaves the search closed", () => {
  it.each([
    ["Ctrl+Shift+K", LINUX, { key: "K", ctrlKey: true, shiftKey: true }],
    ["Ctrl+Alt+K", LINUX, { key: "k", ctrlKey: true, altKey: true }],
    ["Cmd+Shift+K on a Mac", MAC, { key: "K", metaKey: true, shiftKey: true }],
    ["Cmd+Alt+K on a Mac", MAC, { key: "k", metaKey: true, altKey: true }],
    ["Cmd+K on another computer", LINUX, { key: "k", metaKey: true }],
    ["Ctrl+K on a Mac", MAC, { key: "k", ctrlKey: true }],
    ["K alone", LINUX, { key: "k" }],
    ["Ctrl+/", LINUX, { key: "/", ctrlKey: true }],
    ["Alt+/", LINUX, { key: "/", altKey: true }],
    ["Cmd+/ on a Mac", MAC, { key: "/", metaKey: true }],
    ["Ctrl+/ on a Mac", MAC, { key: "/", ctrlKey: true }],
  ])("does not open with %s", async (_, userAgent, key) => {
    setUserAgent(userAgent);
    await renderInRouter(<SearchDialog />);

    const wasLeftToTheBrowser = fireEvent.keyDown(document.body, key);

    expect(wasLeftToTheBrowser).toBe(true);
    expect(queryDialog()).toBeNull();
  });

  it.each([
    ["an input", <input key="field" data-testid="other" />],
    ["a textarea", <textarea key="field" data-testid="other" />],
    [
      "an editable element",
      <div key="field" contentEditable suppressContentEditableWarning>
        <span data-testid="other">text</span>
      </div>,
    ],
  ])("does not open for / typed in %s", async (_, other) => {
    await renderInRouter(
      <>
        <SearchDialog />
        {other}
      </>,
    );
    const target = screen.getByTestId("other");

    const wasLeftToTheBrowser = fireEvent.keyDown(target, { key: "/" });

    expect(wasLeftToTheBrowser).toBe(true);
    expect(queryDialog()).toBeNull();
  });
});

describe("the button and the dialog of the search", () => {
  it.each([
    ["another computer", LINUX, "Control+K /", "Search Ctrl K"],
    ["a Mac", MAC, "Meta+K /", "Search ⌘K"],
  ])(
    "names its button by its visible text, with the shortcut of %s",
    async (_, userAgent, shortcuts, text) => {
      setUserAgent(userAgent);

      await renderInRouter(<SearchDialog />);

      const button = screen.getByRole("button", { name: text });
      expect(button.hasAttribute("aria-label")).toBe(false);
      expect(button.getAttribute("aria-keyshortcuts")).toBe(shortcuts);
      expect(button.textContent).toBe(text);
    },
  );

  it("closes with Escape", async () => {
    const { field } = await openSearch();

    fireEvent.keyDown(field, { key: "Escape" });

    await waitFor(() => expect(queryDialog()).toBeNull());
  });
});

describe("the results of the search", () => {
  it("finds a page by a text and makes it active", async () => {
    const { field } = await openSearch();

    type(field, "installation");

    expect(getOption(0).textContent).toContain("Installation");
    expect(getOption(0).textContent).toContain(
      "Add the packages and the styles to an app.",
    );
    expectActive(field, 0);
    expect(field.getAttribute("aria-expanded")).toBe("true");
  });

  it("moves the active result with Down and Up, and wraps at both ends", async () => {
    const { field } = await openSearch();

    expect(getOptions()).toHaveLength(8);
    expectActive(field, 0);

    expect(fireEvent.keyDown(field, { key: "ArrowUp" })).toBe(false);
    expectActive(field, 7);

    expect(fireEvent.keyDown(field, { key: "ArrowDown" })).toBe(false);
    expectActive(field, 0);

    fireEvent.keyDown(field, { key: "ArrowDown" });
    expectActive(field, 1);

    fireEvent.keyDown(field, { key: "ArrowUp" });
    expectActive(field, 0);
  });
});

describe("a choice in the search", () => {
  it("goes to the page of the active result at Enter, and closes", async () => {
    const { router, field } = await openSearch();
    fireEvent.keyDown(field, { key: "ArrowDown" });
    fireEvent.keyDown(field, { key: "ArrowDown" });

    expect(getOption(2).textContent).toContain("Installation");

    pressEnter(field);

    await waitFor(() =>
      expect(router.history.location.pathname).toBe("/guides/installation"),
    );
    await waitFor(() => expect(queryDialog()).toBeNull());
  });

  it("goes to the place of a prop on its page at Enter", async () => {
    const { router, field } = await openSearch();
    type(field, "multipleColumnsSortingMode");

    pressEnter(field);

    await waitFor(() =>
      expect(router.history.location.href).toBe(
        "/data-table/sorting#api-props-multipleColumnsSortingMode",
      ),
    );
    await waitFor(() => expect(queryDialog()).toBeNull());
  });

  it("goes to the page of a pressed result, and closes", async () => {
    const { router, field } = await openSearch();
    type(field, "installation");

    fireEvent.click(getOption(0));

    await waitFor(() =>
      expect(router.history.location.pathname).toBe("/guides/installation"),
    );
    await waitFor(() => expect(queryDialog()).toBeNull());
  });

  it("tells that no page matches, and Enter then does nothing", async () => {
    const { router, field } = await openSearch();

    type(field, "zzzzqqq");

    expect(screen.getByText("No page matches “zzzzqqq”.")).toBeDefined();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(field.hasAttribute("aria-activedescendant")).toBe(false);

    pressEnter(field);

    expect(router.history.location.pathname).toBe("/");
    expect(queryDialog()).not.toBeNull();
  });
});

describe("the button that shows all results", () => {
  it("shows all results after a press on Show all, and moves the focus to the field", async () => {
    const { field } = await openSearch();
    type(field, "data table");
    const showAll = { name: /^Show all \d+ results$/ };
    const button = screen.getByRole("button", showAll);
    const total = Number(/\d+/.exec(button.textContent ?? "")?.[0]);

    expect(total).toBeGreaterThan(8);
    expect(getOptions()).toHaveLength(8);

    button.focus();
    fireEvent.click(button);

    expect(getOptions()).toHaveLength(total);
    expect(screen.queryByRole("button", showAll)).toBeNull();
    expect(document.activeElement).toBe(field);
    // The first of the new results.
    expectActive(field, 8);
  });

  it("starts again with 8 results and the first one after a new text", async () => {
    const { field } = await openSearch();
    type(field, "data table");
    fireEvent.click(
      screen.getByRole("button", { name: /^Show all \d+ results$/ }),
    );

    type(field, "table");

    expect(getOptions()).toHaveLength(8);
    expectActive(field, 0);
  });
});
