import { type ComponentProps, useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Carousel from "./Carousel";
import DirectionProvider from "./DirectionProvider";

// jsdom has no layout and no scrolling. The stubs below give each slide a size of 300px, show
// `perView` slides, and keep a scroll position that fires `scroll` when it changes.
const SIZE = 300;
let perView = 1;
const scrolled = new WeakMap<Element, { left: number; top: number }>();
const restores: Array<() => void> = [];
const scrollIntoView = vi.fn();
/** A carousel in a closed panel: each measure reads 0, so nothing can scroll. */
let isHidden = false;
const observers = new Set<FakeResizeObserver>();

/** Reports only when a test calls `showCarousel`. */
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
      const size = viewSize(target);
      entries.push({
        target,
        contentRect: target.getBoundingClientRect(),
        borderBoxSize: [{ blockSize: size, inlineSize: size }],
        contentBoxSize: [{ blockSize: size, inlineSize: size }],
        devicePixelContentBoxSize: [],
      });
    }
    if (entries.length > 0) this.callback(entries, this);
  }
}

function stubProperty(name: string, descriptor: PropertyDescriptor) {
  const before = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
  Object.defineProperty(HTMLElement.prototype, name, {
    configurable: true,
    ...descriptor,
  });
  restores.push(() => {
    if (before) Object.defineProperty(HTMLElement.prototype, name, before);
    else Reflect.deleteProperty(HTMLElement.prototype, name);
  });
}

const isSlide = (element: Element) =>
  element.getAttribute("aria-roledescription") === "slide";

function slideIndex(element: Element) {
  const carousel = element.closest('[aria-roledescription="carousel"]');
  const slides = carousel?.querySelectorAll('[aria-roledescription="slide"]');
  return slides ? [...slides].indexOf(element) : 0;
}

function viewSize(element: Element) {
  if (isHidden) return 0;
  return isSlide(element) ? SIZE : SIZE * perView;
}

function contentSize(element: Element) {
  if (isHidden) return 0;
  const slides = element.querySelectorAll('[aria-roledescription="slide"]');
  return Math.max(slides.length * SIZE, viewSize(element));
}

function isRtlElement(element: HTMLElement) {
  return getComputedStyle(element).direction === "rtl";
}

function setScrollPosition(
  element: HTMLElement,
  axis: "left" | "top",
  value: number,
) {
  const current = scrolled.get(element) ?? { left: 0, top: 0 };
  const max = contentSize(element) - viewSize(element);
  const isRtl = axis === "left" && isRtlElement(element);
  const clamped = isRtl
    ? Math.min(Math.max(value, -max), 0)
    : Math.min(Math.max(value, 0), max);
  const next = clamped === 0 ? 0 : clamped;
  if (next === current[axis]) return false;
  scrolled.set(element, { ...current, [axis]: next });
  return true;
}

function setScroll(element: HTMLElement, axis: "left" | "top", value: number) {
  if (!setScrollPosition(element, axis, value)) return;
  setTimeout(() => {
    element.dispatchEvent(new Event("scroll"));
    element.dispatchEvent(new Event("scrollend"));
  }, 0);
}

function scrollTo(this: HTMLElement, first?: ScrollToOptions | number, y = 0) {
  const to = typeof first === "object" ? first : { left: first, top: y };
  if (to.left != null) setScroll(this, "left", to.left);
  if (to.top != null) setScroll(this, "top", to.top);
}

function scrollBy(this: HTMLElement, first?: ScrollToOptions | number, y = 0) {
  const by = typeof first === "object" ? first : { left: first, top: y };
  setScroll(this, "left", this.scrollLeft + (by.left ?? 0));
  setScroll(this, "top", this.scrollTop + (by.top ?? 0));
}

