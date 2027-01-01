// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderInRouter } from "../../__tests__/renderInRouter";
import { MODE_STORAGE_KEY } from "../../constants/colorMode";

type ModeButtonName = "Use dark mode" | "Use light mode";

/** Stubs the colour mode of the system. The result changes the mode while the page is open. */
const stubSystemMode = (isDark: boolean) => {
  const listeners = new Set<() => void>();
  const system = {
    matches: isDark,
    addEventListener: (_: string, listener: () => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_: string, listener: () => void) => {
      listeners.delete(listener);
    },
  };
  const other = {
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  vi.stubGlobal("matchMedia", (query: string) =>
    query === "(prefers-color-scheme: dark)" ? system : other,
  );
  return (nextIsDark: boolean) => {
    system.matches = nextIsDark;
    act(() => {
      for (const listener of listeners) listener();
    });
  };
};

// The hook of the colour mode keeps the choice in a variable of its module, so each test loads
// the header again.
beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-switching");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-switching");
});

const renderHeader = async (path = "/") => {
  const { default: SiteHeader } = await import("./SiteHeader");
  return renderInRouter(<SiteHeader />, path);
};

const queryModeButton = (name: ModeButtonName) =>
  screen.queryByRole("button", { name });

const pressModeButton = (name: ModeButtonName) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

const getTheme = () => document.documentElement.getAttribute("data-theme");

const isSwitching = () =>
  document.documentElement.hasAttribute("data-switching");

/** Waits for the next animation frame. A callback that was requested before runs first. */
const waitForFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

describe("the colour mode switch", () => {
  it("marks the page as switching right after a press, with the new mode", async () => {
    stubSystemMode(false);
    await renderHeader();

    expect(isSwitching()).toBe(false);

    pressModeButton("Use dark mode");

    expect(isSwitching()).toBe(true);
    expect(getTheme()).toBe("dark");
  });

  it("removes the switching mark in the next frame and keeps the new mode", async () => {
    stubSystemMode(false);
    await renderHeader();
    pressModeButton("Use dark mode");
    expect(isSwitching()).toBe(true);

    await waitForFrame();

    expect(isSwitching()).toBe(false);
    expect(getTheme()).toBe("dark");
  });

  it("switches to dark mode and back, and saves each choice", async () => {
    stubSystemMode(false);
    await renderHeader();

    expect(getTheme()).toBeNull();

    pressModeButton("Use dark mode");

    expect(getTheme()).toBe("dark");
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe("dark");
    expect(queryModeButton("Use light mode")).not.toBeNull();

    pressModeButton("Use light mode");

    expect(getTheme()).toBe("light");
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe("light");
    expect(queryModeButton("Use dark mode")).not.toBeNull();
  });
});

describe("the source of the colour mode", () => {
  it.each([
    ["saved dark", "dark", false, "Use light mode" as const],
    ["saved light on a dark system", "light", true, "Use dark mode" as const],
    ["nothing saved on a dark system", null, true, "Use light mode" as const],
    ["nothing saved on a light system", null, false, "Use dark mode" as const],
  ])("starts from %s", async (_, saved, isSystemDark, name) => {
    stubSystemMode(isSystemDark);
    if (saved != null) localStorage.setItem(MODE_STORAGE_KEY, saved);

    await renderHeader();

    expect(queryModeButton(name)).not.toBeNull();
  });

  it("follows the system until a person chooses", async () => {
    const changeSystem = stubSystemMode(false);
    await renderHeader();

    changeSystem(true);

    expect(queryModeButton("Use light mode")).not.toBeNull();

    pressModeButton("Use light mode");
    changeSystem(false);
    changeSystem(true);

    expect(queryModeButton("Use dark mode")).not.toBeNull();
  });

  it("still switches if the browser denies storage", async () => {
    stubSystemMode(false);
    const deny = () => {
      throw new Error("The browser denies storage");
    };
    vi.stubGlobal("localStorage", {
      getItem: deny,
      setItem: deny,
      clear: () => {},
    });
    await renderHeader();

    pressModeButton("Use dark mode");

    expect(getTheme()).toBe("dark");
    expect(queryModeButton("Use light mode")).not.toBeNull();

    pressModeButton("Use light mode");

    expect(getTheme()).toBe("light");
    expect(queryModeButton("Use dark mode")).not.toBeNull();
  });
});

