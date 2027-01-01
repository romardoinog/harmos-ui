// @vitest-environment happy-dom
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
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
import { COMPONENT_CARDS } from "../../generated/componentCards";
import { loadExample } from "../../utils/loadExample";
import ComponentCard from "./ComponentCard";

/** happy-dom never reports an element as in view, so a test reports it. */
class IntersectionObserverStub {
  static readonly active = new Set<IntersectionObserverStub>();
  private readonly callback: IntersectionObserverCallback;
  readonly rootMargin: string | null;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.callback = callback;
    this.rootMargin = options?.rootMargin ?? null;
  }

  observe() {
    IntersectionObserverStub.active.add(this);
  }

  unobserve() {}

  disconnect() {
    IntersectionObserverStub.active.delete(this);
  }

  report(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

/** The card of the Sidebar page as the overview gets it. */
const getSidebarCard = () => {
  const card = COMPONENT_CARDS.find(({ slug }) => slug === "sidebar");
  if (card == null || card.example == null) {
    throw new Error("There is no card of the sidebar with an example");
  }
  return { ...card, example: card.example };
};

// The examples load before the tests, so no test waits for the files of an example.
beforeAll(async () => {
  await Promise.all([
    loadExample("button", "Variants"),
    loadExample("checkbox", "SelectAll"),
    loadExample("sidebar", getSidebarCard().example),
    loadExample("snackbar", "Message"),
  ]);
});

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

afterEach(() => {
  cleanup();
  IntersectionObserverStub.active.clear();
  vi.unstubAllGlobals();
});

const reportInView = async (isIntersecting: boolean) => {
  await act(async () => {
    for (const observer of [...IntersectionObserverStub.active]) {
      observer.report(isIntersecting);
    }
  });
};

/** The part of the card above the name. It holds the example or the summary. */
const getTile = (): HTMLElement => {
  const tile = document.querySelector("[inert]");
  if (!(tile instanceof HTMLElement)) {
    throw new Error("The card has no tile with the inert attribute");
  }
  return tile;
};

/** The grey box of `Skeleton`, or null if the tile holds none. */
const queryGreyBox = () => getTile().querySelector(".animate-pulse");

describe("a component card", () => {
  // No test reports this example in view, so the card has not seen it before and creates an observer.
  it("watches for the card from 400 pixels before the screen", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "button",
          title: "Button",
          group: "Inputs",
          summary: "A button starts an action.",
          example: "Sizes",
        }}
      />,
    );

    expect(
      [...IntersectionObserverStub.active].map(({ rootMargin }) => rootMargin),
    ).toEqual(["400px 0px"]);
  });

  // No other test of this file opens this example, so the card has not seen it before.
  it("holds a grey box until the observer reports the card in view, and then the example", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "checkbox",
          title: "Checkbox",
          group: "Inputs",
          summary: "A checkbox turns one option on or off.",
          example: "SelectAll",
        }}
      />,
    );
    const queryBoxes = () =>
      within(getTile()).queryAllByRole("checkbox", { hidden: true });

    expect(queryGreyBox()).not.toBeNull();
    expect(queryBoxes()).toHaveLength(0);

    await reportInView(false);

    expect(queryGreyBox()).not.toBeNull();
    expect(queryBoxes()).toHaveLength(0);

    await reportInView(true);

    expect(
      await within(getTile()).findByRole("checkbox", {
        name: "All tasks",
        hidden: true,
      }),
    ).toBeDefined();
    expect(queryGreyBox()).toBeNull();
  });

  it("shows the example in an inert tile above the link of the name, and neither holds the other", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "button",
          title: "Button",
          group: "Inputs",
          summary: "A button starts an action.",
          example: "Variants",
        }}
      />,
    );

    await reportInView(true);
    await within(getTile()).findByRole("button", {
      name: "Contained",
      hidden: true,
    });

    const tile = getTile();
    const link = screen.getByRole("link", { name: "Button" });
    expect(document.body.firstElementChild?.firstElementChild?.tagName).toBe(
      "DIV",
    );
    expect(tile.hasAttribute("inert")).toBe(true);
    expect(tile.getAttribute("aria-hidden")).toBe("true");
    expect(link.getAttribute("href")).toBe("/components/button");
    expect(link.textContent).toBe("Button");
    expect(link.contains(tile)).toBe(false);
    expect(tile.contains(link)).toBe(false);
    expect(tile.closest("a")).toBeNull();
    expect(
      tile.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  });

  // `inert` does not stop a listener on `window`, so the example itself must add none.
  it("leaves the shortcut Ctrl+B to the browser on the card of the sidebar", async () => {
    await renderInRouter(<ComponentCard card={getSidebarCard()} />);

    await reportInView(true);
    expect(
      await within(getTile()).findByRole("complementary", { hidden: true }),
    ).toBeDefined();
    // A listener of the example starts in an effect, after the example is on screen.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

    const pressShortcut = async (modifier: "ctrlKey" | "metaKey") => {
      const press = new KeyboardEvent("keydown", {
        key: "b",
        [modifier]: true,
        bubbles: true,
        cancelable: true,
      });
      await act(async () => {
        window.dispatchEvent(press);
      });
      return press.defaultPrevented;
    };

    expect(await pressShortcut("ctrlKey")).toBe(false);
    expect(await pressShortcut("metaKey")).toBe(false);
  });

  it("shows the summary and loads no example if the card has no example", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "button",
          title: "Button",
          group: "Inputs",
          summary: "A `Button` starts an action.",
          example: null,
        }}
      />,
    );
    const expectSummaryOnly = () => {
      const tile = getTile();
      expect(tile.textContent).toContain("A Button starts an action.");
      expect(tile.querySelector("code")?.textContent).toBe("Button");
      expect(queryGreyBox()).toBeNull();
      expect(
        within(tile).queryAllByRole("button", { hidden: true }),
      ).toHaveLength(0);
    };

    expectSummaryOnly();

    await reportInView(true);

    expectSummaryOnly();
  });

  // The example calls `useSnackbar`, which throws without a `SnackbarProvider` around it.
  it("shows the summary and no load error if the example throws while it renders", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "snackbar",
          title: "Snackbar",
          group: "Feedback",
          summary: "A snackbar is a short message.",
          example: "Message",
        }}
      />,
    );

    expect(queryGreyBox()).not.toBeNull();

    await reportInView(true);

    await waitFor(() => {
      expect(getTile().textContent).toContain("A snackbar is a short message.");
    });
    expect(queryGreyBox()).toBeNull();
    expect(
      within(getTile()).queryAllByRole("button", { hidden: true }),
    ).toHaveLength(0);
    expect(document.body.textContent).not.toContain("did not load");
    expect(screen.queryByRole("alert", { hidden: true })).toBeNull();
    expect(screen.getByRole("link", { name: "Snackbar" })).toBeDefined();
  });

  it("shows the summary and no load error if the import of the example fails", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "button",
          title: "Button",
          group: "Inputs",
          summary: "A button starts an action.",
          example: "NoSuchFile",
        }}
      />,
    );

    expect(queryGreyBox()).not.toBeNull();

    await reportInView(true);

    await waitFor(() => {
      expect(getTile().textContent).toContain("A button starts an action.");
    });
    expect(queryGreyBox()).toBeNull();
    expect(document.body.textContent).not.toContain("did not load");
    expect(screen.queryByRole("alert", { hidden: true })).toBeNull();
  });
});
