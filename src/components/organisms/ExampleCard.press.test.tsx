// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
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
import ExampleCard from "./ExampleCard";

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

const renderCard = (folder: string, file: string) => {
  render(
    <SnackbarProvider>
      <ExampleCard
        folder={folder}
        example={{ file, title: file, text: "What it shows." }}
        kind="component"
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
const openCard = async (folder: string, file: string) => {
  renderCard(folder, file);
  await reportInView(true);
  await screen.findByRole("tab", { name: "Preview" });
};

/** Changes the room of the card and reports it to the observer of the card. */
const resizeRoom = (width: number) => {
  room = width;
  act(() => {
    for (const observer of [...ResizeObserverStub.active]) {
      const isCard = [...observer.elements].some(
        (element) => element.querySelector('[role="tablist"]') != null,
      );
      if (isCard) observer.report();
    }
  });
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

const getPreviewWidth = () => {
  const frame = getPanel("Preview").firstElementChild;
  if (!(frame instanceof HTMLElement)) throw new Error("No preview frame");
  return frame.style.width;
};

const querySwitch = () =>
  screen.queryByRole("group", { name: "Preview width" });

/** Returns the names of the buttons of the width switch, or only of the pressed ones. */
const getSwitchNames = (pressed?: boolean) => {
  const group = screen.getByRole("group", { name: "Preview width" });
  return within(group)
    .getAllByRole("button", pressed == null ? {} : { pressed })
    .map((button) => button.textContent ?? "");
};

const pressWidth = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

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

describe("the width switch of an example", () => {
  it.each([
    [800, ["390 px", "768 px", "Full"]],
    [768, ["390 px", "768 px", "Full"]],
    [767, ["390 px", "Full"]],
    [500, ["390 px", "Full"]],
    [390, ["390 px", "Full"]],
  ])("offers the widths that fit in %i px", async (width, names) => {
    room = width;

    await openCard("checkbox", "SelectAll");

    expect(getSwitchNames()).toEqual(names);
    expect(getSwitchNames(true)).toEqual(["Full"]);
    expect(getPreviewWidth()).toBe("100%");
  });

  it.each([389, 300])("does not show in %i px", async (width) => {
    room = width;

    await openCard("checkbox", "SelectAll");

    expect(querySwitch()).toBeNull();
    expect(getPreviewWidth()).toBe("100%");
  });
});

describe("a press on the width switch of an example", () => {
  it("gives the preview the pressed width, and the full width again", async () => {
    await openCard("checkbox", "SelectAll");

    pressWidth("390 px");

    expect(getPreviewWidth()).toBe("390px");
    expect(getSwitchNames(true)).toEqual(["390 px"]);

    pressWidth("Full");

    expect(getPreviewWidth()).toBe("100%");
    expect(getSwitchNames(true)).toEqual(["Full"]);
  });

  it("keeps the width after a second press on the pressed button", async () => {
    await openCard("checkbox", "SelectAll");

    pressWidth("390 px");
    pressWidth("390 px");

    expect(getPreviewWidth()).toBe("390px");
    expect(getSwitchNames(true)).toEqual(["390 px"]);
  });

  it("does not show with the code, and returns with the chosen width", async () => {
    await openCard("checkbox", "SelectAll");
    pressWidth("390 px");

    pressTab("Code");

    expect(querySwitch()).toBeNull();

    pressTab("Preview");

    expect(getSwitchNames(true)).toEqual(["390 px"]);
    expect(getPreviewWidth()).toBe("390px");
  });

  it("makes the preview full while the chosen width does not fit", async () => {
    await openCard("checkbox", "SelectAll");
    pressWidth("768 px");

    resizeRoom(500);

    expect(getSwitchNames()).toEqual(["390 px", "Full"]);
    expect(getSwitchNames(true)).toEqual(["Full"]);
    expect(getPreviewWidth()).toBe("100%");

    resizeRoom(800);

    expect(getSwitchNames(true)).toEqual(["768 px"]);
    expect(getPreviewWidth()).toBe("768px");
  });
});
