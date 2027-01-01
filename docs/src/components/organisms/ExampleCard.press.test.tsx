// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { loadExample } from "../../utils/loadExample";
import ExampleCard, { type ExampleKind } from "./ExampleCard";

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

/** happy-dom never reports a new size, so a test reports it. */
class ResizeObserverStub {
  static readonly active = new Set<ResizeObserverStub>();
  private readonly callback: ResizeObserverCallback;
  readonly elements = new Set<Element>();

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe(element: Element) {
    this.elements.add(element);
    ResizeObserverStub.active.add(this);
  }

  unobserve(element: Element) {
    this.elements.delete(element);
  }

  disconnect() {
    this.elements.clear();
    ResizeObserverStub.active.delete(this);
  }

  report() {
    this.callback([], this as unknown as ResizeObserver);
  }
}

/** The width that every element reports. happy-dom has no layout. */
let room = 800;

const clientWidth = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "clientWidth",
);

// The examples load before the tests, so no test waits for the files of an example. The first import
// of the table takes about 2 seconds alone and more than 5 under load, so this load has its own limit.
beforeAll(async () => {
  await Promise.all([
    loadExample("button", "Variants"),
    loadExample("button", "Sizes"),
    loadExample("checkbox", "SelectAll"),
    loadExample("data-table/list-view", "Cards"),
  ]);
}, 30_000);

beforeEach(() => {
  room = 800;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => room,
  });
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
});

afterEach(() => {
  cleanup();
  IntersectionObserverStub.active.clear();
  ResizeObserverStub.active.clear();
  vi.unstubAllGlobals();
  if (clientWidth == null) {
    Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
  } else {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
  }
});

const renderCard = (
  folder: string,
  file: string,
  kind: ExampleKind = "component",
) => {
  render(
    <SnackbarProvider>
      <ExampleCard
        folder={folder}
        example={{ file, title: file, text: "What it shows." }}
        kind={kind}
        height={null}
      />
    </SnackbarProvider>,
  );
};

const reportInView = async (isIntersecting: boolean) => {
  await act(async () => {
    for (const observer of [...IntersectionObserverStub.active]) {
      observer.report(isIntersecting);
    }
  });
};

/** Renders a card and brings it into view. */
const openCard = async (
  folder: string,
  file: string,
  kind: ExampleKind = "component",
) => {
  renderCard(folder, file, kind);
  await reportInView(true);
  await screen.findByRole("button", { name: "Show code" });
};

const queryCodeButton = () =>
  screen.queryByRole("button", { name: "Show code" });

/** Presses the code button with the focus on it, as a press with the keyboard does. */
const pressCodeButton = (name: "Show code" | "Hide code") => {
  const button = screen.getByRole("button", { name });
  button.focus();
  fireEvent.click(button);
};

/** Returns the region that the code button names with `aria-controls`. */
const getCodeRegion = (name: "Show code" | "Hide code"): HTMLElement => {
  const button = screen.getByRole("button", { name });
  const id = button.getAttribute("aria-controls");
  const region = id == null ? null : document.getElementById(id);
  if (region == null) throw new Error(`The button ${name} names no region`);
  return region;
};

const querySwitch = () =>
  screen.queryByRole("group", { name: "Preview width" });

