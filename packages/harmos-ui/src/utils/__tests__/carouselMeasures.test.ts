import { afterEach, describe, expect, it } from "vitest";

import { getNearestStop, measureView, moveCarousel } from "../carouselMeasures";

interface MockViewportOptions {
  clientWidth?: number;
  clientHeight?: number;
  scrollWidth?: number;
  scrollHeight?: number;
  scrollLeft?: number;
  scrollTop?: number;
  direction?: "ltr" | "rtl";
  offsetsLeft?: Array<number>;
  offsetsTop?: Array<number>;
}

function createMockViewport(options: MockViewportOptions = {}) {
  const viewport = document.createElement("div");
  if (options.direction) {
    viewport.style.direction = options.direction;
    // jsdom computes `getComputedStyle(el).direction` only when connected to the document.
    document.body.appendChild(viewport);
  }

  const state = {
    clientWidth: options.clientWidth ?? 0,
    clientHeight: options.clientHeight ?? 0,
    scrollWidth: options.scrollWidth ?? 0,
    scrollHeight: options.scrollHeight ?? 0,
    scrollLeft: options.scrollLeft ?? 0,
    scrollTop: options.scrollTop ?? 0,
    offsetsLeft: [...(options.offsetsLeft ?? [])],
    offsetsTop: [...(options.offsetsTop ?? [])],
  };

  const reads = {
    offsetLeft: 0,
    offsetTop: 0,
  };

  const scrollBehaviorOnWrite: Array<string> = [];

  Object.defineProperties(viewport, {
    clientWidth: {
      configurable: true,
      get: () => state.clientWidth,
    },
    clientHeight: {
      configurable: true,
      get: () => state.clientHeight,
    },
    scrollWidth: {
      configurable: true,
      get: () => state.scrollWidth,
    },
    scrollHeight: {
      configurable: true,
      get: () => state.scrollHeight,
    },
    scrollLeft: {
      configurable: true,
      get: () => state.scrollLeft,
      set: (value: number) => {
        scrollBehaviorOnWrite.push(viewport.style.scrollBehavior);
        state.scrollLeft = value;
      },
    },
    scrollTop: {
      configurable: true,
      get: () => state.scrollTop,
      set: (value: number) => {
        scrollBehaviorOnWrite.push(viewport.style.scrollBehavior);
        state.scrollTop = value;
      },
    },
  });

  let slideCount = 0;

  function appendSlide() {
    const index = slideCount;
    slideCount += 1;
    const slide = document.createElement("div");
    Object.defineProperty(slide, "offsetLeft", {
      configurable: true,
      get() {
        reads.offsetLeft += 1;
        return state.offsetsLeft[index] ?? 0;
      },
    });
    Object.defineProperty(slide, "offsetTop", {
      configurable: true,
      get() {
        reads.offsetTop += 1;
        return state.offsetsTop[index] ?? 0;
      },
    });
    viewport.appendChild(slide);
    return slide;
  }

  const initialCount = Math.max(
    state.offsetsLeft.length,
    state.offsetsTop.length,
  );
  for (let i = 0; i < initialCount; i++) {
    appendSlide();
  }

  return {
    viewport,
    state,
    reads,
    scrollBehaviorOnWrite,
    resetReads() {
      reads.offsetLeft = 0;
      reads.offsetTop = 0;
    },
    addSlide(offsetLeft: number, offsetTop = 0) {
      state.offsetsLeft[slideCount] = offsetLeft;
      state.offsetsTop[slideCount] = offsetTop;
      return appendSlide();
    },
  };
}

