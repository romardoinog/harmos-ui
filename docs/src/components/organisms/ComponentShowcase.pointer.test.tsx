// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ComponentShowcase from "./ComponentShowcase";

interface Box {
  left: number;
  width: number;
}

const BOX_TOP = 80;

const BOX_HEIGHT = 560;

// The start column reaches from -145 to 79, and the end column from 699 to 939.
const START_BOX: Box = { left: -145, width: 224 };

const END_BOX: Box = { left: 699, width: 240 };

/** The state of a column that the pointer has not lit. */
const UNLIT = { lit: null, x: "", y: "" };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const getElement = (container: HTMLElement, selector: string) => {
  const element = container.querySelector<HTMLElement>(selector);
  if (element == null) throw new Error(`The showcase has no ${selector}.`);
  return element;
};

// happy-dom does no layout, so each column gets its box from here.
const stubBox = (column: HTMLElement, { left, width }: Box) => {
  vi.spyOn(column, "getBoundingClientRect").mockReturnValue(
    new DOMRect(left, BOX_TOP, width, BOX_HEIGHT),
  );
};

const renderShowcase = (startBox = START_BOX, endBox = END_BOX) => {
  // The invite card calls `useSnackbar`, which needs the provider that `SiteLayout` sets.
  const { container } = render(
    <SnackbarProvider>
      <ComponentShowcase />
    </SnackbarProvider>,
  );
  const view = getElement(container, ".showcase-window");
  const start = getElement(container, '[data-edge="start"]');
  const end = getElement(container, '[data-edge="end"]');
  stubBox(start, startBox);
  stubBox(end, endBox);
  return { view, start, end };
};

const move = (
  view: HTMLElement,
  clientX: number,
  clientY = 300,
  pointerType = "mouse",
) => {
  fireEvent.pointerMove(view, { pointerType, clientX, clientY });
};

const readSpot = (column: HTMLElement) => ({
  lit: column.getAttribute("data-lit"),
  x: column.style.getPropertyValue("--showcase-x"),
  y: column.style.getPropertyValue("--showcase-y"),
});

describe("the spotlight of the showcase", () => {
  it.each([
    { place: "on the start column", clientX: 50, x: "195px", side: "start" },
    {
      place: "139px right of the start column",
      clientX: 218,
      x: "363px",
      side: "start",
    },
    { place: "on the end column", clientX: 740, x: "41px", side: "end" },
    {
      place: "139px left of the end column",
      clientX: 560,
      x: "-139px",
      side: "end",
    },
  ])(
    "lights only the $side column under a mouse pointer $place",
    ({ clientX, x, side }) => {
      const { view, start, end } = renderShowcase();

      move(view, clientX);

      const [near, far] = side === "start" ? [start, end] : [end, start];
      expect(readSpot(near)).toEqual({ lit: "on", x, y: "220px" });
      expect(readSpot(far)).toEqual(UNLIT);
    },
  );

  it.each([
    { place: "141px right of the start column", clientX: 220 },
    { place: "in the middle", clientX: 400 },
    { place: "141px left of the end column", clientX: 558 },
  ])("lights no column under a mouse pointer $place", ({ clientX }) => {
    const { view, start, end } = renderShowcase();

    move(view, clientX);

    expect(readSpot(start)).toEqual(UNLIT);
    expect(readSpot(end)).toEqual(UNLIT);
  });

  it("follows the pointer on a column that is lit", () => {
    const { view, end } = renderShowcase();
    move(view, 740, 300);
    expect(readSpot(end).lit).toBe("on");

    move(view, 800, 400);

    expect(readSpot(end)).toEqual({ lit: "on", x: "101px", y: "320px" });
  });

  it("puts out the light of a column when the pointer moves away, and lights it again on the way back", () => {
    const { view, end } = renderShowcase();
    move(view, 740);
    expect(end.getAttribute("data-lit")).toBe("on");

    move(view, 400);

    expect(end.getAttribute("data-lit")).toBeNull();

    move(view, 760, 200);

    expect(readSpot(end)).toEqual({ lit: "on", x: "61px", y: "120px" });
  });

  it("puts out both lights when the pointer leaves the window", () => {
    // In a narrow window, one point can be near both columns.
    const { view, start, end } = renderShowcase(START_BOX, {
      left: 300,
      width: 240,
    });
    move(view, 190);
    expect(start.getAttribute("data-lit")).toBe("on");
    expect(end.getAttribute("data-lit")).toBe("on");

    fireEvent.pointerLeave(view, { pointerType: "mouse" });

    expect(start.getAttribute("data-lit")).toBeNull();
    expect(end.getAttribute("data-lit")).toBeNull();
  });

  it("changes nothing for a move of a finger", () => {
    const { view, start, end } = renderShowcase();
    move(view, 740, 300, "touch");
    expect(readSpot(end)).toEqual(UNLIT);
    move(view, 740, 300);
    expect(readSpot(end).lit).toBe("on");

    move(view, 50, 100, "touch");

    expect(readSpot(start)).toEqual(UNLIT);
    expect(readSpot(end)).toEqual({ lit: "on", x: "41px", y: "220px" });
  });

  it("lights no column that is hidden, also with the pointer beside its place", () => {
    const hidden = { left: 0, width: 0 };
    const { view, start, end } = renderShowcase(hidden, hidden);

    move(view, 50);

    expect(readSpot(start)).toEqual(UNLIT);
    expect(readSpot(end)).toEqual(UNLIT);
  });
});
