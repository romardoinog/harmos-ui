import { type ComponentProps } from "react";
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  Sidebar,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "../index";

const PHONE = 375;
const COMPUTER = 1280;
let screenWidth = COMPUTER;
const listeners = new Set<() => void>();

/** Answers the width queries of a screen of `screenWidth` pixels. Other queries do not match. */
function matchesWidth(query: string) {
  const found =
    /(min-width:|max-width:|width\s*(?:<=|>=|<|>))\s*([\d.]+)(px|rem|em)/.exec(
      query,
    );
  if (!found) return false;
  const [, test = "", amount = "", unit = ""] = found;
  const limit = Number(amount) * (unit === "px" ? 1 : 16);
  const results: Record<string, boolean> = {
    "min-width:": screenWidth >= limit,
    "max-width:": screenWidth <= limit,
    ">=": screenWidth >= limit,
    "<=": screenWidth <= limit,
    ">": screenWidth > limit,
    "<": screenWidth < limit,
  };
  const matches = results[test.replace(/^width/, "").trim()] ?? false;
  return query.trim().startsWith("not ") ? !matches : matches;
}

function resizeScreen(width: number) {
  act(() => {
    screenWidth = width;
    for (const listener of listeners) listener();
  });
}

beforeEach(() => {
  screenWidth = COMPUTER;
  vi.stubGlobal("matchMedia", (media: string) => ({
    get matches() {
      return matchesWidth(media);
    },
    media,
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener),
  }));
  // jsdom has no `isContentEditable`.
  Object.defineProperty(HTMLElement.prototype, "isContentEditable", {
    configurable: true,
    get(this: HTMLElement) {
      return (
        this.closest('[contenteditable]:not([contenteditable="false"])') != null
      );
    },
  });
});

