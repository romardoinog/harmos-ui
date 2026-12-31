import {
  Activity,
  type ComponentProps,
  createRef,
  StrictMode,
  Suspense,
  use,
} from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import MessageScroller, {
  type MessageScrollerActions,
  MessageScrollerItem,
} from "./MessageScroller";

/*
 * jsdom has no layout and no `ResizeObserver`. The stubs below are a small layout: the viewport is
 * 400px high, and each message is as high as the `data-height` of its text. The content is the
 * element that holds all messages, and the viewport is around it. A test can make the viewport
 * higher. As a browser does, the layout cuts the place to the new end when the end moves up.
 */

const VIEWPORT = 400;

let viewportHeight = VIEWPORT;
/** The end at the last layout. */
let laidOutEnd = 0;
let position = 0;
let reported = 0;
let behaviors: Array<ScrollBehavior> = [];
let reducedMotion = false;
/** A hidden viewport, as in a tab that is not shown: each measure reads 0 and nothing scrolls. */
let isHidden = false;
/** A smooth scroll that has started but not moved. The test then moves it step by step. */
let holdsSmooth = false;

const isHeld = (element: Element, behavior?: ScrollBehavior) =>
  holdsSmooth && (behavior === "smooth" || element.hasAttribute("data-smooth"));

const texts = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-height]"));

const sum = (elements: ReadonlyArray<Element>) => {
  let total = 0;
  for (const element of elements) {
    total += Number(element.getAttribute("data-height"));
  }
  return total;
};

const total = () => sum(texts());

const content = () => {
  const [first, ...rest] = texts();
  let node = first?.parentElement ?? null;
  while (node && !rest.every((text) => node?.contains(text))) {
    node = node.parentElement;
  }
  return node;
};

const isViewport = (element: Element) => {
  const inner = content();
  // A chat without messages has no element that holds them. Its log is the viewport.
  if (inner === null) return element.getAttribute("role") === "log";
  return element !== inner && element.contains(inner);
};

const before = (element: Element) =>
  sum(
    texts().filter(
      (text) =>
        !element.contains(text) &&
        (text.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING) !==
          0,
    ),
  );

const own = (element: Element) =>
  sum(texts().filter((text) => element.contains(text)));

const endTop = () => Math.max(total() - viewportHeight, 0);

const moveTo = (top: number) => {
  position = Math.min(Math.max(top, 0), endTop());
};

/**
 * Runs before a measure. It cuts the place only when the end has moved up, so that a pull past the
 * end stays.
 */
const reflow = () => {
  if (isHidden) return;
  const end = endTop();
  if (end < laidOutEnd) moveTo(position);
  laidOutEnd = end;
};

const height = (element: Element) => {
  if (isHidden) return 0;
  return isViewport(element) ? viewportHeight : own(element);
};

const boxTop = (element: Element) => {
  reflow();
  if (isHidden || isViewport(element)) return 0;
  return (element === content() ? 0 : before(element)) - position;
};

function scrollCall(
  this: HTMLElement,
  options?: ScrollToOptions | number,
  y?: number,
) {
  if (isHidden || !isViewport(this)) return;
  if (typeof options === "object") {
    if (options.behavior) behaviors.push(options.behavior);
    if (isHeld(this, options.behavior)) return;
    moveTo(options.top ?? position);
  } else {
    moveTo(y ?? position);
  }
}

function scrollByCall(
  this: HTMLElement,
  options?: ScrollToOptions | number,
  y?: number,
) {
  if (isHidden || !isViewport(this)) return;
  if (typeof options === "object") {
    if (options.behavior) behaviors.push(options.behavior);
    if (isHeld(this, options.behavior)) return;
    moveTo(position + (options.top ?? 0));
  } else {
    moveTo(position + (y ?? 0));
  }
}