describe("carouselMeasures", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  describe("cache reuse across consecutive scroll events", () => {
    it("reads each slide offset once on first call and zero times across subsequent scroll positions", () => {
      const slideCount = 20;
      const slideWidth = 300;
      const offsetsLeft = Array.from(
        { length: slideCount },
        (_, index) => index * slideWidth,
      );
      const mock = createMockViewport({
        clientWidth: slideWidth,
        scrollWidth: slideCount * slideWidth,
        offsetsLeft,
      });

      expect(getNearestStop(mock.viewport, false)).toBe(0);
      expect(mock.reads).toEqual({ offsetLeft: slideCount, offsetTop: 0 });

      mock.resetReads();

      const cases: ReadonlyArray<{ scrollLeft: number; expected: number }> = [
        { scrollLeft: 0, expected: 0 },
        { scrollLeft: 140, expected: 0 },
        { scrollLeft: 160, expected: 1 },
        { scrollLeft: 300, expected: 1 },
        { scrollLeft: 1500, expected: 5 },
        { scrollLeft: 2840, expected: 9 },
        { scrollLeft: 2860, expected: 10 },
        { scrollLeft: 5700, expected: 19 },
      ];

      for (const { scrollLeft, expected } of cases) {
        mock.state.scrollLeft = scrollLeft;
        expect(getNearestStop(mock.viewport, false)).toBe(expected);
      }

      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });

    it("reuses the cache warmed by measureView on subsequent getNearestStop calls", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(measureView(mock.viewport, false)).toEqual({
        last: 2,
        hasSize: true,
      });
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });

      mock.resetReads();
      mock.state.scrollLeft = 300;

      expect(getNearestStop(mock.viewport, false)).toBe(1);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });

    it("reuses the cache warmed by moveCarousel on subsequent getNearestStop calls", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(moveCarousel(mock.viewport, 2, false, false)).toBe(true);
      expect(mock.state.scrollLeft).toBe(600);
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });

      mock.resetReads();

      expect(getNearestStop(mock.viewport, false)).toBe(2);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });

    it("always measures fresh in measureView and moveCarousel even when the cache is warm", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      getNearestStop(mock.viewport, false);
      mock.resetReads();

      measureView(mock.viewport, false);
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });

      mock.resetReads();

      moveCarousel(mock.viewport, 1, false, false);
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });
    });

    it("keeps cached measures isolated per viewport element", () => {
      const first = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });
      const second = createMockViewport({
        clientWidth: 500,
        scrollWidth: 1500,
        offsetsLeft: [0, 500, 1000],
      });

      getNearestStop(first.viewport, false);
      getNearestStop(second.viewport, false);
      first.resetReads();
      second.resetReads();

      first.state.scrollLeft = 500;
      second.state.scrollLeft = 500;

      expect(getNearestStop(first.viewport, false)).toBe(2);
      expect(getNearestStop(second.viewport, false)).toBe(1);
      expect(first.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
      expect(second.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });
  });

  describe("horizontal, vertical, and right-to-left layouts", () => {
    it.each([
      { scrollLeft: 0, expected: 0 },
      { scrollLeft: 149, expected: 0 },
      { scrollLeft: 151, expected: 1 },
      { scrollLeft: 300, expected: 1 },
      { scrollLeft: 449, expected: 1 },
      { scrollLeft: 451, expected: 2 },
      { scrollLeft: 600, expected: 2 },
    ])(
      "finds stop $expected in a horizontal layout at scrollLeft=$scrollLeft",
      ({ scrollLeft, expected }) => {
        const mock = createMockViewport({
          clientWidth: 300,
          scrollWidth: 900,
          scrollLeft,
          offsetsLeft: [0, 300, 600],
        });

        expect(getNearestStop(mock.viewport, false)).toBe(expected);
      },
    );

    it.each([
      { scrollTop: 0, expected: 0 },
      { scrollTop: 99, expected: 0 },
      { scrollTop: 101, expected: 1 },
      { scrollTop: 200, expected: 1 },
      { scrollTop: 299, expected: 1 },
      { scrollTop: 301, expected: 2 },
      { scrollTop: 400, expected: 2 },
    ])(
      "finds stop $expected in a vertical layout at scrollTop=$scrollTop",
      ({ scrollTop, expected }) => {
        const mock = createMockViewport({
          clientHeight: 200,
          scrollHeight: 600,
          scrollTop,
          offsetsTop: [0, 200, 400],
        });

        expect(getNearestStop(mock.viewport, true)).toBe(expected);
      },
    );

    it("invalidates the cache and reads offsetTop when switching from horizontal to vertical", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        clientHeight: 300,
        scrollWidth: 900,
        scrollHeight: 900,
        offsetsLeft: [0, 300, 600],
        offsetsTop: [0, 300, 600],
      });

      expect(getNearestStop(mock.viewport, false)).toBe(0);
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });

      mock.resetReads();
      mock.state.scrollTop = 600;

      expect(getNearestStop(mock.viewport, true)).toBe(2);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 3 });

      mock.resetReads();
      mock.state.scrollTop = 300;

      expect(getNearestStop(mock.viewport, true)).toBe(1);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });

    it("moves scrollTop without changing scrollLeft in a vertical layout", () => {
      const mock = createMockViewport({
        clientHeight: 200,
        scrollHeight: 600,
        scrollLeft: 0,
        scrollTop: 0,
        offsetsTop: [0, 200, 400],
      });

      expect(moveCarousel(mock.viewport, 2, true, false)).toBe(true);
      expect(mock.state.scrollTop).toBe(400);
      expect(mock.state.scrollLeft).toBe(0);
    });

    it.each<{
      label: string;
      offsetsLeft: Array<number>;
      scrollLeft: number;
      expected: number;
    }>([
      {
        label: "decreasing positive offsets at start",
        offsetsLeft: [600, 300, 0],
        scrollLeft: 0,
        expected: 0,
      },
      {
        label: "decreasing positive offsets at middle",
        offsetsLeft: [600, 300, 0],
        scrollLeft: -300,
        expected: 1,
      },
      {
        label: "decreasing positive offsets at end",
        offsetsLeft: [600, 300, 0],
        scrollLeft: -600,
        expected: 2,
      },
      {
        label: "negative offsets at start",
        offsetsLeft: [0, -300, -600],
        scrollLeft: 0,
        expected: 0,
      },
      {
        label: "negative offsets at middle",
        offsetsLeft: [0, -300, -600],
        scrollLeft: -300,
        expected: 1,
      },
      {
        label: "negative offsets at end",
        offsetsLeft: [0, -300, -600],
        scrollLeft: -600,
        expected: 2,
      },
    ])(
      "resolves right-to-left stop $expected with $label",
      ({ offsetsLeft, scrollLeft, expected }) => {
        const mock = createMockViewport({
          clientWidth: 300,
          scrollWidth: 900,
          scrollLeft,
          direction: "rtl",
          offsetsLeft,
        });

        expect(getNearestStop(mock.viewport, false)).toBe(expected);
      },
    );

    it("sets negative scrollLeft in moveCarousel for a right-to-left layout", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        direction: "rtl",
        offsetsLeft: [600, 300, 0],
      });

      expect(moveCarousel(mock.viewport, 1, false, false)).toBe(true);
      expect(mock.state.scrollLeft).toBe(-300);

      expect(moveCarousel(mock.viewport, 2, false, false)).toBe(true);
      expect(mock.state.scrollLeft).toBe(-600);
    });

    it("normalizes slide offsets relative to a non-zero starting offset", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        scrollLeft: 300,
        offsetsLeft: [24, 324, 624],
      });

      expect(getNearestStop(mock.viewport, false)).toBe(1);
      expect(moveCarousel(mock.viewport, 2, false, false)).toBe(true);
      expect(mock.state.scrollLeft).toBe(600);
    });
  });

  describe("cache invalidation", () => {
    it("invalidates the cache on viewport resize and reuses the new cache afterward", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(getNearestStop(mock.viewport, false)).toBe(0);
      mock.resetReads();

      mock.state.clientWidth = 500;
      mock.state.scrollWidth = 1500;
      mock.state.offsetsLeft = [0, 500, 1000];
      mock.state.scrollLeft = 500;

      expect(getNearestStop(mock.viewport, false)).toBe(1);
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });

      mock.resetReads();
      mock.state.scrollLeft = 1000;

      expect(getNearestStop(mock.viewport, false)).toBe(2);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });

    it("invalidates the cache when a slide is appended", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(getNearestStop(mock.viewport, false)).toBe(0);
      mock.resetReads();

      mock.addSlide(900);
      mock.state.scrollWidth = 1200;
      mock.state.scrollLeft = 900;

      expect(getNearestStop(mock.viewport, false)).toBe(3);
      expect(mock.reads).toEqual({ offsetLeft: 4, offsetTop: 0 });

      mock.resetReads();
      mock.state.scrollLeft = 600;

      expect(getNearestStop(mock.viewport, false)).toBe(2);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });

    it("invalidates the cache when slide count changes while viewport size and max scroll stay equal", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(getNearestStop(mock.viewport, false)).toBe(0);
      mock.resetReads();

      mock.addSlide(675);
      mock.state.offsetsLeft = [0, 225, 450, 675];
      mock.state.scrollLeft = 450;

      expect(getNearestStop(mock.viewport, false)).toBe(2);
      expect(mock.reads).toEqual({ offsetLeft: 4, offsetTop: 0 });
    });

    it("invalidates the cache when spacing changes max scroll without changing clientWidth or child count", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(getNearestStop(mock.viewport, false)).toBe(0);
      mock.resetReads();

      // spacing increases from 0 to 20: clientWidth (300) and childElementCount (3) stay unchanged.
      mock.state.scrollWidth = 940;
      mock.state.offsetsLeft = [0, 320, 640];
      mock.state.scrollLeft = 320;

      expect(getNearestStop(mock.viewport, false)).toBe(1);
      expect(mock.reads).toEqual({ offsetLeft: 3, offsetTop: 0 });

      mock.resetReads();
      mock.state.scrollLeft = 475;
      expect(getNearestStop(mock.viewport, false)).toBe(1);

      mock.state.scrollLeft = 640;
      expect(getNearestStop(mock.viewport, false)).toBe(2);
      expect(mock.reads).toEqual({ offsetLeft: 0, offsetTop: 0 });
    });
  });

  describe("hidden viewport and edge cases", () => {
    it.each([
      { orientation: "horizontal", isVertical: false },
      { orientation: "vertical", isVertical: true },
    ])(
      "returns null from getNearestStop and hasSize=false from measureView for a hidden $orientation viewport",
      ({ isVertical }) => {
        const mock = createMockViewport({
          clientWidth: 0,
          clientHeight: 0,
          scrollWidth: 0,
          scrollHeight: 0,
          offsetsLeft: [0, 0, 0, 0],
          offsetsTop: [0, 0, 0, 0],
        });

        expect(getNearestStop(mock.viewport, isVertical)).toBeNull();
        expect(measureView(mock.viewport, isVertical)).toEqual({
          last: 3,
          hasSize: false,
        });
      },
    );

    it("computes the last reachable slide and clamps scrolling when multiple slides fit in view", () => {
      const mock = createMockViewport({
        clientWidth: 400,
        scrollWidth: 800,
        offsetsLeft: [0, 200, 400, 600],
      });

      expect(measureView(mock.viewport, false)).toEqual({
        last: 2,
        hasSize: true,
      });

      mock.state.scrollLeft = 399;
      expect(getNearestStop(mock.viewport, false)).toBe(2);

      mock.state.scrollLeft = 0;
      expect(moveCarousel(mock.viewport, 3, false, false)).toBe(true);
      expect(mock.state.scrollLeft).toBe(400);
    });

    it("falls back to the final slide index in measureView when no offset reaches max scroll", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 800,
        offsetsLeft: [0, 200, 400],
      });

      expect(measureView(mock.viewport, false)).toEqual({
        last: 2,
        hasSize: true,
      });
    });

    it("ignores non-HTMLElement children when measuring slides", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      mock.viewport.appendChild(svg);

      expect(measureView(mock.viewport, false)).toEqual({
        last: 2,
        hasSize: true,
      });
      mock.state.scrollLeft = 600;
      expect(getNearestStop(mock.viewport, false)).toBe(2);
    });

    it.each([
      { scrollLeft: 298, expected: true },
      { scrollLeft: 299, expected: false },
      { scrollLeft: 300, expected: false },
      { scrollLeft: 301, expected: false },
      { scrollLeft: 302, expected: true },
    ])(
      "returns $expected from moveCarousel to slide 1 (300px) when starting at scrollLeft=$scrollLeft",
      ({ scrollLeft, expected }) => {
        const mock = createMockViewport({
          clientWidth: 300,
          scrollWidth: 900,
          scrollLeft,
          offsetsLeft: [0, 300, 600],
        });

        expect(moveCarousel(mock.viewport, 1, false, false)).toBe(expected);
        expect(mock.state.scrollLeft).toBe(300);
      },
    );

    it("sets scrollBehavior to auto during an instant move and restores it afterward", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });

      expect(moveCarousel(mock.viewport, 1, false, true)).toBe(true);
      expect(mock.scrollBehaviorOnWrite).toEqual(["auto"]);
      expect(mock.viewport.style.scrollBehavior).toBe("");
    });

    it("leaves scrollBehavior untouched during a smooth move", () => {
      const mock = createMockViewport({
        clientWidth: 300,
        scrollWidth: 900,
        offsetsLeft: [0, 300, 600],
      });
      mock.viewport.style.scrollBehavior = "smooth";

      expect(moveCarousel(mock.viewport, 1, false, false)).toBe(true);
      expect(mock.scrollBehaviorOnWrite).toEqual(["smooth"]);
      expect(mock.viewport.style.scrollBehavior).toBe("smooth");
    });
  });
});