afterEach(() => {
  cleanup();
  listeners.clear();
  Reflect.deleteProperty(HTMLElement.prototype, "isContentEditable");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface AppProps {
  provider?: Partial<ComponentProps<typeof SidebarProvider>>;
  sidebar?: Partial<ComponentProps<typeof Sidebar>>;
}

function App({ provider, sidebar }: AppProps) {
  return (
    <SidebarProvider {...provider}>
      <Sidebar header={<p>Acme</p>} footer={<p>Signed in</p>} {...sidebar}>
        <SidebarGroup label="Main">
          <SidebarItem
            icon={<svg aria-hidden="true" />}
            label="Home"
            href="#home"
          />
          <SidebarItem label="Settings">
            <SidebarItem label="Billing" href="#billing" />
          </SidebarItem>
        </SidebarGroup>
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
        <input aria-label="Search" />
        <textarea aria-label="Message" />
        {/* An editor that is no input and no textarea. */}
        <div data-testid="editor" contentEditable />
        <button type="button">Save</button>
      </SidebarInset>
    </SidebarProvider>
  );
}

const trigger = () => screen.getByRole("button", { name: "Toggle sidebar" });
const isExpanded = (element = trigger()) =>
  element.getAttribute("aria-expanded");
const link = (name: string) => screen.getByRole("link", { name });

function Probe() {
  const { isOpen, isPhone, toggle, setOpen } = useSidebar();
  return (
    <>
      <output>
        open: {String(isOpen)}, phone: {String(isPhone)}
      </output>
      <button type="button" onClick={toggle}>
        Flip
      </button>
      <button type="button" onClick={() => setOpen(true)}>
        Show
      </button>
      <button type="button" onClick={() => setOpen(false)}>
        Hide
      </button>
    </>
  );
}

const state = () => screen.getByRole("status", { hidden: true }).textContent;
const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("Sidebar on a computer", () => {
  it("shows its name, header, items and footer beside the main part", () => {
    render(<App />);

    const sidebar = screen.getByLabelText("Sidebar");
    expect(within(sidebar).getByText("Acme")).toBeDefined();
    expect(within(sidebar).getByText("Main")).toBeDefined();
    expect(within(sidebar).getByRole("link", { name: "Home" })).toBeDefined();
    expect(within(sidebar).getByText("Signed in")).toBeDefined();
    expect(screen.getByRole("main").contains(trigger())).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes another name", () => {
    render(<App sidebar={{ "aria-label": "Project menu" }} />);

    expect(screen.getByLabelText("Project menu")).toBeDefined();
  });

  it("starts open, and the trigger closes and opens it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<App provider={{ onChange }} />);
    expect(isExpanded()).toBe("true");

    await user.click(trigger());
    expect(isExpanded()).toBe("false");

    await user.click(trigger());
    expect(isExpanded()).toBe("true");
    expect(onChange.mock.calls).toEqual([[false], [true]]);
  });

  it("starts closed with defaultOpen false", () => {
    render(<App provider={{ defaultOpen: false }} />);

    expect(isExpanded()).toBe("false");
  });

  it("follows the open prop and not the press", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<App provider={{ open: true, onChange }} />);

    await user.click(trigger());
    expect(onChange).toHaveBeenCalledWith(false);
    expect(isExpanded()).toBe("true");

    rerender(<App provider={{ open: false, onChange }} />);
    expect(isExpanded()).toBe("false");
  });

  it.each([
    { keys: "{Meta>}b{/Meta}", name: "Cmd+B" },
    { keys: "{Control>}b{/Control}", name: "Ctrl+B" },
  ])("closes and opens with $name", async ({ keys }) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<App provider={{ onChange }} />);

    await user.keyboard(keys);
    expect(isExpanded()).toBe("false");

    await user.keyboard(keys);
    expect(isExpanded()).toBe("true");
    expect(onChange.mock.calls).toEqual([[false], [true]]);
  });

  it("toggles with the shortcut while a button has the focus", async () => {
    const user = userEvent.setup();
    render(<App />);
    screen.getByRole("button", { name: "Save" }).focus();

    await user.keyboard("{Control>}b{/Control}");

    expect(isExpanded()).toBe("false");
  });

  it("does nothing on the letter without Cmd or Ctrl", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard("b");

    expect(isExpanded()).toBe("true");
  });

  it.each([
    { field: "an input", find: () => screen.getByLabelText("Search") },
    { field: "a textarea", find: () => screen.getByLabelText("Message") },
    { field: "an editor", find: () => screen.getByTestId("editor") },
  ])(
    "ignores the shortcut while the person types in $field",
    async ({ find }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<App provider={{ onChange }} />);
      await user.click(find());

      await user.keyboard("{Control>}b{/Control}");
      await user.keyboard("{Meta>}b{/Meta}");

      expect(isExpanded()).toBe("true");
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it("takes another letter for the shortcut", async () => {
    const user = userEvent.setup();
    render(<App provider={{ shortcut: "k" }} />);

    await user.keyboard("{Control>}b{/Control}");
    expect(isExpanded()).toBe("true");

    await user.keyboard("{Control>}k{/Control}");
    expect(isExpanded()).toBe("false");
  });

  it("has no shortcut with null", async () => {
    const user = userEvent.setup();
    render(<App provider={{ shortcut: null }} />);

    await user.keyboard("{Control>}b{/Control}");
    await user.keyboard("{Meta>}b{/Meta}");

    expect(isExpanded()).toBe("true");
  });

  it("ignores a keydown without a key, as the autofill of a browser sends", () => {
    const onChange = vi.fn();
    const errors: Array<unknown> = [];
    const collect = (event: ErrorEvent) => {
      event.preventDefault();
      errors.push(event.error);
    };
    render(<App provider={{ onChange }} />);
    window.addEventListener("error", collect);

    act(() => {
      window.dispatchEvent(new Event("keydown", { bubbles: true }));
    });
    window.removeEventListener("error", collect);

    expect(errors).toEqual([]);
    expect(isExpanded()).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("stops listening for the shortcut once it is gone", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { unmount } = render(<App provider={{ onChange }} />);
    unmount();

    await user.keyboard("{Control>}b{/Control}");

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("Sidebar that closes to icons", () => {
  const icons = { collapsible: "icon" } as const;

  it("keeps the names of the items while closed", () => {
    render(<App provider={{ defaultOpen: false }} sidebar={icons} />);

    expect(link("Home")).toBeDefined();
  });

  it("shows the label of an item in a tooltip while closed", async () => {
    const user = userEvent.setup();
    render(<App provider={{ defaultOpen: false }} sidebar={icons} />);

    await user.hover(link("Home"));

    const tooltip = await screen.findByRole("tooltip", {}, { timeout: 2000 });
    expect(tooltip.textContent).toBe("Home");
  });

  it.each([
    { kind: "while open", defaultOpen: true, collapsible: "icon" },
    { kind: "when it cannot close", defaultOpen: false, collapsible: "none" },
  ] as const)(
    "shows no tooltip on an item $kind",
    async ({ defaultOpen, collapsible }) => {
      const user = userEvent.setup();
      render(<App provider={{ defaultOpen }} sidebar={{ collapsible }} />);

      await user.hover(link("Home"));
      await act(() => new Promise<void>((resolve) => setTimeout(resolve, 800)));

      expect(screen.queryByRole("tooltip")).toBeNull();
    },
  );
});

describe("Sidebar on a phone", () => {
  beforeEach(() => {
    screenWidth = PHONE;
  });

  it.each([
    { kind: "by default", provider: {} },
    { kind: "with defaultOpen", provider: { defaultOpen: true } },
    { kind: "with open", provider: { open: true } },
  ])("starts closed $kind", ({ provider }) => {
    render(<App provider={provider} />);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("link", { name: "Home" })).toBeNull();
    expect(isExpanded()).toBe("false");
  });

  it("opens a drawer with the trigger and leaves onChange alone", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<App provider={{ onChange }} />);
    const button = trigger();

    await user.click(button);

    const drawer = await screen.findByRole("dialog", { name: "Sidebar" });
    expect(within(drawer).getByText("Acme")).toBeDefined();
    expect(within(drawer).getByRole("link", { name: "Home" })).toBeDefined();
    expect(within(drawer).getByText("Signed in")).toBeDefined();
    expect(isExpanded(button)).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes the drawer with Escape", async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = trigger();
    await user.click(button);
    await screen.findByRole("dialog");

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(isExpanded(button)).toBe("false");
  });

  it("opens the drawer with the shortcut", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard("{Control>}b{/Control}");

    expect(
      await screen.findByRole("dialog", { name: "Sidebar" }),
    ).toBeDefined();
  });

  it("closes the drawer on a press on an item", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(trigger());
    await screen.findByRole("dialog");

    await user.click(link("Home"));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it.each([
    { kind: "false", children: false },
    { kind: "an empty list", children: [] },
  ])(
    "closes the drawer on a press on an item with $kind as children",
    async ({ children }) => {
      const user = userEvent.setup();
      renderItems(
        <SidebarItem label="Home" href="#home">
          {children}
        </SidebarItem>,
      );
      await user.keyboard("{Control>}b{/Control}");
      await screen.findByRole("dialog");

      await user.click(link("Home"));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    },
  );

  it("stays open for the inner items, and closes on a press on one", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(trigger());
    await screen.findByRole("dialog");

    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("dialog")).toBeDefined();
    await user.click(link("Billing"));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("turns into a closed drawer when the screen gets narrow", () => {
    screenWidth = COMPUTER;
    render(<App />);
    expect(link("Home")).toBeDefined();

    resizeScreen(PHONE);

    expect(screen.queryByRole("link", { name: "Home" })).toBeNull();
    expect(isExpanded()).toBe("false");
  });

  it("keeps the drawer closed after the screen got wide and narrow again", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(trigger());
    await screen.findByRole("dialog", { name: "Sidebar" });

    resizeScreen(COMPUTER);
    resizeScreen(PHONE);

    await waitFor(() => expect(isExpanded()).toBe("false"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("useSidebar", () => {
  it("throws outside a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useSidebar())).toThrow(
      "useSidebar needs a SidebarProvider.",
    );
  });

  it("reads and sets the state on a computer", async () => {
    const onChange = vi.fn();
    render(
      <SidebarProvider onChange={onChange}>
        <Probe />
      </SidebarProvider>,
    );
    expect(state()).toBe("open: true, phone: false");

    await press("Flip");
    expect(state()).toBe("open: false, phone: false");
    await press("Show");
    expect(state()).toBe("open: true, phone: false");
    await press("Hide");
    expect(state()).toBe("open: false, phone: false");
    expect(onChange.mock.calls).toEqual([[false], [true], [false]]);
  });

  it("reads and sets the state of the drawer on a phone", async () => {
    screenWidth = PHONE;
    render(
      <SidebarProvider>
        <Probe />
      </SidebarProvider>,
    );
    expect(state()).toBe("open: false, phone: true");

    await press("Flip");
    expect(state()).toBe("open: true, phone: true");
    await press("Hide");
    expect(state()).toBe("open: false, phone: true");
    await press("Show");
    expect(state()).toBe("open: true, phone: true");
  });
});

describe("SidebarTrigger", () => {
  it("takes another name", () => {
    render(
      <SidebarProvider>
        <SidebarTrigger aria-label="Menu" />
      </SidebarProvider>,
    );

    expect(screen.getByRole("button", { name: "Menu" })).toBeDefined();
  });

  it("has the name Toggle sidebar with no props, and logs no error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <SidebarProvider>
        <SidebarTrigger />
      </SidebarProvider>,
    );

    expect(trigger()).toBeDefined();
    expect(error).not.toHaveBeenCalled();
  });
});

function renderItems(items: ComponentProps<typeof SidebarGroup>["children"]) {
  return render(
    <SidebarProvider>
      <Sidebar>
        <SidebarGroup>{items}</SidebarGroup>
      </Sidebar>
    </SidebarProvider>,
  );
}

describe("SidebarItem", () => {
  it.each([
    { kind: "in a group", isGrouped: true },
    { kind: "straight in the sidebar", isGrouped: false },
  ])("is a list item in a list, $kind", ({ isGrouped }) => {
    const items = (
      <>
        <SidebarItem label="Home" href="#home" />
        <SidebarItem label="Inbox" href="#inbox" />
      </>
    );
    render(
      <SidebarProvider>
        <Sidebar>
          {isGrouped ? <SidebarGroup>{items}</SidebarGroup> : items}
        </Sidebar>
      </SidebarProvider>,
    );

    const rows = screen.getAllByRole("listitem");

    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row.parentElement?.tagName).toBe("UL");
  });

  it("marks only the selected link as the current page", () => {
    renderItems(
      <>
        <SidebarItem label="Home" href="#home" selected />
        <SidebarItem label="Inbox" href="#inbox" />
      </>,
    );

    expect(link("Home").getAttribute("aria-current")).toBe("page");
    expect(link("Home").getAttribute("href")).toBe("#home");
    expect(link("Inbox").getAttribute("aria-current")).toBeNull();
  });

  it("is the link of render", () => {
    // The `<a>` gets its text from the item.
    renderItems(
      <SidebarItem label="Home" render={<a href="#router" />} selected />,
    );

    expect(link("Home").getAttribute("href")).toBe("#router");
    expect(link("Home").getAttribute("aria-current")).toBe("page");
  });

  it("is a button without href and runs onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderItems(<SidebarItem label="Sign out" onClick={onClick} />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    { kind: "button", href: undefined },
    { kind: "link", href: "#reports" },
  ])("does not run onClick as a disabled $kind", async ({ href }) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderItems(
      <SidebarItem label="Reports" href={href} onClick={onClick} disabled />,
    );

    await user.click(screen.getByText("Reports"));

    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    { kind: "false", children: false },
    { kind: "an empty list", children: [] },
  ])("is a plain link with $kind as children", ({ children }) => {
    renderItems(
      <SidebarItem label="Home" href="#home">
        {children}
      </SidebarItem>,
    );

    expect(link("Home").hasAttribute("aria-expanded")).toBe(false);
  });

  it("shows its badge", () => {
    renderItems(<SidebarItem label="Inbox" href="#inbox" badge="4" />);

    expect(screen.getByText("4")).toBeDefined();
    expect(screen.getByRole("link", { name: /Inbox/ })).toBeDefined();
  });

  it("keeps its action outside the link, with its own press", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onAction = vi.fn();
    renderItems(
      <SidebarItem
        label="Inbox"
        href="#inbox"
        onClick={onClick}
        action={
          <button type="button" onClick={onAction}>
            Add
          </button>
        }
      />,
    );
    const action = screen.getByRole("button", { name: "Add" });

    await user.click(action);

    expect(action.parentElement?.closest("a, button")).toBeNull();
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("opens and closes its inner items", async () => {
    const user = userEvent.setup();
    renderItems(
      <SidebarItem label="Settings">
        <SidebarItem label="Billing" href="#billing" />
      </SidebarItem>,
    );
    const parent = screen.getByRole("button", { name: "Settings" });
    expect(screen.queryByRole("link", { name: "Billing" })).toBeNull();
    expect(isExpanded(parent)).toBe("false");

    await user.click(parent);
    expect(isExpanded(parent)).toBe("true");
    const inner = link("Billing").closest("li");
    expect(inner?.parentElement?.tagName).toBe("UL");
    expect(inner?.parentElement?.closest("li")?.contains(parent)).toBe(true);

    await user.click(parent);
    expect(screen.queryByRole("link", { name: "Billing" })).toBeNull();
  });

  it("shows its inner items from the start with defaultOpen", () => {
    renderItems(
      <SidebarItem label="Settings" defaultOpen>
        <SidebarItem label="Billing" href="#billing" />
      </SidebarItem>,
    );

    expect(link("Billing")).toBeDefined();
  });
});

describe("SidebarGroup", () => {
  it("shows its label and a working action", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <SidebarProvider>
        <Sidebar>
          <SidebarGroup
            label="Projects"
            action={
              <button type="button" onClick={onAction}>
                New project
              </button>
            }
          >
            <SidebarItem label="Atlas" href="#atlas" />
          </SidebarGroup>
        </Sidebar>
      </SidebarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "New project" }));

    expect(screen.getByText("Projects")).toBeDefined();
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