function scrollIntoViewCall(
  this: HTMLElement,
  options?: boolean | ScrollIntoViewOptions,
) {
  if (isHidden) return;
  const top = before(this);
  const end = top + own(this) - viewportHeight;
  let block: ScrollLogicalPosition = options === false ? "end" : "start";
  if (typeof options === "object") {
    block = options.block ?? "start";
    if (options.behavior) behaviors.push(options.behavior);
    if (isHeld(this, options.behavior)) return;
  }
  if (block === "start") moveTo(top);
  if (block === "end") moveTo(end);
  if (block === "center") moveTo((top + end) / 2);
  if (block === "nearest") moveTo(Math.min(Math.max(position, end), top));
}

const layout: Record<string, PropertyDescriptor> = {
  scrollTop: {
    get(this: HTMLElement) {
      reflow();
      return !isHidden && isViewport(this) ? position : 0;
    },
    set(this: HTMLElement, top: number) {
      if (!isHidden && isViewport(this) && !isHeld(this)) moveTo(top);
    },
  },
  scrollHeight: {
    get(this: HTMLElement) {
      reflow();
      if (isHidden) return 0;
      return isViewport(this) ? Math.max(total(), viewportHeight) : own(this);
    },
  },
  clientHeight: {
    get(this: HTMLElement) {
      return height(this);
    },
  },
  offsetHeight: {
    get(this: HTMLElement) {
      return height(this);
    },
  },
  offsetTop: {
    get(this: HTMLElement) {
      if (isHidden || isViewport(this) || this === content()) return 0;
      return before(this);
    },
  },
  getBoundingClientRect: {
    value(this: HTMLElement): DOMRect {
      const top = boxTop(this);
      const size = height(this);
      const width = isHidden ? 0 : 300;
      return {
        x: 0,
        y: top,
        top,
        left: 0,
        right: width,
        width,
        height: size,
        bottom: top + size,
        toJSON: () => ({}),
      };
    },
  },
  scrollTo: { value: scrollCall, writable: true },
  scroll: { value: scrollCall, writable: true },
  scrollBy: { value: scrollByCall, writable: true },
  scrollIntoView: { value: scrollIntoViewCall, writable: true },
};

const originals = new Map<string, PropertyDescriptor | undefined>();
const observers = new Set<FakeResizeObserver>();

/** As in a browser, it reports an element at the start and then each change of its size. */
class FakeResizeObserver implements ResizeObserver {
  callback: ResizeObserverCallback;
  sizes = new Map<Element, number | null>();

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    observers.add(this);
  }

  observe(target: Element) {
    this.sizes.set(target, null);
  }

  unobserve(target: Element) {
    this.sizes.delete(target);
  }

  disconnect() {
    this.sizes.clear();
  }

  notify() {
    const entries: Array<ResizeObserverEntry> = [];
    for (const [target, last] of this.sizes) {
      const size = height(target);
      if (size === last) continue;
      this.sizes.set(target, size);
      const inlineSize = isHidden ? 0 : 300;
      entries.push({
        target,
        contentRect: target.getBoundingClientRect(),
        borderBoxSize: [{ blockSize: size, inlineSize }],
        contentBoxSize: [{ blockSize: size, inlineSize }],
        devicePixelContentBoxSize: [],
      });
    }
    if (entries.length > 0) this.callback(entries, this);
  }
}

/** A browser sends `scroll` to the element that scrolls. */
const sendScroll = () => {
  let node = content()?.parentElement ?? null;
  while (node && node !== document.body) {
    fireEvent.scroll(node);
    node = node.parentElement;
  }
};

