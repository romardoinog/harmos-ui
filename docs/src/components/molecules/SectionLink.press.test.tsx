// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import SectionLink from "./SectionLink";

const NAME = "Copy the link to Button";
const COPIED = "Link copied";
const REFUSED =
  "The browser did not copy the link. Copy it from the address bar.";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  // A press follows the link, so the next test starts from a clean address.
  window.history.replaceState(null, "", "/");
});

/** Replaces the clipboard of the browser with one that only has `writeText`. */
const stubClipboard = (writeText: (text: string) => Promise<void>) => {
  const spy = vi.fn(writeText);
  vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
    writeText: spy,
  } as unknown as Clipboard);
  return spy;
};

const renderLink = () => {
  render(
    <SnackbarProvider>
      <SectionLink id="api-Button" title="Button" />
    </SnackbarProvider>,
  );
};

const getLink = () => screen.getByRole("link", { name: NAME });

/**
 * Presses the control. `callsInPress` counts the writes that started before the press returned,
 * because a browser can refuse a write that starts later.
 */
const pressLink = async (writeText: ReturnType<typeof stubClipboard>) => {
  let callsInPress = 0;
  let isDefaultAllowed = false;
  await act(async () => {
    isDefaultAllowed = fireEvent.click(getLink());
    callsInPress = writeText.mock.calls.length;
  });
  return { callsInPress, isDefaultAllowed };
};

describe("the link control of a section", () => {
  it("is a link to the section with the name of the section", () => {
    renderLink();

    expect(getLink().getAttribute("href")).toBe("#api-Button");
  });

  it.each([
    {
      address: "a page",
      path: "/components/button",
      copied: "/components/button#api-Button",
    },
    {
      address: "a page with a query",
      path: "/components/button?tab=code",
      copied: "/components/button?tab=code#api-Button",
    },
    {
      address: "another section of a page",
      path: "/components/button#api",
      copied: "/components/button#api-Button",
    },
  ])(
    "copies the address of its section from $address, and shows that it did",
    async ({ path, copied }) => {
      const writeText = stubClipboard(async () => {});
      renderLink();
      // The address changes after the render, so the control must read it at the press.
      window.history.replaceState(null, "", path);
      const url = `${window.location.origin}${copied}`;

      expect(window.location.pathname).toBe("/components/button");
      expect(screen.queryByText(COPIED)).toBeNull();

      const { callsInPress, isDefaultAllowed } = await pressLink(writeText);

      expect(callsInPress).toBe(1);
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith(url);
      expect((await screen.findAllByText(COPIED)).length).toBeGreaterThan(0);
      expect(screen.queryByRole("alert")).toBeNull();
      expect(isDefaultAllowed).toBe(true);
    },
  );

  it("shows an error if the browser refuses, and still follows the link", async () => {
    const writeText = stubClipboard(async () => {
      throw new Error("The browser refuses");
    });
    renderLink();

    const { isDefaultAllowed } = await pressLink(writeText);

    // Only a message with the severity `error` is an alert.
    expect((await screen.findByRole("alert")).textContent).toBe(REFUSED);
    expect(screen.queryByText(COPIED)).toBeNull();
    expect(isDefaultAllowed).toBe(true);
  });
});
