import { describe, expect, it } from "vitest";

import { showActiveEntry } from "./showActiveEntry";

/** The top and the height of an element, as the browser measures it. */
interface Place {
  top: number;
  height: number;
}

const BOX: Place = { top: 100, height: 400 };

function makeElement({ top, height }: Place) {
  return {
    getBoundingClientRect: () => ({ top, bottom: top + height, height }),
  };
}

/** Runs the function on a stand-in for the box, and returns the new `scrollTop`. */
function scrollFrom(
  scrollTop: number,
  entry: Place | null,
  box: Place = BOX,
): { scrollTop: number; selector: string } {
  let selector = "";
  const scrollBox = {
    ...makeElement(box),
    scrollTop,
    querySelector: (query: string) => {
      selector = query;
      return entry == null ? null : makeElement(entry);
    },
  };
  showActiveEntry(scrollBox as unknown as HTMLElement);
  return { scrollTop: scrollBox.scrollTop, selector };
}

describe("the marked entry of a menu", () => {
  it("is the open page or the section in view", () => {
    const { selector } = scrollFrom(0, null);

    expect(selector).toContain('[aria-current="page"]');
    expect(selector).toContain('[aria-current="location"]');
  });

  it.each([
    ["below the box", 40, { top: 600, height: 30 }, 355],
    ["above the box", 400, { top: 20, height: 30 }, 135],
    ["cut off at the lower edge", 40, { top: 480, height: 30 }, 235],
  ])("moves to the middle when it is %s", (_, from, entry, to) => {
    expect(scrollFrom(from, entry).scrollTop).toBe(to);
  });

  it.each([
    ["inside the box", { top: 300, height: 30 }],
    ["at the upper edge", { top: 100, height: 30 }],
    ["at the lower edge", { top: 470, height: 30 }],
  ])("stays where it is when it is %s", (_, entry) => {
    expect(scrollFrom(40, entry).scrollTop).toBe(40);
  });

  it("does not scroll a menu without a marked entry", () => {
    expect(scrollFrom(40, null).scrollTop).toBe(40);
  });

  it("does not scroll a hidden menu, whose sizes are all 0", () => {
    const hidden = { top: 0, height: 0 };

    expect(scrollFrom(40, hidden, hidden).scrollTop).toBe(40);
  });
});