/** Lets sizes, frames and scroll events arrive. */
const settle = async () => {
  for (let round = 0; round < 3; round += 1) {
    await act(async () => {
      for (const observer of observers) observer.notify();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    moveTo(position);
    if (position !== reported) {
      reported = position;
      act(sendScroll);
    }
  }
};

const personScrollsTo = async (top: number) => {
  act(() => {
    moveTo(top);
    reported = position;
    sendScroll();
  });
  await settle();
};

/** As a tab that goes away and comes back. The resize observer reports both changes of size. */
const hideChat = async () => {
  isHidden = true;
  await settle();
};

const showChat = async () => {
  isHidden = false;
  await settle();
};

/** The pull at the end of an iPhone page: for a moment, the place is beyond the end. */
const pullsPastEnd = (top: number) => {
  act(() => {
    position = top;
    reported = top;
    sendScroll();
  });
};

/** Runs the resize observer alone. The scroll event of a move that it makes has not come yet. */
const observe = () => {
  act(() => {
    for (const observer of observers) observer.notify();
  });
};

/** A message grows without a render of the scroller, as a picture that loads does. */
const grow = (text: string, by: number) => {
  const element = screen.getByText(text);
  const height = Number(element.getAttribute("data-height"));
  element.setAttribute("data-height", String(height + by));
};

beforeEach(() => {
  viewportHeight = VIEWPORT;
  laidOutEnd = 0;
  position = 0;
  reported = 0;
  behaviors = [];
  reducedMotion = false;
  isHidden = false;
  holdsSmooth = false;
  observers.clear();
  for (const [name, descriptor] of Object.entries(layout)) {
    originals.set(
      name,
      Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
    );
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      ...descriptor,
    });
  }
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal("CSS", { escape: String, supports: () => false });
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: reducedMotion && /reduced-motion:\s*reduce/.test(query),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  for (const [name, descriptor] of originals) {
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, name, descriptor);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, name);
    }
  }
});

interface Sent {
  id: string;
  height: number;
}

/** Messages of 100px with the ids `m1`, `m2` and so on. */
const messages = (count: number, prefix = "m"): Array<Sent> =>
  Array.from({ length: count }, (_, index) => ({
    id: `${prefix}${index + 1}`,
    height: 100,
  }));

/** 10 messages are 1000px, so the end is at 600. */
const TEN = messages(10);
const END = 600;

type Props = Omit<ComponentProps<typeof MessageScroller>, "children">;

const chat = (list: ReadonlyArray<Sent>, props: Props = {}) => (
  <MessageScroller {...props}>
    {list.map((message) => (
      <MessageScrollerItem key={message.id} messageId={message.id}>
        <p data-height={message.height}>Message {message.id}</p>
      </MessageScrollerItem>
    ))}
  </MessageScroller>
);

const open = async (
  list: ReadonlyArray<Sent>,
  props: Props = {},
  reactStrictMode = false,
) => {
  const view = render(chat(list, props), { reactStrictMode });
  await settle();
  return {
    show: async (next: ReadonlyArray<Sent>) => {
      view.rerender(chat(next, props));
      await settle();
    },
  };
};

/** While `promise` is pending, the `Suspense` boundary around it shows its fallback. */
const Wait = ({ promise }: { promise: Promise<void> | null }) => {
  if (promise !== null) use(promise);
  return null;
};

const jumpButton = (name = "Jump to the latest message") =>
  screen.queryByRole("button", { name });

const pressJump = async (name?: string) => {
  const button = jumpButton(name);
  if (!button) throw new Error("no jump button");
  await userEvent.setup().click(button);
  await settle();
};