beforeEach(() => {
  perView = 1;
  isHidden = false;
  observers.clear();
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: false,
    media,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  for (const axis of ["left", "top"] as const) {
    const scroll = axis === "left" ? "scrollLeft" : "scrollTop";
    const offset = axis === "left" ? "offsetLeft" : "offsetTop";
    stubProperty(scroll, {
      get(this: HTMLElement) {
        return scrolled.get(this)?.[axis] ?? 0;
      },
      set(this: HTMLElement, value: number) {
        setScroll(this, axis, value);
      },
    });
    stubProperty(offset, {
      get(this: HTMLElement) {
        if (isHidden || !isSlide(this)) return 0;
        const position = slideIndex(this) * SIZE;
        if (axis === "left" && isRtlElement(this)) {
          return position === 0 ? 0 : -position;
        }
        return position;
      },
    });
  }
  for (const name of [
    "offsetWidth",
    "offsetHeight",
    "clientWidth",
    "clientHeight",
  ]) {
    stubProperty(name, {
      get(this: HTMLElement) {
        return viewSize(this);
      },
    });
  }
  for (const name of ["scrollWidth", "scrollHeight"]) {
    stubProperty(name, {
      get(this: HTMLElement) {
        return contentSize(this);
      },
    });
  }
  stubProperty("getBoundingClientRect", {
    value(this: HTMLElement) {
      const size = viewSize(this);
      const parent = this.parentElement;
      const at = (offset: number, gone: number) =>
        !isHidden && isSlide(this) ? offset - gone : 0;
      const start = slideIndex(this) * SIZE;
      const x = at(start, parent?.scrollLeft ?? 0);
      const y = at(start, parent?.scrollTop ?? 0);
      return {
        x,
        y,
        left: x,
        top: y,
        width: size,
        height: size,
        right: x + size,
        bottom: y + size,
        toJSON: () => ({}),
      };
    },
  });
  stubProperty("scrollTo", { value: scrollTo });
  stubProperty("scrollBy", { value: scrollBy });
  stubProperty("scrollIntoView", { value: scrollIntoView });
});

afterEach(() => {
  cleanup();
  for (const restore of restores.splice(0).reverse()) restore();
  scrollIntoView.mockClear();
  vi.unstubAllGlobals();
});

const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

/** Gives the hidden carousel its size, and reports it as a browser does. */
async function showCarousel() {
  await act(async () => {
    isHidden = false;
    for (const observer of observers) observer.notify();
  });
  await settle();
}

function Photos(props: Partial<ComponentProps<typeof Carousel>>) {
  return (
    <Carousel aria-label="Photos" {...props}>
      <img alt="Beach" src="beach.jpg" />
      <img alt="Forest" src="forest.jpg" />
      <img alt="City" src="city.jpg" />
    </Carousel>
  );
}

function ControlledPhotos({
  initialIndex = 0,
  onChange,
  ...props
}: Partial<Omit<ComponentProps<typeof Carousel>, "index">> & {
  initialIndex?: number;
}) {
  const [index, setIndex] = useState(initialIndex);
  return (
    <Photos
      {...props}
      index={index}
      onChange={(nextIndex) => {
        onChange?.(nextIndex);
        setIndex(nextIndex);
      }}
    />
  );
}

const previous = () => screen.getByRole("button", { name: "Previous slide" });
const next = () => screen.getByRole("button", { name: "Next slide" });

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true";

/** The element that takes the focus around the slides. */
function viewport() {
  const slide = screen.getAllByRole("group").find(isSlide);
  const element = slide?.parentElement?.closest<HTMLElement>("[tabindex]");
  if (!element) throw new Error("no focusable viewport around the slides");
  return element;
}