describe("an example card", () => {
  // No test reports this example in view, so the card has not seen it before and creates an observer.
  it("watches for the card from 1500 pixels before the screen", () => {
    renderCard("checkbox", "Basic");

    expect(
      [...IntersectionObserverStub.active].map(({ rootMargin }) => rootMargin),
    ).toEqual(["1500px 0px"]);
  });

  it("loads the example only after the observer reports the card in view", async () => {
    renderCard("button", "Variants");

    expect(queryCodeButton()).toBeNull();

    await reportInView(false);

    expect(queryCodeButton()).toBeNull();

    await reportInView(true);

    expect(
      await screen.findByRole("button", { name: "Show code" }),
    ).toBeDefined();
  });

  it("shows an example that was opened before without a new report", async () => {
    await openCard("button", "Sizes");
    cleanup();

    renderCard("button", "Sizes");

    expect(
      await screen.findByRole("button", { name: "Show code" }),
    ).toBeDefined();
  });

  it.each([
    ["component", "checkbox", "SelectAll"],
    ["dataTable", "data-table/list-view", "Cards"],
  ] as const)(
    "has no tabs, one Show code button and hidden code on a %s example",
    async (kind, folder, file) => {
      await openCard(folder, file, kind);

      expect(document.querySelectorAll('[role="tab"]')).toHaveLength(0);
      expect(document.querySelectorAll('[role="tabpanel"]')).toHaveLength(0);
      const buttons = screen.getAllByRole("button", { name: "Show code" });
      expect(buttons).toHaveLength(1);
      expect(buttons[0]?.hasAttribute("aria-expanded")).toBe(false);
      expect(getCodeRegion("Show code").hidden).toBe(true);
    },
  );

  it("shows the code after a press on Show code and hides it after a press on Hide code", async () => {
    await openCard("checkbox", "SelectAll");
    const region = getCodeRegion("Show code");

    expect(region.hidden).toBe(true);

    pressCodeButton("Show code");

    expect(getCodeRegion("Hide code")).toBe(region);
    expect(region.hidden).toBe(false);
    expect(region.textContent).toContain(
      'const TASKS = ["Write the text", "Check the pictures", "Send the letter"];',
    );
    expect(region.textContent).toContain("export default function SelectAll()");
    expect(queryCodeButton()).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Hide code" }),
    );

    pressCodeButton("Hide code");

    expect(region.hidden).toBe(true);
    expect(screen.queryByRole("button", { name: "Hide code" })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Show code" }),
    );
  });

  it("keeps a ticked box ticked and the preview in view when the code opens", async () => {
    await openCard("checkbox", "SelectAll");
    const getBox = () =>
      screen.getByRole("checkbox", { name: "Check the pictures" });
    const box = getBox();

    expect(box.getAttribute("aria-checked")).toBe("false");

    const label = box.closest("label");
    if (label == null) throw new Error("The checkbox has no label");
    // Press the label text: in happy-dom, a press on the box inside a label ticks it twice.
    fireEvent.click(within(label).getByText("Check the pictures"));

    expect(box.getAttribute("aria-checked")).toBe("true");

    pressCodeButton("Show code");

    expect(getCodeRegion("Hide code").hidden).toBe(false);
    // The same element: the preview did not mount again.
    expect(getBox()).toBe(box);
    expect(box.getAttribute("aria-checked")).toBe("true");
    expect(box.closest("[hidden], .invisible")).toBeNull();
  });

  it("cuts long code to 16 lines with a button that shows all lines", async () => {
    await openCard("checkbox", "SelectAll");

    pressCodeButton("Show code");

    const region = getCodeRegion("Hide code");
    expect(
      within(region).getByRole("button", { name: /^Show all \d+ lines$/ }),
    ).toBeDefined();
    // `CodeBlock` renders each line as one child of `code`.
    expect(region.querySelectorAll("code > span")).toHaveLength(16);
  });

  it("opens only its own code if a page holds two examples", async () => {
    // One tree, as on a page: two trees can give two regions the same `id`.
    render(
      <SnackbarProvider>
        {["Variants", "Sizes"].map((file) => (
          <ExampleCard
            key={file}
            folder="button"
            example={{ file, title: file, text: "What it shows." }}
            kind="component"
            height={null}
          />
        ))}
      </SnackbarProvider>,
    );
    await reportInView(true);
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "Show code" })).toHaveLength(
        2,
      );
    });
    const [first, second] = screen.getAllByRole("button", {
      name: "Show code",
    });
    if (first == null || second == null) return;
    const getRegion = (button: HTMLElement) =>
      document.getElementById(button.getAttribute("aria-controls") ?? "");
    const firstRegion = getRegion(first);
    const secondRegion = getRegion(second);

    expect(firstRegion).not.toBeNull();
    expect(secondRegion).not.toBeNull();
    expect(secondRegion).not.toBe(firstRegion);
    expect(first.closest("section")?.contains(firstRegion)).toBe(true);
    expect(second.closest("section")?.contains(secondRegion)).toBe(true);

    fireEvent.click(second);

    expect(secondRegion?.hidden).toBe(false);
    expect(firstRegion?.hidden).toBe(true);
    expect(first.textContent).toBe("Show code");
    expect(second.textContent).toBe("Hide code");
  });

  it("holds no section inside the section of the example", async () => {
    renderCard("checkbox", "SelectAll");
    await reportInView(true);
    await screen.findByRole("checkbox", { name: "All tasks" });

    expect(document.querySelectorAll("section")).toHaveLength(1);
  });
});

describe("the preview width of an example", () => {
  it.each([
    ["component", "checkbox", "SelectAll"],
    ["dataTable", "data-table/list-view", "Cards"],
  ] as const)(
    "shows the code button with no width choice on a %s example",
    async (kind, folder, file) => {
      room = 800;

      await openCard(folder, file, kind);

      expect(screen.getByRole("button", { name: "Show code" })).toBeDefined();
      expect(querySwitch()).toBeNull();
      expect(screen.queryByRole("button", { name: "390 px" })).toBeNull();
      expect(screen.queryByRole("button", { name: "768 px" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Full" })).toBeNull();
    },
  );

  it("shows no width choice after the code opens and closes", async () => {
    room = 800;

    await openCard("checkbox", "SelectAll");

    pressCodeButton("Show code");
    pressCodeButton("Hide code");

    expect(querySwitch()).toBeNull();
    expect(screen.queryByRole("button", { name: "390 px" })).toBeNull();
    expect(screen.queryByRole("button", { name: "768 px" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Full" })).toBeNull();
  });
});