describe("MessageScroller", () => {
  it.each([
    { given: "by default", props: {}, name: "Messages" },
    { given: "from aria-label", props: { "aria-label": "Chat" }, name: "Chat" },
  ])("is a log with its name $given", async ({ props, name }) => {
    await open(TEN, props);

    const log = screen.getByRole("log", { name });

    expect(within(log).getByText("Message m10")).toBeDefined();
  });

  it("starts at the end, without a jump button and without a load", async () => {
    const onReachStart = vi.fn();

    await open(TEN, { onReachStart });

    expect(position).toBe(END);
    expect(jumpButton()).toBeNull();
    expect(onReachStart).not.toHaveBeenCalled();
  });

  it.each([0, 32])(
    "follows a new message from %spx before the end",
    async (distance) => {
      const view = await open(TEN);
      await personScrollsTo(END - distance);

      await view.show(messages(11));

      expect(position).toBe(700);
    },
  );

  it.each([33, 300])(
    "stays and offers the jump from %spx before the end",
    async (distance) => {
      const view = await open(TEN);
      await personScrollsTo(END - distance);

      await view.show(messages(11));

      expect(position).toBe(END - distance);
      expect(jumpButton()).not.toBeNull();
    },
  );

  it("follows a message that grows, as a streamed answer does", async () => {
    const view = await open(TEN);

    await view.show([...messages(9), { id: "m10", height: 250 }]);

    expect(position).toBe(750);
  });

  it("follows again after the person scrolls back to the end", async () => {
    const view = await open(TEN);
    await personScrollsTo(200);
    await view.show(messages(11));

    await personScrollsTo(700);
    expect(jumpButton()).toBeNull();
    await view.show(messages(12));

    expect(position).toBe(800);
  });

  it("jumps to the end, hides the button and follows again", async () => {
    const view = await open(TEN);
    await personScrollsTo(200);
    await view.show(messages(11));

    await pressJump();
    expect(position).toBe(700);
    expect(jumpButton()).toBeNull();
    await view.show(messages(12));

    expect(position).toBe(800);
  });

  it("takes its own jump label", async () => {
    const view = await open(TEN, { jumpLabel: "Down" });
    await personScrollsTo(200);

    await view.show(messages(11));
    await pressJump("Down");

    expect(position).toBe(700);
  });

  it("starts at the end but does not follow with disableFollow", async () => {
    const view = await open(TEN, { disableFollow: true });
    expect(position).toBe(END);

    await view.show(messages(11));

    expect(position).toBe(END);
  });

  it("asks for older messages when the person scrolls to the top", async () => {
    const onReachStart = vi.fn();
    await open(messages(30), { onReachStart });

    await personScrollsTo(0);

    expect(onReachStart).toHaveBeenCalled();
  });

  it("asks for nothing while the person is far from the top", async () => {
    const onReachStart = vi.fn();
    await open(messages(30), { onReachStart });

    await personScrollsTo(1500);

    expect(onReachStart).not.toHaveBeenCalled();
  });

  it.each([0, 50, 300])(
    "keeps the message in view when older ones come in above %spx",
    async (top) => {
      const view = await open(TEN);
      await personScrollsTo(top);

      await view.show([...messages(5, "old"), ...TEN]);

      expect(position).toBe(top + 500);
    },
  );

  it("scrolls to the end through actionsRef", async () => {
    const actions = createRef<{
      scrollToEnd: () => void;
      scrollToMessage: (id: string) => void;
    }>();
    await open(TEN, { actionsRef: actions });
    await personScrollsTo(100);

    act(() => actions.current?.scrollToEnd());
    await settle();

    expect(position).toBe(END);
  });

  it("shows a message through actionsRef and then stays there", async () => {
    const actions = createRef<{
      scrollToEnd: () => void;
      scrollToMessage: (id: string) => void;
    }>();
    const view = await open(TEN, { actionsRef: actions });

    act(() => actions.current?.scrollToMessage("m3"));
    await settle();
    const top = screen.getByText("Message m3").getBoundingClientRect().top;
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top).toBeLessThanOrEqual(VIEWPORT - 100);
    const there = position;
    await view.show(messages(11));

    expect(position).toBe(there);
    expect(jumpButton()).not.toBeNull();
  });

  it("does not move for an id that no message has", async () => {
    const actions = createRef<{
      scrollToEnd: () => void;
      scrollToMessage: (id: string) => void;
    }>();
    await open(TEN, { actionsRef: actions });

    act(() => actions.current?.scrollToMessage("missing"));
    await settle();

    expect(position).toBe(END);
  });

  it("asks for no smooth scrolling with reduced motion", async () => {
    reducedMotion = true;
    const view = await open(TEN);
    await personScrollsTo(200);
    await view.show(messages(11));

    await pressJump();

    expect(position).toBe(700);
    expect(behaviors).not.toContain("smooth");
  });

  it("asks for older messages in a chat that is just higher than its view", async () => {
    const onReachStart = vi.fn();
    // 460px in a viewport of 400px, so the first place is 60px from the top.
    const short: Array<Sent> = [
      { id: "m1", height: 230 },
      { id: "m2", height: 230 },
    ];
    const view = await open(short, { onReachStart });
    expect(position).toBe(60);
    // The component follows this message, which is a move of its own.
    await view.show([...short, { id: "m3", height: 10 }]);
    expect(position).toBe(70);
    expect(onReachStart).not.toHaveBeenCalled();

    await personScrollsTo(0);

    expect(onReachStart).toHaveBeenCalledTimes(1);
  });

  it("asks again after a small load when the person scrolls up again", async () => {
    const onReachStart = vi.fn();
    const view = await open(TEN, { onReachStart });
    await personScrollsTo(0);
    expect(onReachStart).toHaveBeenCalledTimes(1);

    await view.show([{ id: "old1", height: 50 }, ...TEN]);
    expect(position).toBe(50);
    expect(onReachStart).toHaveBeenCalledTimes(1);
    await personScrollsTo(0);

    expect(onReachStart).toHaveBeenCalledTimes(2);
  });

  it("does not pull the person back to the end without new content", async () => {
    const view = await open(TEN);
    await personScrollsTo(END - 20);

    await view.show(TEN);
    expect(position).toBe(END - 20);
    await view.show(messages(11));

    expect(position).toBe(700);
  });

  it.each([200, 250])(
    "keeps the place at %spx while the chat is hidden and shown again",
    async (top) => {
      await open(TEN);
      await personScrollsTo(top);

      // The resize observer reports both changes of size.
      isHidden = true;
      await settle();
      isHidden = false;
      await settle();

      expect(position).toBe(top);
    },
  );

  it("starts at the end of a hidden chat with disableFollow once shown", async () => {
    isHidden = true;
    await open(TEN, { disableFollow: true });

    await showChat();

    expect(position).toBe(END);
    expect(jumpButton()).toBeNull();
  });

  it("goes to the end once shown after scrollToEnd on a hidden chat with disableFollow", async () => {
    const actions = createRef<MessageScrollerActions>();
    await open(TEN, { actionsRef: actions, disableFollow: true });
    await personScrollsTo(200);
    await hideChat();

    act(() => actions.current?.scrollToEnd());
    await settle();
    await showChat();

    expect(position).toBe(END);
  });

  it.each([
    { given: "by default", disableFollow: false },
    { given: "with disableFollow", disableFollow: true },
  ])(
    "shows the message that was asked for while hidden, $given",
    async ({ disableFollow }) => {
      const actions = createRef<MessageScrollerActions>();
      await open(TEN, { actionsRef: actions, disableFollow });
      await personScrollsTo(200);
      await hideChat();

      act(() => actions.current?.scrollToMessage("m5"));
      await settle();
      await showChat();

      expect(screen.getByText("Message m5").getBoundingClientRect().top).toBe(
        0,
      );
    },
  );

  it.each([
    { given: "by default", disableFollow: false },
    { given: "with disableFollow", disableFollow: true },
  ])(
    "keeps its place after an unknown id was asked for while hidden, $given",
    async ({ disableFollow }) => {
      const actions = createRef<MessageScrollerActions>();
      await open(TEN, { actionsRef: actions, disableFollow });
      await personScrollsTo(200);
      await hideChat();

      act(() => actions.current?.scrollToMessage("missing"));
      await settle();
      await showChat();

      expect(position).toBe(200);
    },
  );

  it.each(["the jump button", "scrollToEnd"])(
    "reaches the end once shown when it hid during the smooth scroll of %s",
    async (by) => {
      const actions = createRef<MessageScrollerActions>();
      await open(TEN, { actionsRef: actions });
      await personScrollsTo(100);
      holdsSmooth = true;
      if (by === "scrollToEnd") {
        act(() => actions.current?.scrollToEnd());
        await settle();
      } else {
        await pressJump();
      }
      // The smooth scroll is on its way, and the browser sends its scroll events.
      await personScrollsTo(200);
      await hideChat();

      holdsSmooth = false;
      await showChat();

      expect(position).toBe(END);
    },
  );

  it("does not ask again when the person scrolls down after a load", async () => {
    const onReachStart = vi.fn();
    const view = await open(TEN, { onReachStart });
    await personScrollsTo(0);
    expect(onReachStart).toHaveBeenCalledTimes(1);
    await view.show([{ id: "old1", height: 50 }, ...TEN]);
    expect(position).toBe(50);

    await personScrollsTo(60);
    expect(onReachStart).toHaveBeenCalledTimes(1);
    await personScrollsTo(20);

    expect(onReachStart).toHaveBeenCalledTimes(2);
  });

  it("does not ask when a pull past the end of a short chat comes back", async () => {
    const onReachStart = vi.fn();
    // 460px in a viewport of 400px, so the end is 60px from the top.
    const short: Array<Sent> = [
      { id: "m1", height: 230 },
      { id: "m2", height: 230 },
    ];
    await open(short, { onReachStart });
    expect(position).toBe(60);

    for (const top of [75, 68, 60]) pullsPastEnd(top);
    await settle();
    expect(onReachStart).not.toHaveBeenCalled();
    await personScrollsTo(30);

    expect(onReachStart).toHaveBeenCalledTimes(1);
  });

  it("does not ask again when the person scrolls down after a loading row", async () => {
    const onReachStart = vi.fn();
    const view = await open(TEN, { onReachStart });
    await personScrollsTo(0);
    expect(onReachStart).toHaveBeenCalledTimes(1);
    await view.show([{ id: "loading", height: 40 }, ...TEN]);
    await view.show(TEN);
    expect(position).toBe(0);

    await personScrollsTo(10);

    expect(onReachStart).toHaveBeenCalledTimes(1);
  });

  it("asks again after a small load in a chat that is barely higher than its view", async () => {
    const onReachStart = vi.fn();
    // 420px in a viewport of 400px, so each place is near the end too.
    const short: Array<Sent> = [
      { id: "m1", height: 210 },
      { id: "m2", height: 210 },
    ];
    const view = await open(short, { onReachStart });
    await personScrollsTo(0);
    expect(onReachStart).toHaveBeenCalledTimes(1);

    await view.show([{ id: "old1", height: 40 }, ...short]);
    await personScrollsTo(0);

    expect(onReachStart).toHaveBeenCalledTimes(2);
  });

  it.each([
    { browser: "keeps", forgets: false },
    { browser: "forgets", forgets: true },
  ])(
    "keeps its place through a hidden Activity in a browser that $browser it",
    async ({ forgets }) => {
      const inActivity = (mode: "visible" | "hidden") => (
        <Activity mode={mode}>{chat(TEN)}</Activity>
      );
      const view = render(inActivity("visible"));
      await settle();
      await personScrollsTo(200);

      isHidden = true;
      view.rerender(inActivity("hidden"));
      if (forgets) {
        position = 0;
        reported = 0;
      }
      await settle();
      isHidden = false;
      view.rerender(inActivity("visible"));
      await settle();

      expect(position).toBe(200);
    },
  );

  it.each([
    { place: "the end", top: END },
    { place: "200px", top: 200 },
  ])(
    "keeps its place at $place through a Suspense fallback in a browser that forgets it",
    async ({ top }) => {
      let resolve = () => {};
      const pending = new Promise<void>((done) => {
        resolve = done;
      });
      const inSuspense = (promise: Promise<void> | null) => (
        <Suspense fallback={<p>Waiting</p>}>
          {chat(TEN)}
          <Wait promise={promise} />
        </Suspense>
      );
      const view = render(inSuspense(null));
      await settle();
      await personScrollsTo(top);

      // The resize observer does not report the hidden size, as in a background tab.
      isHidden = true;
      await act(async () => view.rerender(inSuspense(pending)));
      expect(screen.getByText("Waiting")).toBeDefined();
      position = 0;
      reported = 0;

      isHidden = false;
      await act(async () => {
        resolve();
        await pending;
      });
      expect(screen.queryByText("Waiting")).toBeNull();
      await settle();

      expect(position).toBe(top);
    },
  );

  it("starts at the end under StrictMode", async () => {
    render(<StrictMode>{chat(TEN)}</StrictMode>);

    await settle();

    expect(position).toBe(END);
  });

  it("stands at the end once shown when it mounts hidden and follows", async () => {
    isHidden = true;
    await open(TEN);

    await showChat();

    expect(position).toBe(END);
  });

  it.each([
    { given: "by itself", reactStrictMode: false },
    { given: "under StrictMode", reactStrictMode: true },
  ])(
    "stands at the end of a first history that loads with disableFollow, $given",
    async ({ reactStrictMode }) => {
      const view = await open([], { disableFollow: true }, reactStrictMode);

      await view.show(TEN);

      expect(position).toBe(END);
      expect(jumpButton()).toBeNull();
    },
  );

  it("stays on a new message after its first history with disableFollow", async () => {
    const view = await open([], { disableFollow: true });
    await view.show(TEN);
    expect(position).toBe(END);

    await view.show(messages(11));

    expect(position).toBe(END);
  });

  it("keeps the same messages in view when the first one is removed at the end with disableFollow", async () => {
    const view = await open(TEN, { disableFollow: true });
    expect(position).toBe(END);

    // The browser cuts the place to the new end, which is 500.
    await view.show(TEN.slice(1));

    expect(position).toBe(500);
  });

  it("follows again when a higher view puts the person at the very end", async () => {
    const view = await open(TEN);
    await personScrollsTo(500);
    expect(jumpButton()).not.toBeNull();

    // The browser cuts the place to the new end, which is 400.
    viewportHeight = 600;
    await settle();
    expect(position).toBe(400);
    expect(jumpButton()).toBeNull();
    await view.show(messages(11));

    expect(position).toBe(500);
  });

  const takeOvers = [
    {
      input: "a touch",
      takeOver: (target: Element) => {
        const finger = { clientX: 20, clientY: 20 };
        fireEvent.pointerDown(target, { pointerType: "touch" });
        fireEvent.touchStart(target, { touches: [finger] });
      },
    },
    {
      input: "the wheel",
      takeOver: (target: Element) => {
        fireEvent.wheel(target, { deltaY: -40 });
      },
    },
  ];

  /** A smooth scroll to the end is at 200 of 600 when the person takes over, and it stops there. */
  const takeOverSmoothScroll = async (takeOver: (target: Element) => void) => {
    const actions = createRef<MessageScrollerActions>();
    const view = await open(TEN, { actionsRef: actions });
    await personScrollsTo(100);
    holdsSmooth = true;
    act(() => actions.current?.scrollToEnd());
    await settle();
    // The smooth scroll is on its way, and the browser sends its scroll events.
    await personScrollsTo(200);
    takeOver(screen.getByText("Message m3"));
    holdsSmooth = false;
    await settle();
    return { actions, view };
  };

  it.each(takeOvers)(
    "offers the jump again when $input stops a smooth scroll",
    async ({ takeOver }) => {
      await takeOverSmoothScroll(takeOver);

      expect(position).toBe(200);
      expect(jumpButton()).not.toBeNull();
    },
  );

  it.each(takeOvers)(
    "does not pull the person to a new message after $input stopped a smooth scroll",
    async ({ takeOver }) => {
      const { view } = await takeOverSmoothScroll(takeOver);

      await view.show(messages(11));

      expect(position).toBe(200);
    },
  );

  it.each(takeOvers)(
    "scrolls to the end through actionsRef after $input stopped a smooth scroll",
    async ({ takeOver }) => {
      const { actions } = await takeOverSmoothScroll(takeOver);

      act(() => actions.current?.scrollToEnd());
      await settle();

      expect(position).toBe(END);
    },
  );

  it.each(takeOvers)(
    "keeps following when $input comes after a growth and before the resize observer",
    async ({ takeOver }) => {
      await open(TEN);
      expect(position).toBe(END);
      grow("Message m10", 20);
      observe();
      expect(position).toBe(620);

      grow("Message m10", 60);
      takeOver(screen.getByText("Message m3"));
      observe();

      expect(position).toBe(680);
      expect(jumpButton()).toBeNull();
      grow("Message m10", 300);
      observe();
      expect(position).toBe(980);
    },
  );

  it("follows again when the scroll event of a higher view comes before the resize observer", async () => {
    const view = await open(TEN);
    await personScrollsTo(500);
    expect(jumpButton()).not.toBeNull();

    // The browser cuts the place to the new end, which is 400, and sends a scroll event.
    viewportHeight = 600;
    act(() => {
      moveTo(position);
      reported = position;
      sendScroll();
    });
    await settle();
    expect(position).toBe(400);
    expect(jumpButton()).toBeNull();
    await view.show(messages(11));

    expect(position).toBe(500);
  });

  it("hides the jump button when a higher view ends at the place of the person", async () => {
    await open(TEN);
    await personScrollsTo(400);
    expect(jumpButton()).not.toBeNull();

    // The new end is 400, so the place does not change and no scroll event comes.
    viewportHeight = 600;
    await settle();

    expect(position).toBe(400);
    expect(jumpButton()).toBeNull();
  });

  it.each([
    { change: "a little", by: 10 },
    { change: "by more than the room near the end", by: 60 },
  ])(
    "stays after a scroll up by 4px when the last message grows $change",
    async ({ by }) => {
      await open(TEN);
      await personScrollsTo(END - 4);

      grow("Message m10", by);
      await settle();

      expect(position).toBe(END - 4);
    },
  );

  it("brings a person near the end along with a new message after a growth", async () => {
    const view = await open(TEN);
    await personScrollsTo(END - 4);
    const grown = [...messages(9), { id: "m10", height: 110 }];
    await view.show(grown);
    expect(position).toBe(END - 4);

    // The person is 14px from the end. With the new message, 1110px end at 710.
    await view.show([...grown, { id: "m11", height: 100 }]);

    expect(position).toBe(710);
  });

  it("keeps its place when a part with an own scroll area moves before a render", async () => {
    const codeChat = () => (
      <MessageScroller>
        {messages(3).map(({ id, height }) => (
          <MessageScrollerItem key={id} messageId={id}>
            <p data-height={height}>Message {id}</p>
          </MessageScrollerItem>
        ))}
        <MessageScrollerItem messageId="code">
          <div
            data-testid="code"
            data-height={300}
            style={{ overflow: "auto" }}
          >
            <p>Line 1</p>
            <p>Line 2</p>
          </div>
        </MessageScrollerItem>
        {messages(5, "after").map(({ id, height }) => (
          <MessageScrollerItem key={id} messageId={id}>
            <p data-height={height}>Message {id}</p>
          </MessageScrollerItem>
        ))}
      </MessageScroller>
    );
    const view = render(codeChat());
    await settle();
    // Two lines of 300px in an area of 300px. The person scrolls the area by `innerTop`.
    let innerTop = 0;
    const area = screen.getByTestId("code");
    Object.defineProperty(area, "scrollHeight", { value: 600 });
    for (const [index, line] of Array.from(area.children).entries()) {
      Object.defineProperty(line, "getBoundingClientRect", {
        value: () => {
          const areaTop = area.getBoundingClientRect().top;
          const top = areaTop - innerTop + index * 300;
          return { top, bottom: top + 300, height: 300 };
        },
      });
    }
    // The area starts at 300, so its first line is at the top edge of the view.
    await personScrollsTo(400);
    expect(position).toBe(400);

    innerTop = 50;
    fireEvent.scroll(area);
    view.rerender(codeChat());
    await settle();

    expect(position).toBe(400);
  });

  it("tells a screen reader on the log that an answer is on its way", async () => {
    await open(TEN, { "aria-busy": true, "aria-live": "off" });

    const log = screen.getByRole("log", { name: "Messages" });

    expect(log.getAttribute("aria-busy")).toBe("true");
    expect(log.getAttribute("aria-live")).toBe("off");
  });
});
