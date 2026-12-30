// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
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

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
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

// The examples load before the tests, so no test waits for the files of an example.
beforeAll(async () => {
  await Promise.all([
    loadExample("button", "Variants"),
    loadExample("button", "Sizes"),
    loadExample("checkbox", "SelectAll"),
    loadExample("accordion", "Controlled"),
    loadExample("data-table/list-view", "Cards"),
  ]);
});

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
  await screen.findByRole("tab", { name: "Preview" });
};

const pressTab = (name: "Preview" | "Code") => {
  fireEvent.click(screen.getByRole("tab", { name }));
};

/** Returns the panel that a tab names with `aria-controls`. */
const getPanel = (tabName: "Preview" | "Code"): HTMLElement => {
  const tab = screen.getByRole("tab", { name: tabName });
  const id = tab.getAttribute("aria-controls");
  const panel = id == null ? null : document.getElementById(id);
  if (panel == null) throw new Error(`The tab ${tabName} names no panel`);
  return panel;
};

/** A panel with `hidden` shows nothing, and the preview hides with the class `invisible`. */
const isShown = (panel: HTMLElement) =>
  !panel.hidden && !panel.classList.contains("invisible");

const querySwitch = () =>
  screen.queryByRole("group", { name: "Preview width" });

describe("the tabs of an example", () => {
  it("loads the example only after the observer reports the card in view", async () => {
    renderCard("button", "Variants");

    expect(screen.queryByRole("tab")).toBeNull();

    await reportInView(false);

    expect(screen.queryByRole("tab")).toBeNull();

    await reportInView(true);

    expect(await screen.findByRole("tab", { name: "Preview" })).toBeDefined();
  });

  it("shows an example that was opened before without a new report", async () => {
    await openCard("button", "Sizes");
    cleanup();

    renderCard("button", "Sizes");

    expect(await screen.findByRole("tab", { name: "Preview" })).toBeDefined();
  });

  it("starts with the preview and hides the code", async () => {
    await openCard("checkbox", "SelectAll");

    const preview = screen.getByRole("tab", { name: "Preview" });
    expect(preview.getAttribute("aria-selected")).toBe("true");
    expect(isShown(getPanel("Preview"))).toBe(true);
    expect(isShown(getPanel("Code"))).toBe(false);
  });

  it("shows the code and hides the preview after a press on Code", async () => {
    await openCard("checkbox", "SelectAll");

    pressTab("Code");

    const code = screen.getByRole("tab", { name: "Code" });
    expect(code.getAttribute("aria-selected")).toBe("true");
    expect(isShown(getPanel("Code"))).toBe(true);
    expect(getPanel("Code").textContent).toContain(
      "export default function SelectAll()",
    );
    expect(isShown(getPanel("Preview"))).toBe(false);
  });

  it("keeps the state of the example while the code shows", async () => {
    await openCard("accordion", "Controlled");
    const isMondayOpen = () =>
      screen
        .getByRole("button", { name: "Monday" })
        .getAttribute("aria-expanded");

    expect(isMondayOpen()).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Open all" }));

    expect(isMondayOpen()).toBe("true");

    pressTab("Code");
    pressTab("Preview");

    expect(isMondayOpen()).toBe("true");
    expect(isShown(getPanel("Preview"))).toBe(true);
    expect(isShown(getPanel("Code"))).toBe(false);
  });
});

describe("the preview width of an example", () => {
  it.each([
    ["component", "checkbox", "SelectAll"],
    ["dataTable", "data-table/list-view", "Cards"],
  ] as const)(
    "shows Preview and Code with no width choice on a %s example",
    async (kind, folder, file) => {
      room = 800;

      await openCard(folder, file, kind);

      expect(screen.getByRole("tab", { name: "Preview" })).toBeDefined();
      expect(screen.getByRole("tab", { name: "Code" })).toBeDefined();
      expect(querySwitch()).toBeNull();
      expect(screen.queryByRole("button", { name: "390 px" })).toBeNull();
      expect(screen.queryByRole("button", { name: "768 px" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Full" })).toBeNull();
    },
  );

  it("shows the preview with no width choice after a switch to Code and back", async () => {
    room = 800;

    await openCard("checkbox", "SelectAll");

    pressTab("Code");
    pressTab("Preview");

    expect(isShown(getPanel("Preview"))).toBe(true);
    expect(querySwitch()).toBeNull();
    expect(screen.queryByRole("button", { name: "390 px" })).toBeNull();
    expect(screen.queryByRole("button", { name: "768 px" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Full" })).toBeNull();
  });
});