const openMenu = async (path: string) => {
  stubSystemMode(false);
  const router = await renderHeader(path);
  fireEvent.click(screen.getByRole("button", { name: "Open the menu" }));
  const menu = await screen.findByRole("dialog", { name: "Menu" });
  return { router, menu };
};

const queryMenu = () => screen.queryByRole("dialog", { name: "Menu" });

const REPOSITORY_LINK = {
  name: "harmos-ui on GitHub",
  href: "https://github.com/romardoinog/harmos-ui",
};

describe("the menu on a phone", () => {
  it("opens with the pages of the site", async () => {
    const { menu } = await openMenu("/guides/theme");

    expect(
      within(menu).getByRole("navigation", { name: "Pages" }),
    ).toBeDefined();
  });

  it("closes with its close button", async () => {
    const { menu } = await openMenu("/guides/theme");
    const close = within(menu).getByRole("button", { name: "Close the menu" });

    fireEvent.click(close);

    await waitFor(() => expect(queryMenu()).toBeNull());
  });

  it("closes with Escape", async () => {
    const { menu } = await openMenu("/guides/theme");

    fireEvent.keyDown(menu, { key: "Escape" });

    await waitFor(() => expect(queryMenu()).toBeNull());
  });

  it("marks the current page", async () => {
    const { menu } = await openMenu("/guides/theme");

    const current = menu.querySelectorAll('[aria-current="page"]');

    expect(current).toHaveLength(1);
    expect(current[0]).toBe(within(menu).getByRole("link", { name: "Theme" }));
  });

  it("closes and changes the address after a press on a page", async () => {
    const { router, menu } = await openMenu("/guides/theme");

    fireEvent.click(within(menu).getByRole("link", { name: "Usage" }));

    await waitFor(() =>
      expect(router.history.location.pathname).toBe("/guides/usage"),
    );
    await waitFor(() => expect(queryMenu()).toBeNull());
  });

  it("holds one link to GitHub that opens in the same tab", async () => {
    const { menu } = await openMenu("/guides/theme");

    const links = menu.querySelectorAll('a[href^="https://github.com/"]');

    expect(links).toHaveLength(1);
    expect(links[0]).toBe(
      within(menu).queryByRole("link", { name: REPOSITORY_LINK.name }),
    );
    expect(links[0]?.getAttribute("href")).toBe(REPOSITORY_LINK.href);
    expect(links[0]?.getAttribute("target")).toBeNull();
  });

  it.each([
    "/",
    "/components/button",
    "/data-table",
    "/data-table/sorting",
    "/data-table/no-such-page",
    // A static host can add a slash at the end of an address.
    "/data-table/",
    "/data-table/sorting/",
  ])(
    "names the repository of the site in its GitHub link on %s",
    async (path) => {
      const { menu } = await openMenu(path);

      const found = within(menu).queryByRole("link", {
        name: REPOSITORY_LINK.name,
      });

      expect(found?.getAttribute("href")).toBe(REPOSITORY_LINK.href);
    },
  );

  it("keeps the same GitHub link after the part of the site changes", async () => {
    const { router, menu } = await openMenu("/data-table/sorting");
    expect(
      within(menu)
        .queryByRole("link", { name: REPOSITORY_LINK.name })
        ?.getAttribute("href"),
    ).toBe(REPOSITORY_LINK.href);

    fireEvent.click(within(menu).getByRole("link", { name: "Theme" }));
    await waitFor(() =>
      expect(router.history.location.pathname).toBe("/guides/theme"),
    );
    await waitFor(() => expect(queryMenu()).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Open the menu" }));
    const reopened = await screen.findByRole("dialog", { name: "Menu" });

    const found = await within(reopened).findByRole("link", {
      name: REPOSITORY_LINK.name,
    });
    expect(found.getAttribute("href")).toBe(REPOSITORY_LINK.href);
    expect(
      reopened.querySelectorAll('a[href^="https://github.com/"]'),
    ).toHaveLength(1);
  });

  // The build writes one `404.html` for every address that no route has, so the link must not
  // change with the address.
  it.each(["/no-such-page", "/data-table/no/such/page"])(
    "links to the repository of the site on GitHub for the unknown address %s",
    async (path) => {
      const { menu } = await openMenu(path);

      const found = within(menu).queryByRole("link", {
        name: REPOSITORY_LINK.name,
      });

      expect(found?.getAttribute("href")).toBe(REPOSITORY_LINK.href);
    },
  );
});
