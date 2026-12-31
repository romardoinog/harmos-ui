import { StrictMode, useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Tabs, { Tab, TabPanel } from "./Tabs";

afterEach(cleanup);

const TWO_TABS = (
  <>
    <Tab value="orders" label="Orders" />
    <Tab value="invoices" label="Invoices" />
  </>
);

const isSelected = (name: string) =>
  screen.getByRole("tab", { name }).getAttribute("aria-selected");

describe("Tabs", () => {
  it("picks the first tab by itself without a call of onChange", () => {
    const onChange = vi.fn();
    render(<Tabs tabs={TWO_TABS} onChange={onChange} />);

    expect(isSelected("Orders")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("calls onChange once with the name of the tab on a click", async () => {
    const onChange = vi.fn();
    render(<Tabs tabs={TWO_TABS} onChange={onChange} />);

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Invoices" }));

    expect(isSelected("Invoices")).toBe("true");
    expect(onChange.mock.calls.map(([, name]) => name)).toEqual(["invoices"]);
  });

  it("does not call onChange if no tab can be picked", () => {
    const onChange = vi.fn();
    const tabs = <Tab value="orders" label="Orders" disabled />;
    render(<Tabs tabs={tabs} onChange={onChange} />);

    expect(isSelected("Orders")).toBe("false");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not call onChange when the last tab goes away", () => {
    const onChange = vi.fn();
    const view = (hasTabs: boolean) => (
      <Tabs
        defaultValue="orders"
        tabs={hasTabs ? TWO_TABS : null}
        onChange={onChange}
      />
    );
    const { rerender } = render(view(true));

    rerender(view(false));

    expect(screen.queryByRole("tab")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

/** Draws tabs whose `value` the app keeps at `orders`, and returns the names that it receives. */
const renderKeptTabs = () => {
  const names: Array<string> = [];
  render(
    <Tabs
      value="orders"
      tabs={TWO_TABS}
      onChange={(_event, name) => names.push(name)}
    />,
  );
  return { user: userEvent.setup(), names };
};

const getInvoices = () => screen.getByRole("tab", { name: "Invoices" });

/** An app that sets `value` as soon as it receives a name. */
function FollowingTabs({ onChange }: { onChange: (name: string) => void }) {
  const [value, setValue] = useState("orders");
  return (
    <Tabs
      value={value}
      tabs={TWO_TABS}
      onChange={(_event, name) => {
        onChange(name);
        setValue(name);
      }}
    />
  );
}

describe("Tabs with a value that the app controls", () => {
  it("calls onChange once for one press if the app keeps the value", async () => {
    const { user, names } = renderKeptTabs();

    await user.click(getInvoices());

    expect(names).toEqual(["invoices"]);
  });

  it("calls onChange once more for a second press on the same tab", async () => {
    const { user, names } = renderKeptTabs();

    await user.click(getInvoices());
    await user.click(getInvoices());

    expect(names).toEqual(["invoices", "invoices"]);
  });

  it.each([
    {
      next: "a press",
      choose: (user: UserEvent) => user.click(getInvoices()),
    },
    {
      next: "Enter",
      choose: (user: UserEvent) => user.keyboard("{Enter}"),
    },
  ])(
    "calls onChange once more for $next on a tab that an arrow key focused",
    async ({ choose }) => {
      const { user, names } = renderKeptTabs();
      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(getInvoices());
      expect(names).toEqual(["invoices"]);

      await choose(user);

      expect(names).toEqual(["invoices", "invoices"]);
    },
  );

  it("calls onChange once more for a click of a screen reader after a press that ended elsewhere", async () => {
    const { user, names } = renderKeptTabs();
    await user.pointer([
      { keys: "[MouseLeft>]", target: getInvoices() },
      { target: document.body },
      { keys: "[/MouseLeft]" },
    ]);
    expect(names).toEqual(["invoices"]);

    // A screen reader clicks without a pointer, so the click has a `detail` of 0.
    fireEvent.click(getInvoices());

    expect(names).toEqual(["invoices", "invoices"]);
  });

  it("calls onChange once for one press if the app sets the value at once", async () => {
    const onChange = vi.fn();
    render(<FollowingTabs onChange={onChange} />);

    await userEvent.setup().click(getInvoices());

    expect(onChange.mock.calls).toEqual([["invoices"]]);
    expect(isSelected("Invoices")).toBe("true");
  });
});

const PANELS = (
  <>
    <TabPanel value="orders">All orders</TabPanel>
    <TabPanel value="invoices">All invoices</TabPanel>
  </>
);

describe("TabPanel", () => {
  it("shows only the view of the chosen tab, with the name of the tab", () => {
    render(
      <Tabs defaultValue="invoices" tabs={TWO_TABS}>
        {PANELS}
      </Tabs>,
    );

    const panel = screen.getByRole("tabpanel", { name: "Invoices" });
    expect(panel.textContent).toBe("All invoices");
    expect(screen.queryByText("All orders")).toBeNull();
  });

  it("changes the view on a press on another tab", async () => {
    render(<Tabs tabs={TWO_TABS}>{PANELS}</Tabs>);

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Invoices" }));

    expect(await screen.findByText("All invoices")).toBeDefined();
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });

  it("changes the view when an arrow key moves the focus", async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={TWO_TABS}>{PANELS}</Tabs>);

    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(await screen.findByText("All invoices")).toBeDefined();
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Invoices" }),
    );
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });

  it("keeps the view of value until the app changes it", async () => {
    const onChange = vi.fn();
    const view = (value: string) => (
      <Tabs value={value} tabs={TWO_TABS} onChange={onChange}>
        {PANELS}
      </Tabs>
    );
    const { rerender } = render(view("orders"));

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Invoices" }));

    expect(onChange.mock.calls.map(([, name]) => name)).toEqual(["invoices"]);
    expect(isSelected("Orders")).toBe("true");
    expect(screen.getByText("All orders")).toBeDefined();

    rerender(view("invoices"));

    expect(await screen.findByText("All invoices")).toBeDefined();
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });
});

type TabBox = {
  offsetLeft: number;
  offsetTop: number;
  offsetWidth: number;
  offsetHeight: number;
};

const THREE_TABS = (
  <>
    <Tab value="a" label="A" />
    <Tab value="b" label="B" />
    <Tab value="c" label="C" />
  </>
);

const FOUR_TABS = (
  <>
    <Tab value="a" label="A" />
    <Tab value="b" label="B" />
    <Tab value="c" label="C" />
    <Tab value="d" label="D" />
  </>
);

const TWO_FIT_TABS = (
  <>
    <Tab value="a" label="A" />
    <Tab value="b" label="B" />
  </>
);

describe("Tabs list overflow", () => {
  let listWidth = 300;
  let listHeight = 44;
  let listScrollWidth = 300;
  let listScrollHeight = 44;
  let tabBoxes: Array<TabBox> = [];
  let indicatorBox: TabBox = {
    offsetLeft: 0,
    offsetTop: 0,
    offsetWidth: 0,
    offsetHeight: 0,
  };
  const restores: Array<() => void> = [];
  const observers = new Set<FakeResizeObserver>();

  class FakeResizeObserver implements ResizeObserver {
    callback: ResizeObserverCallback;
    targets = new Set<Element>();

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      observers.add(this);
    }

    observe(target: Element) {
      this.targets.add(target);
    }

    unobserve(target: Element) {
      this.targets.delete(target);
    }

    disconnect() {
      this.targets.clear();
    }

    notify() {
      const entries: Array<ResizeObserverEntry> = [];
      for (const target of this.targets) {
        entries.push({
          target,
          contentRect: target.getBoundingClientRect(),
          borderBoxSize: [],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        });
      }
      if (entries.length > 0) this.callback(entries, this);
    }
  }

  const stubProperty = (name: string, descriptor: PropertyDescriptor) => {
    const before = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      ...descriptor,
    });
    restores.push(() => {
      if (before) Object.defineProperty(HTMLElement.prototype, name, before);
      else Reflect.deleteProperty(HTMLElement.prototype, name);
    });
  };

  const isTabList = (element: Element) =>
    element.getAttribute("role") === "tablist";

  const isTab = (element: Element) => element.getAttribute("role") === "tab";

  const isIndicator = (element: Element) => {
    if (element.getAttribute("role") === "presentation") return true;
    const parent = element.parentElement;
    return parent != null && isTabList(parent) && !isTab(element);
  };

  const tabIndex = (element: Element) => {
    const list = element.parentElement;
    if (list == null) return -1;
    const tabs: Array<Element> = [];
    for (const child of list.children) {
      if (isTab(child)) tabs.push(child);
    }
    return tabs.indexOf(element);
  };

  const boxOf = (element: Element): TabBox | null => {
    if (isIndicator(element)) return indicatorBox;
    if (!isTab(element)) return null;
    const box = tabBoxes[tabIndex(element)];
    return box ?? null;
  };

  const setRowTabs = (totalWidth: number, count: number) => {
    const width = totalWidth / count;
    tabBoxes = [];
    for (let i = 0; i < count; i++) {
      tabBoxes.push({
        offsetLeft: i * width,
        offsetTop: 0,
        offsetWidth: width,
        offsetHeight: 44,
      });
    }
  };

  const setStackedTabs = (count: number, width: number, height: number) => {
    tabBoxes = [];
    for (let i = 0; i < count; i++) {
      tabBoxes.push({
        offsetLeft: 0,
        offsetTop: i * height,
        offsetWidth: width,
        offsetHeight: height,
      });
    }
  };

  const setRtlTabs = (lefts: ReadonlyArray<number>, width: number) => {
    tabBoxes = [];
    for (const offsetLeft of lefts) {
      tabBoxes.push({
        offsetLeft,
        offsetTop: 0,
        offsetWidth: width,
        offsetHeight: 44,
      });
    }
  };

  const getList = () => screen.getByRole("tablist");

  const notifyResize = (target: Element) => {
    act(() => {
      for (const observer of observers) {
        if (observer.targets.has(target)) observer.notify();
      }
    });
  };

  const expectVisible = (list: HTMLElement) => {
    expect(list.classList.contains("overflow-visible")).toBe(true);
    expect(list.classList.contains("overflow-x-auto")).toBe(false);
  };

  const expectAuto = (list: HTMLElement) => {
    expect(list.classList.contains("overflow-x-auto")).toBe(true);
    expect(list.classList.contains("overflow-visible")).toBe(false);
  };

  beforeEach(() => {
    listWidth = 300;
    listHeight = 44;
    listScrollWidth = 300;
    listScrollHeight = 44;
    tabBoxes = [];
    indicatorBox = {
      offsetLeft: 0,
      offsetTop: 0,
      offsetWidth: 0,
      offsetHeight: 0,
    };
    observers.clear();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    stubProperty("clientWidth", {
      get(this: HTMLElement) {
        return isTabList(this) ? listWidth : 0;
      },
    });
    stubProperty("clientHeight", {
      get(this: HTMLElement) {
        return isTabList(this) ? listHeight : 0;
      },
    });
    stubProperty("scrollWidth", {
      get(this: HTMLElement) {
        return isTabList(this) ? listScrollWidth : 0;
      },
    });
    stubProperty("scrollHeight", {
      get(this: HTMLElement) {
        return isTabList(this) ? listScrollHeight : 0;
      },
    });
    stubProperty("offsetLeft", {
      get(this: HTMLElement) {
        return boxOf(this)?.offsetLeft ?? 0;
      },
    });
    stubProperty("offsetTop", {
      get(this: HTMLElement) {
        return boxOf(this)?.offsetTop ?? 0;
      },
    });
    stubProperty("offsetWidth", {
      get(this: HTMLElement) {
        return boxOf(this)?.offsetWidth ?? 0;
      },
    });
    stubProperty("offsetHeight", {
      get(this: HTMLElement) {
        return boxOf(this)?.offsetHeight ?? 0;
      },
    });
  });

  afterEach(() => {
    cleanup();
    for (const restore of restores.splice(0).reverse()) restore();
    vi.unstubAllGlobals();
  });

  it.each([200, 300, 301])(
    "shows overflow-visible when three tabs of total width %s fit in a 300 by 44 list",
    (totalWidth) => {
      setRowTabs(totalWidth, 3);
      render(<Tabs tabs={THREE_TABS} />);
      expectVisible(getList());
    },
  );

  it.each([302, 500])(
    "keeps overflow-visible when tabs fit, then overflow-x-auto when total width grows to %s",
    (totalWidth) => {
      setRowTabs(300, 3);
      render(<Tabs tabs={THREE_TABS} />);
      const list = getList();
      expectVisible(list);

      setRowTabs(totalWidth, 3);
      notifyResize(list);
      expectAuto(list);
    },
  );

  it("shows overflow-visible for stacked vertical tabs that fit, then overflow-x-auto when the list height shrinks", () => {
    listWidth = 100;
    listHeight = 132;
    setStackedTabs(3, 100, 44);
    render(<Tabs orientation="vertical" tabs={THREE_TABS} />);
    const list = getList();
    expectVisible(list);

    listHeight = 100;
    notifyResize(list);
    expectAuto(list);
  });

  it("shows overflow-visible for right-to-left tabs that fit, then overflow-x-auto when a fourth tab sits at offsetLeft -100", () => {
    setRtlTabs([200, 100, 0], 100);
    const { rerender } = render(<Tabs dir="rtl" tabs={THREE_TABS} />);
    const list = getList();
    expectVisible(list);

    setRtlTabs([200, 100, 0, -100], 100);
    rerender(<Tabs dir="rtl" tabs={FOUR_TABS} />);
    notifyResize(list);
    expectAuto(list);
  });

  it("switches overflow when the list or a tab resizes", () => {
    setRowTabs(200, 3);
    render(<Tabs tabs={THREE_TABS} />);
    const list = getList();
    expectVisible(list);

    listWidth = 150;
    notifyResize(list);
    expectAuto(list);

    listWidth = 300;
    notifyResize(list);
    expectVisible(list);

    setRowTabs(400, 3);
    notifyResize(screen.getByRole("tab", { name: "A" }));
    expectAuto(list);
  });

  it("switches overflow when tabs are added or removed", async () => {
    setRowTabs(200, 2);
    const { rerender } = render(<Tabs tabs={TWO_FIT_TABS} />);
    const list = getList();
    expectVisible(list);

    setRowTabs(400, 4);
    rerender(<Tabs tabs={FOUR_TABS} />);
    await waitFor(() => expectAuto(getList()));

    setRowTabs(200, 2);
    rerender(<Tabs tabs={TWO_FIT_TABS} />);
    await waitFor(() => expectVisible(getList()));

    setRowTabs(300, 3);
    rerender(<Tabs tabs={THREE_TABS} />);
    await waitFor(() => expectVisible(getList()));

    setRowTabs(400, 3);
    notifyResize(screen.getByRole("tab", { name: "C" }));
    expectAuto(getList());
  });

  it("keeps overflow-x-auto while the list is hidden, then overflow-visible when it has a size", () => {
    listWidth = 0;
    listHeight = 0;
    tabBoxes = [
      { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 },
      { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 },
      { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 },
    ];
    render(<Tabs tabs={THREE_TABS} />);
    const list = getList();
    expectAuto(list);

    listWidth = 300;
    listHeight = 44;
    setRowTabs(200, 3);
    notifyResize(list);
    expectVisible(list);
  });

  it("keeps overflow-visible when the indicator overshoots the list", () => {
    setRowTabs(300, 3);
    render(<Tabs tabs={THREE_TABS} />);
    const list = getList();
    expectVisible(list);

    indicatorBox = {
      offsetLeft: 250,
      offsetTop: 0,
      offsetWidth: 100,
      offsetHeight: 2,
    };
    listScrollWidth = 350;
    notifyResize(list);
    expectVisible(list);
  });

  it("contains the layout of the list only while the tabs fit and the list has a size", () => {
    setRowTabs(200, 3);
    render(<Tabs tabs={THREE_TABS} />);
    const list = getList();
    expectVisible(list);
    expect(list.classList.contains("contain-layout")).toBe(true);

    listWidth = 150;
    notifyResize(list);
    expectAuto(list);
    expect(list.classList.contains("contain-layout")).toBe(false);

    listWidth = 300;
    notifyResize(list);
    expectVisible(list);
    expect(list.classList.contains("contain-layout")).toBe(true);

    listWidth = 0;
    listHeight = 0;
    notifyResize(list);
    expectAuto(list);
    expect(list.classList.contains("contain-layout")).toBe(false);
  });

  it("contains the layout of a vertical list while its stacked tabs fit", () => {
    listWidth = 100;
    listHeight = 132;
    setStackedTabs(3, 100, 44);
    render(<Tabs orientation="vertical" tabs={THREE_TABS} />);
    const list = getList();
    expectVisible(list);
    expect(list.classList.contains("contain-layout")).toBe(true);
  });

  it("lets an app overflow-hidden class win when tabs fit, and overflow-visible without that class", () => {
    setRowTabs(200, 3);
    const { rerender } = render(
      <Tabs tabs={THREE_TABS} classes={{ list: "overflow-hidden" }} />,
    );
    const list = getList();
    expect(list.classList.contains("overflow-hidden")).toBe(true);
    expect(list.classList.contains("overflow-visible")).toBe(false);

    rerender(<Tabs tabs={THREE_TABS} />);
    expectVisible(getList());
  });

  it.each([
    { width: 0, height: 44 },
    { width: 300, height: 0 },
  ])(
    "keeps overflow-x-auto when the list is $width by $height",
    ({ width, height }) => {
      listWidth = width;
      listHeight = height;
      tabBoxes = [
        { offsetLeft: 0, offsetTop: 0, offsetWidth: 1, offsetHeight: 1 },
      ];
      render(<Tabs tabs={<Tab value="a" label="A" />} />);
      expectAuto(getList());
    },
  );

  it("ignores a hidden tab with zero width and zero height", () => {
    tabBoxes = [
      { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 },
      { offsetLeft: 100, offsetTop: 0, offsetWidth: 100, offsetHeight: 44 },
      { offsetLeft: 200, offsetTop: 0, offsetWidth: 100, offsetHeight: 44 },
    ];
    render(<Tabs tabs={THREE_TABS} />);
    expectVisible(getList());
  });

  it.each([
    {
      given: "two tabs 140 wide at offsetLeft 16 and 156",
      width: 300,
      height: 44,
      vertical: false,
      boxes: [
        { offsetLeft: 16, offsetTop: 0, offsetWidth: 140, offsetHeight: 44 },
        { offsetLeft: 156, offsetTop: 0, offsetWidth: 140, offsetHeight: 44 },
      ],
      visible: true,
    },
    {
      given: "two tabs 145 wide at offsetLeft 16 and 161",
      width: 300,
      height: 44,
      vertical: false,
      boxes: [
        { offsetLeft: 16, offsetTop: 0, offsetWidth: 145, offsetHeight: 44 },
        { offsetLeft: 161, offsetTop: 0, offsetWidth: 145, offsetHeight: 44 },
      ],
      visible: false,
    },
    {
      given: "one tab 100 wide at offsetLeft -1",
      width: 300,
      height: 44,
      vertical: false,
      boxes: [
        { offsetLeft: -1, offsetTop: 0, offsetWidth: 100, offsetHeight: 44 },
      ],
      visible: true,
    },
    {
      given: "one tab 100 wide at offsetLeft -2",
      width: 300,
      height: 44,
      vertical: false,
      boxes: [
        { offsetLeft: -2, offsetTop: 0, offsetWidth: 100, offsetHeight: 44 },
      ],
      visible: false,
    },
    {
      given: "one tab 100 by 44 at offsetTop -2",
      width: 300,
      height: 44,
      vertical: false,
      boxes: [
        { offsetLeft: 0, offsetTop: -2, offsetWidth: 100, offsetHeight: 44 },
      ],
      visible: false,
    },
    {
      given:
        "a vertical list 100 by 160 with one tab 100 by 150 at offsetTop 16",
      width: 100,
      height: 160,
      vertical: true,
      boxes: [
        { offsetLeft: 0, offsetTop: 16, offsetWidth: 100, offsetHeight: 150 },
      ],
      visible: false,
    },
  ])(
    "shows overflow-visible $visible when $given, although the span is smaller than the list",
    ({ width, height, vertical, boxes, visible }) => {
      listWidth = width;
      listHeight = height;
      tabBoxes = boxes;
      const tabs =
        boxes.length === 1 ? <Tab value="a" label="A" /> : TWO_FIT_TABS;
      if (vertical) {
        render(<Tabs orientation="vertical" tabs={tabs} />);
      } else {
        render(<Tabs tabs={tabs} />);
      }
      if (visible) expectVisible(getList());
      else expectAuto(getList());
    },
  );

  it("switches to overflow-x-auto when a child of tabs adds tabs without a Tabs rerender", async () => {
    const addRef: { current: (() => void) | null } = { current: null };
    setRowTabs(200, 2);
    render(<Tabs tabs={<NestedGrowingTabs addRef={addRef} />} />);
    expectVisible(getList());

    setRowTabs(400, 4);
    const addTabs = addRef.current;
    expect(addTabs).toBeDefined();
    if (addTabs == null) return;
    act(() => {
      addTabs();
    });
    await waitFor(() => expectAuto(getList()));
  });

  it("shows overflow-visible on mount when ResizeObserver is missing", () => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(globalThis, "ResizeObserver");
    setRowTabs(200, 3);
    render(<Tabs tabs={THREE_TABS} />);
    expectVisible(getList());
  });

  it("switches overflow on resize under StrictMode", () => {
    setRowTabs(200, 3);
    render(
      <StrictMode>
        <Tabs tabs={THREE_TABS} />
      </StrictMode>,
    );
    const list = getList();
    expectVisible(list);

    listWidth = 150;
    notifyResize(list);
    expectAuto(list);
  });

  it.each([
    { span: 133, visible: true },
    { span: 134, visible: false },
  ])(
    "uses overflow-visible $visible when vertical tabs span $span in a list of height 132",
    ({ span, visible }) => {
      listWidth = 100;
      listHeight = 132;
      tabBoxes = [
        {
          offsetLeft: 0,
          offsetTop: 0,
          offsetWidth: 100,
          offsetHeight: span,
        },
      ];
      render(
        <Tabs orientation="vertical" tabs={<Tab value="a" label="A" />} />,
      );
      if (visible) expectVisible(getList());
      else expectAuto(getList());
    },
  );

  it.each([
    { given: "fullWidth", props: { variant: "fullWidth" as const } },
    { given: "a controlled value", props: { value: "a" } },
  ])("shows overflow-visible for $given when tabs fit", ({ props }) => {
    setRowTabs(200, 3);
    render(<Tabs tabs={THREE_TABS} {...props} />);
    expectVisible(getList());
  });
});

function NestedGrowingTabs({
  addRef,
}: {
  addRef: { current: (() => void) | null };
}) {
  const [showMore, setShowMore] = useState(false);
  addRef.current = () => {
    setShowMore(true);
  };
  return (
    <>
      <Tab value="a" label="A" />
      <Tab value="b" label="B" />
      {showMore ? (
        <>
          <Tab value="c" label="C" />
          <Tab value="d" label="D" />
        </>
      ) : null}
    </>
  );
}
