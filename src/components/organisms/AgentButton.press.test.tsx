// @vitest-environment happy-dom
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { getRouter } from "../../router";

const LOAD_ERROR =
  "The text of this page did not load. Check your connection and try again.";
const COPY_ERROR =
  "The browser did not copy the prompt. Choose View as Markdown in the menu and copy the text yourself.";
const COPIED_FOR_CHAT = "The prompt is copied. Paste it in the chat.";

const MARKDOWN = "# A page\n\nIts text.";

/** The prompt of a page with this title and the text of `MARKDOWN`. */
const getExpectedPrompt = (title: string) =>
  `Here is the page "${title}" of the Harmos UI documentation. Read it, and use it to answer my questions and to write code.\n\n${MARKDOWN}`;

interface HappyDomSettings {
  disableCSSFileLoading: boolean;
  handleDisabledFileLoadingAsSuccess: boolean;
}

// The page links its style sheet, and no server serves it here.
beforeAll(() => {
  const { happyDOM } = window as unknown as {
    happyDOM?: { settings: HappyDomSettings };
  };
  if (happyDOM == null) return;
  happyDOM.settings.disableCSSFileLoading = true;
  happyDOM.settings.handleDisabledFileLoadingAsSuccess = true;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const getGroup = (): HTMLElement => {
  const group = document.querySelector(
    '[aria-label="Use this page with an agent"]',
  );
  if (!(group instanceof HTMLElement)) throw new Error("No agent buttons");
  return group;
};

/**
 * Renders a whole page, because the button reads the address from the route that shows it. The
 * root route draws the whole document, so React renders it into `document`.
 *
 * The button keeps each loaded prompt for the life of the module. Each test therefore opens a
 * page that no other test of this file opens.
 */
const openPage = async (path: string) => {
  const router = getRouter();
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) });
  await router.load();
  render(<RouterProvider router={router} />, { container: document });
  await waitFor(() => expect(getGroup()).toBeDefined());
};

const getButton = (name: string) =>
  within(getGroup()).getByRole("button", { name });

const textResponse = (status: number, text: string) => {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
  } as unknown as Response;
};

const stubFetch = (answer: () => Promise<Response>) => {
  const spy = vi.fn((_path: string) => answer());
  vi.stubGlobal("fetch", spy);
  return spy;
};

class ClipboardItemStub {
  readonly data: Record<string, Promise<Blob>>;

  constructor(data: Record<string, Promise<Blob>>) {
    this.data = data;
  }
}

const stubClipboard = (write: (item: ClipboardItemStub) => Promise<void>) => {
  vi.stubGlobal("ClipboardItem", ClipboardItemStub);
  vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
    write: async (items: ReadonlyArray<ClipboardItemStub>) => {
      const [item] = items;
      if (item == null) throw new Error("Nothing to write");
      await write(item);
    },
  } as unknown as Clipboard);
};

/** A clipboard that takes the text. The result holds each text that reached it. */
const stubWorkingClipboard = () => {
  const written: Array<string> = [];
  stubClipboard(async (item) => {
    const blob = await item.data["text/plain"];
    if (blob == null) throw new Error("No plain text");
    written.push(await blob.text());
  });
  return written;
};

const press = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

const expectMessage = async (message: string) => {
  expect((await screen.findAllByText(message)).length).toBeGreaterThan(0);
};

const openMenu = async () => {
  await press(getButton("More ways to use this page with an agent"));
  return screen.findByRole("menu");
};