describe("Carousel", () => {
  it("is a region with the role description carousel and its name", () => {
    render(<Photos />);

    const region = screen.getByRole("region", { name: "Photos" });

    expect(region.getAttribute("aria-roledescription")).toBe("carousel");
  });

  it("makes each child a slide that says its place", () => {
    render(<Photos />);

    for (const name of ["1 of 3", "2 of 3", "3 of 3"]) {
      const slide = screen.getByRole("group", { name });
      expect(slide.getAttribute("aria-roledescription")).toBe("slide");
    }
  });

  it("does not count a child that renders nothing as a slide", () => {
    render(
      <Carousel aria-label="Photos">
        <p>One</p>
        {false}
        <p>Two</p>
      </Carousel>,
    );

    expect(screen.getByRole("group", { name: "1 of 2" })).toBeDefined();
    expect(screen.getByRole("group", { name: "2 of 2" })).toBeDefined();
    expect(screen.queryByRole("group", { name: /of 3/ })).toBeNull();
  });

  it("takes the labels of the app", () => {
    render(
      <Photos
        previousLabel="Back"
        nextLabel="Forward"
        slideLabel={(index: number, count: number) =>
          `Photo ${index + 1} from ${count}`
        }
      />,
    );

    expect(screen.getByRole("button", { name: "Back" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Forward" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Photo 1 from 3" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Photo 3 from 3" })).toBeDefined();
  });

  it.each([
    { defaultIndex: 0, previousOff: true, nextOff: false },
    { defaultIndex: 1, previousOff: false, nextOff: false },
    { defaultIndex: 2, previousOff: false, nextOff: true },
  ])(
    "disables the arrows that lead past an end, at slide $defaultIndex",
    ({ defaultIndex, previousOff, nextOff }) => {
      render(<Photos defaultIndex={defaultIndex} />);

      expect(isDisabled(previous())).toBe(previousOff);
      expect(isDisabled(next())).toBe(nextOff);
    },
  );

  it("moves by one slide per press and reports the new index once", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Photos onChange={onChange} />);
    await settle();
    expect(onChange).not.toHaveBeenCalled();

    await user.click(next());
    await settle();
    expect(onChange.mock.calls).toEqual([[1]]);

    await user.click(next());
    await settle();
    expect(onChange.mock.calls).toEqual([[1], [2]]);
    expect(isDisabled(next())).toBe(true);

    await user.click(previous());
    await settle();
    expect(onChange.mock.calls).toEqual([[1], [2], [1]]);
    expect(isDisabled(next())).toBe(false);
  });

  it("scrolls its viewport and never calls scrollIntoView", async () => {
    const user = userEvent.setup();
    render(<Photos />);
    const element = viewport();

    await user.click(next());
    await waitFor(() => expect(element.scrollLeft).toBeGreaterThan(0));
    await user.click(previous());

    await waitFor(() => expect(element.scrollLeft).toBe(0));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("starts at defaultIndex without a move of the page", async () => {
    const onChange = vi.fn();
    render(<Photos defaultIndex={2} onChange={onChange} />);

    await waitFor(() => expect(viewport().scrollLeft).toBeGreaterThan(0));
    await settle();

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    { from: 2, button: "Next slide", to: 0 },
    { from: 0, button: "Previous slide", to: 2 },
  ])(
    "goes from slide $from to slide $to with loop",
    async ({ from, button, to }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Photos loop defaultIndex={from} onChange={onChange} />);
      expect(isDisabled(previous())).toBe(false);
      expect(isDisabled(next())).toBe(false);

      await user.click(screen.getByRole("button", { name: button }));

      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(to));
    },
  );

  it("reports a press but stays on the slide of a controlled index", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Photos index={0} onChange={onChange} />);

    await user.click(next());
    await settle();

    expect(onChange).toHaveBeenCalledWith(1);
    expect(isDisabled(previous())).toBe(true);
  });

  it("follows a controlled index without calling onChange", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Photos index={0} onChange={onChange} />);

    rerender(<Photos index={2} onChange={onChange} />);
    await settle();

    expect(isDisabled(next())).toBe(true);
    expect(isDisabled(previous())).toBe(false);
    expect(viewport().scrollLeft).toBeGreaterThan(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    { orientation: undefined, forward: "ArrowRight", back: "ArrowLeft" },
    { orientation: "vertical", forward: "ArrowDown", back: "ArrowUp" },
  ] as const)(
    "moves with $forward and $back on the focused viewport",
    async ({ orientation, forward, back }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Photos orientation={orientation} onChange={onChange} />);
      viewport().focus();

      await user.keyboard(`{${forward}}`);
      await settle();
      expect(onChange.mock.calls).toEqual([[1]]);

      await user.keyboard(`{${back}}`);
      await settle();
      expect(onChange.mock.calls).toEqual([[1], [0]]);
    },
  );

  it("does not move past the first slide with the arrow keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Photos onChange={onChange} />);
    viewport().focus();

    await user.keyboard("{ArrowLeft}");
    await settle();

    expect(onChange).not.toHaveBeenCalled();
  });

  it("goes around with the arrow keys with loop", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Photos loop onChange={onChange} />);
    viewport().focus();

    await user.keyboard("{ArrowLeft}");

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(2));
  });

  it("updates the index when a finger scrolls", async () => {
    const onChange = vi.fn();
    render(<Photos onChange={onChange} />);
    const element = viewport();

    fireEvent.pointerDown(element, { pointerType: "touch" });
    fireEvent.touchStart(element);
    act(() => {
      element.scrollLeft = 2 * SIZE;
    });
    fireEvent.touchEnd(element);
    fireEvent.pointerUp(element, { pointerType: "touch" });
    await settle();

    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(isDisabled(next())).toBe(true);
    expect(isDisabled(previous())).toBe(false);
  });

  it("disables the next arrow once the last slide is in view", async () => {
    perView = 2;
    const user = userEvent.setup();
    render(<Photos slidesPerView={2} />);

    await user.click(next());
    await settle();

    expect(isDisabled(next())).toBe(true);
    expect(isDisabled(previous())).toBe(false);
  });

  it("has only the two arrows as buttons by default", () => {
    render(<Photos />);

    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("has no arrows with hideArrows", () => {
    render(<Photos hideArrows />);

    expect(screen.queryByRole("button", { name: "Previous slide" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Next slide" })).toBeNull();
  });

  it("shows the slide of defaultIndex once a hidden carousel is visible", async () => {
    isHidden = true;
    const onChange = vi.fn();
    render(<Photos defaultIndex={2} showDots onChange={onChange} />);
    await settle();

    await showCarousel();

    expect(viewport().scrollLeft).toBe(2 * SIZE);
    const dot = screen.getByRole("button", { name: "3 of 3" });
    expect(dot.getAttribute("aria-current")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows an index that changed while the carousel was hidden", async () => {
    isHidden = true;
    const onChange = vi.fn();
    const { rerender } = render(<Photos index={0} onChange={onChange} />);
    await settle();
    rerender(<Photos index={2} onChange={onChange} />);
    await settle();

    await showCarousel();

    expect(viewport().scrollLeft).toBe(2 * SIZE);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    { name: "Alt", modifier: { altKey: true }, orientation: "horizontal" },
    { name: "Ctrl", modifier: { ctrlKey: true }, orientation: "horizontal" },
    { name: "Cmd", modifier: { metaKey: true }, orientation: "horizontal" },
    { name: "Alt", modifier: { altKey: true }, orientation: "vertical" },
  ] as const)(
    "leaves $name with an arrow key to the browser, $orientation",
    async ({ modifier, orientation }) => {
      const onChange = vi.fn();
      render(
        <Photos
          orientation={orientation}
          defaultIndex={1}
          onChange={onChange}
        />,
      );
      await settle();
      const keys =
        orientation === "vertical"
          ? ["ArrowUp", "ArrowDown"]
          : ["ArrowLeft", "ArrowRight"];

      // `fireEvent` returns false if a handler cancels the event.
      const isLeftAlone = keys.map((key) =>
        fireEvent.keyDown(viewport(), { key, ...modifier }),
      );
      await settle();

      expect(isLeftAlone).toEqual([true, true]);
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it.each([
    { kind: "an empty list", children: [] },
    { kind: "false", children: false },
  ])("draws no dot without slides, given $kind", ({ children }) => {
    render(
      <Carousel aria-label="Photos" showDots hideArrows>
        {children}
      </Carousel>,
    );

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it.each([
    { orientation: "horizontal", scroll: "scrollLeft", widthLeft: 0 },
    // A vertical carousel that hides can keep its width and lose only its height.
    { orientation: "vertical", scroll: "scrollTop", widthLeft: SIZE },
  ] as const)(
    "keeps its slide if it hides during a scroll, $orientation",
    async ({ orientation, scroll, widthLeft }) => {
      const onChange = vi.fn();
      const onScroll = vi.fn();
      render(<Photos orientation={orientation} showDots onChange={onChange} />);
      await settle();
      const element = viewport();
      element.addEventListener("scroll", onScroll);
      for (const name of ["offsetWidth", "clientWidth"]) {
        Object.defineProperty(element, name, {
          configurable: true,
          get: () => (isHidden ? widthLeft : SIZE),
        });
      }

      fireEvent.touchStart(element);
      // The `scroll` event follows on a timer, so the viewport is hidden when it arrives.
      act(() => {
        element[scroll] = SIZE;
      });
      isHidden = true;
      await settle();

      expect(onScroll).toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
      const dot = screen.getByRole("button", { name: "1 of 3" });
      expect(dot.getAttribute("aria-current")).toBe("true");
      expect(isDisabled(previous())).toBe(true);
    },
  );

  it.each([{ target: 1 }, { target: 2 }])(
    "returns to the controlled index after a rejected swipe to slide $target",
    async ({ target }) => {
      const onChange = vi.fn();
      render(<Photos index={0} showDots onChange={onChange} />);
      await settle();
      const element = viewport();

      fireEvent.touchStart(element);
      act(() => {
        element.scrollLeft = target * SIZE;
      });
      await settle();

      expect(onChange.mock.calls).toEqual([[target]]);
      expect(element.scrollLeft).toBe(0);
      expect(isDisabled(previous())).toBe(true);
      expect(isDisabled(next())).toBe(false);
      expect(
        screen
          .getByRole("button", { name: "1 of 3" })
          .getAttribute("aria-current"),
      ).toBe("true");
    },
  );

  it("reports and returns again on a second rejected swipe to the same slide", async () => {
    const onChange = vi.fn();
    render(<Photos index={0} showDots onChange={onChange} />);
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      element.scrollLeft = SIZE;
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(element.scrollLeft).toBe(0);

    fireEvent.touchStart(element);
    act(() => {
      element.scrollLeft = SIZE;
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1], [1]]);
    expect(element.scrollLeft).toBe(0);
    expect(isDisabled(previous())).toBe(true);
    expect(
      screen
        .getByRole("button", { name: "1 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("keeps the swiped slide when a controlled parent accepts the index", async () => {
    const onChange = vi.fn();
    render(<ControlledPhotos showDots onChange={onChange} />);
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      element.scrollLeft = SIZE;
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(element.scrollLeft).toBe(SIZE);
    expect(isDisabled(previous())).toBe(false);
    expect(isDisabled(next())).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "2 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "1 of 3" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("does not jump back when scroll and scrollend fire in the same task for an accepting parent", async () => {
    const onChange = vi.fn();
    render(<ControlledPhotos showDots onChange={onChange} />);
    await settle();
    const element = viewport();

    let scrollLeftAfterScrollEnd = -1;
    fireEvent.touchStart(element);
    act(() => {
      setScrollPosition(element, "left", SIZE);
      element.dispatchEvent(new Event("scroll"));
      element.dispatchEvent(new Event("scrollend"));
      scrollLeftAfterScrollEnd = element.scrollLeft;
    });
    await settle();

    expect(scrollLeftAfterScrollEnd).toBe(SIZE);
    expect(element.scrollLeft).toBe(SIZE);
    expect(onChange.mock.calls).toEqual([[1]]);
    expect(isDisabled(previous())).toBe(false);
    expect(isDisabled(next())).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "2 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("waits for scrollend before returning a rejected swipe to the controlled index", async () => {
    const onChange = vi.fn();
    render(<Photos index={0} showDots onChange={onChange} />);
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      setScrollPosition(element, "left", SIZE);
      element.dispatchEvent(new Event("scroll"));
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(element.scrollLeft).toBe(SIZE);
    expect(isDisabled(previous())).toBe(true);
    expect(
      screen
        .getByRole("button", { name: "1 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");

    act(() => {
      element.dispatchEvent(new Event("scrollend"));
    });
    await settle();

    expect(element.scrollLeft).toBe(0);
    expect(onChange.mock.calls).toEqual([[1]]);
  });

  it("keeps the viewport and controls on the swiped slide when uncontrolled", async () => {
    const onChange = vi.fn();
    render(<Photos defaultIndex={0} showDots onChange={onChange} />);
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      element.scrollLeft = 2 * SIZE;
    });
    await settle();

    expect(element.scrollLeft).toBe(2 * SIZE);
    expect(onChange.mock.calls).toEqual([[2]]);
    expect(isDisabled(next())).toBe(true);
    expect(isDisabled(previous())).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "3 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("returns to the controlled index after a rejected vertical swipe", async () => {
    const onChange = vi.fn();
    render(
      <Photos orientation="vertical" index={0} showDots onChange={onChange} />,
    );
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      element.scrollTop = SIZE;
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(element.scrollTop).toBe(0);
    expect(isDisabled(previous())).toBe(true);
    expect(
      screen
        .getByRole("button", { name: "1 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("keeps the swiped slide after an accepted vertical swipe", async () => {
    const onChange = vi.fn();
    render(
      <ControlledPhotos orientation="vertical" showDots onChange={onChange} />,
    );
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      element.scrollTop = SIZE;
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(element.scrollTop).toBe(SIZE);
    expect(isDisabled(previous())).toBe(false);
    expect(isDisabled(next())).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "2 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it.each([
    { index: 0, target: 1, expectedScroll: 0, dotName: "1 of 3" },
    { index: 1, target: 2, expectedScroll: -SIZE, dotName: "2 of 3" },
  ])(
    "returns to slide $index after a rejected right-to-left swipe to slide $target",
    async ({ index, target, expectedScroll, dotName }) => {
      const onChange = vi.fn();
      render(
        <div dir="rtl">
          <DirectionProvider direction="rtl">
            <Photos index={index} showDots onChange={onChange} />
          </DirectionProvider>
        </div>,
      );
      await settle();
      const element = viewport();

      fireEvent.touchStart(element);
      act(() => {
        element.scrollLeft = -target * SIZE;
      });
      await settle();

      expect(onChange.mock.calls).toEqual([[target]]);
      expect(element.scrollLeft).toBe(expectedScroll);
      expect(isDisabled(previous())).toBe(index === 0);
      expect(
        screen
          .getByRole("button", { name: dotName })
          .getAttribute("aria-current"),
      ).toBe("true");
    },
  );

  it("keeps the swiped slide after an accepted right-to-left swipe", async () => {
    const onChange = vi.fn();
    render(
      <div dir="rtl">
        <DirectionProvider direction="rtl">
          <ControlledPhotos showDots onChange={onChange} />
        </DirectionProvider>
      </div>,
    );
    await settle();
    const element = viewport();

    fireEvent.touchStart(element);
    act(() => {
      element.scrollLeft = -SIZE;
    });
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(element.scrollLeft).toBe(-SIZE);
    expect(isDisabled(previous())).toBe(false);
    expect(isDisabled(next())).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "2 of 3" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("gives the scroll area that takes the focus the name of the carousel", () => {
    render(<Photos />);

    const area = screen.getByRole("group", { name: "Photos" });

    expect(area.getAttribute("tabindex")).toBe("0");
  });

  it.each([
    {
      move: "a press on the next arrow",
      expected: "2 of 3",
      perform: (user: ReturnType<typeof userEvent.setup>) => user.click(next()),
    },
    {
      move: "a press on a dot",
      expected: "3 of 3",
      perform: (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole("button", { name: "3 of 3" })),
    },
    {
      move: "ArrowRight on the scroll area",
      expected: "2 of 3",
      perform: (user: ReturnType<typeof userEvent.setup>) => {
        viewport().focus();
        return user.keyboard("{ArrowRight}");
      },
    },
    {
      move: "a scroll",
      expected: "2 of 3",
      perform: async () => {
        fireEvent.touchStart(viewport());
        act(() => {
          viewport().scrollLeft = SIZE;
        });
      },
    },
  ])("announces the new slide after $move", async ({ expected, perform }) => {
    const user = userEvent.setup();
    render(<Photos showDots />);
    await settle();
    // The region must be in the page before the move, or a screen reader misses its first text.
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");

    await perform(user);
    await settle();

    expect(status.textContent).toBe(expected);
  });

  it("announces a move with the slide label of the app", async () => {
    const user = userEvent.setup();
    render(
      <Photos
        slideLabel={(index: number, count: number) =>
          `Photo ${index + 1} from ${count}`
        }
      />,
    );
    await settle();

    await user.click(next());
    await settle();

    expect(screen.getByRole("status").textContent).toBe("Photo 2 from 3");
  });

  it.each([{ defaultIndex: 0 }, { defaultIndex: 2 }])(
    "has a hidden and empty status on load, at slide $defaultIndex",
    async ({ defaultIndex }) => {
      render(<Photos defaultIndex={defaultIndex} />);
      const status = screen.getByRole("status");
      expect(status.textContent).toBe("");

      await settle();

      expect(status.textContent).toBe("");
      expect(status.classList.contains("sr-only")).toBe(true);
    },
  );

  it("does not announce an index that the app sets by itself", async () => {
    const { rerender } = render(<Photos index={0} />);
    await settle();

    rerender(<Photos index={2} />);
    await settle();

    expect(viewport().scrollLeft).toBe(2 * SIZE);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("empties the status once the app moves on from the slide of the person", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Photos index={0} />);
    await settle();
    await user.click(next());
    rerender(<Photos index={1} />);
    await settle();
    expect(screen.getByRole("status").textContent).toBe("2 of 3");

    rerender(<Photos index={2} />);
    await settle();

    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("does not announce a move that a controlled parent refuses", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Photos index={0} onChange={onChange} />);
    await settle();

    await user.click(next());
    await settle();

    expect(onChange.mock.calls).toEqual([[1]]);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("stays quiet when the app comes back to the slide that the person moved to", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Photos index={0} />);
    await settle();
    await user.click(next());
    rerender(<Photos index={1} />);
    await settle();
    expect(screen.getByRole("status").textContent).toBe("2 of 3");

    for (const index of [2, 0, 1]) {
      rerender(<Photos index={index} />);
      await settle();
    }

    expect(viewport().scrollLeft).toBe(SIZE);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("announces a move by the person that follows a move by the app", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Photos index={0} />);
    await settle();
    rerender(<Photos index={2} />);
    await settle();
    expect(screen.getByRole("status").textContent).toBe("");

    await user.click(previous());
    // The parent takes the slide after the press, not in the same render.
    rerender(<Photos index={1} />);
    await settle();

    expect(screen.getByRole("status").textContent).toBe("2 of 3");

    for (const index of [0, 1]) {
      rerender(<Photos index={index} />);
      await settle();
    }

    expect(viewport().scrollLeft).toBe(SIZE);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("empties the status when the app removes every slide", async () => {
    const user = userEvent.setup();
    const gallery = (names: Array<string>) => (
      <Carousel aria-label="Photos" defaultIndex={1}>
        {names.map((name) => (
          <img key={name} alt={name} src={`${name}.jpg`} />
        ))}
      </Carousel>
    );
    const { rerender } = render(gallery(["Beach", "Forest", "City"]));
    await settle();
    await user.click(previous());
    await settle();
    expect(screen.getByRole("status").textContent).toBe("1 of 3");

    rerender(gallery([]));
    await settle();

    expect(screen.getByRole("status").textContent).toBe("");
  });

  const keyedSlides = (names: ReadonlyArray<string>) => (
    <Carousel aria-label="Photos">
      {names.map((name) => (
        <img key={name} alt={name} src={`${name}.jpg`} />
      ))}
    </Carousel>
  );

  const slideOf = (name: string) =>
    screen.getByRole("img", { name }).closest('[aria-roledescription="slide"]');

  /** The elements that an observer watches now. `disconnect` empties its targets. */
  const watched = () =>
    [...observers].flatMap((observer) => [...observer.targets]);

  it("watches the new first slide and no removed one after the first slide is replaced", async () => {
    const { rerender } = render(keyedSlides(["a", "b", "c"]));
    await settle();
    const replaced = slideOf("a");
    expect(watched()).toContain(replaced);

    rerender(keyedSlides(["d", "b", "c"]));
    await settle();

    expect(replaced?.isConnected).toBe(false);
    expect(watched()).toContain(slideOf("d"));
    expect(watched().filter((element) => !element.isConnected)).toEqual([]);
  });

  it("creates no new observer for a render with the same slides", async () => {
    const { rerender } = render(keyedSlides(["a", "b", "c"]));
    await settle();
    const created = observers.size;
    expect(created).toBeGreaterThan(0);

    rerender(keyedSlides(["a", "b", "c"]));
    await settle();

    expect(observers.size).toBe(created);
  });

  it.each<[string, string | number]>([
    ["text", "Intro"],
    ["number", 42],
  ])(
    "observes a first slide that is a %s, which has no key",
    async (_kind, first) => {
      render(
        <Carousel aria-label="Photos">
          {first}
          <img key="b" alt="b" src="b.jpg" />
        </Carousel>,
      );
      await settle();

      const slide = screen
        .getByText(String(first))
        .closest('[aria-roledescription="slide"]');

      expect(slide).not.toBeNull();
      expect(watched().filter(isSlide)).toEqual([slide]);
    },
  );
});