describe("the button that copies the prompt of a page", () => {
  it("copies the prompt with the Markdown of the page, and loads the file once", async () => {
    const fetch = stubFetch(async () => textResponse(200, MARKDOWN));
    const written = stubWorkingClipboard();
    await openPage("/guides/installation");
    vi.useFakeTimers();

    await press(getButton("Copy as prompt"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(written).toEqual([getExpectedPrompt("Installation")]);
    expect(getButton("Copied")).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });

    expect(getButton("Copied")).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    await press(getButton("Copy as prompt"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(written).toHaveLength(2);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/guides/installation.md");
  });

  it("stays named Copied for 1500 ms after the last press", async () => {
    stubFetch(async () => textResponse(200, MARKDOWN));
    const written = stubWorkingClipboard();
    await openPage("/components/badge");
    vi.useFakeTimers();

    await press(getButton("Copy as prompt"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    await press(getButton("Copied"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(written).toHaveLength(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });

    expect(getButton("Copied")).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(getButton("Copy as prompt")).toBeDefined();
    expect(
      within(getGroup()).queryByRole("button", { name: "Copied" }),
    ).toBeNull();
  });

  it("tells to copy the text by hand if only the copy fails", async () => {
    stubFetch(async () => textResponse(200, MARKDOWN));
    stubClipboard(async () => {
      throw new Error("The browser refuses");
    });
    await openPage("/guides/colours");

    await press(getButton("Copy as prompt"));

    await expectMessage(COPY_ERROR);
    expect(screen.queryByText(LOAD_ERROR)).toBeNull();
    expect(getButton("Copy as prompt")).toBeDefined();
  });
});

describe("a text of a page that does not load", () => {
  it.each([
    {
      failure: "the server answers 404",
      path: "/guides/usage",
      title: "Usage",
      fail: async () => textResponse(404, "Not found"),
    },
    {
      failure: "the network fails",
      path: "/guides/theme",
      title: "Theme",
      fail: async (): Promise<Response> => {
        throw new TypeError("Failed to fetch");
      },
    },
  ])(
    "tells that the text did not load if $failure, and loads again at the next press",
    async ({ path, title, fail }) => {
      let answer: () => Promise<Response> = fail;
      const fetch = stubFetch(() => answer());
      const written = stubWorkingClipboard();
      await openPage(path);

      await press(getButton("Copy as prompt"));

      await expectMessage(LOAD_ERROR);
      expect(written).toEqual([]);
      expect(getButton("Copy as prompt")).toBeDefined();

      answer = async () => textResponse(200, MARKDOWN);
      await press(getButton("Copy as prompt"));

      await waitFor(() => expect(getButton("Copied")).toBeDefined());
      expect(written).toEqual([getExpectedPrompt(title)]);
      expect(fetch).toHaveBeenCalledTimes(2);
    },
  );

  it("shows no message for a load before a press until a person presses", async () => {
    stubFetch(async () => textResponse(500, "Broken"));
    stubWorkingClipboard();
    await openPage("/components/portal");

    await act(async () => {
      fireEvent.pointerEnter(getGroup());
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.queryByText(LOAD_ERROR)).toBeNull();

    await press(getButton("Copy as prompt"));

    await expectMessage(LOAD_ERROR);
  });
});

describe("the load of a prompt before a press", () => {
  it.each([
    {
      event: "the pointer enters the buttons",
      path: "/guides/agent-guide",
      file: "/guides/agent-guide.md",
      enter: () => fireEvent.pointerEnter(getGroup()),
    },
    {
      event: "a button gets the focus",
      path: "/data-table/agent-guide",
      file: "/data-table/agent-guide.md",
      enter: () => fireEvent.focus(getButton("Copy as prompt")),
    },
  ])(
    "loads the file before a press when $event",
    async ({ path, file, enter }) => {
      const fetch = stubFetch(async () => textResponse(200, MARKDOWN));
      const written = stubWorkingClipboard();
      await openPage(path);

      expect(fetch).not.toHaveBeenCalled();

      await act(async () => {
        enter();
      });

      expect(fetch).toHaveBeenCalledWith(file);

      await press(getButton("Copy as prompt"));

      await waitFor(() => expect(written).toHaveLength(1));
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );
});

describe("the menu of the other ways to use a page", () => {
  it("has two chats and a link to the Markdown file", async () => {
    stubFetch(async () => textResponse(200, MARKDOWN));
    await openPage("/guides/style-settings");

    const menu = within(await openMenu());

    expect(
      menu.getByRole("menuitem", { name: "Open in Claude" }),
    ).toBeDefined();
    expect(
      menu.getByRole("menuitem", { name: "Open in ChatGPT" }),
    ).toBeDefined();
    const link = menu.getByRole("menuitem", { name: "View as Markdown" });
    expect(link.getAttribute("href")).toBe("/guides/style-settings.md");
    expect(link.getAttribute("target")).toBe("_blank");
  });
});

describe("a chat in the menu", () => {
  it.each([
    {
      item: "Open in Claude",
      href: "https://claude.ai/new",
      path: "/guides/variants",
    },
    {
      item: "Open in ChatGPT",
      href: "https://chatgpt.com/",
      path: "/guides/own-component",
    },
  ])("$item opens the tab only after the copy worked", async (chat) => {
    stubFetch(async () => textResponse(200, MARKDOWN));
    const finishers: Array<() => void> = [];
    stubClipboard(
      () =>
        new Promise<void>((resolve) => {
          finishers.push(resolve);
        }),
    );
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    await openPage(chat.path);
    const menu = within(await openMenu());

    await press(menu.getByRole("menuitem", { name: chat.item }));
    await waitFor(() => expect(finishers).toHaveLength(1));

    expect(open).not.toHaveBeenCalled();

    await act(async () => {
      for (const finish of finishers) finish();
    });

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(open).toHaveBeenCalledWith(chat.href, "_blank", "noopener");
    await expectMessage(COPIED_FOR_CHAT);

    // A browser can block the first tab, so the message has a button that opens it again.
    const again = { name: "Open the chat", hidden: true };
    await press(await screen.findByRole("button", again));

    expect(open).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenLastCalledWith(chat.href, "_blank", "noopener");
  });

  it("opens no tab if the copy fails", async () => {
    stubFetch(async () => textResponse(200, MARKDOWN));
    stubClipboard(async () => {
      throw new Error("The browser refuses");
    });
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    await openPage("/guides/ai-agents");
    const menu = within(await openMenu());

    await press(menu.getByRole("menuitem", { name: "Open in Claude" }));

    await expectMessage(COPY_ERROR);
    expect(open).not.toHaveBeenCalled();
    expect(screen.queryByText(COPIED_FOR_CHAT)).toBeNull();
  });
});
