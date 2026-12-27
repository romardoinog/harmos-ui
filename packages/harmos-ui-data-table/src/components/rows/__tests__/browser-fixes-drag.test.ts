import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import createRowDrag from "../create-row-drag";

const frames: Array<FrameRequestCallback> = [];

afterEach(() => {
  frames.length = 0;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function createRect(top: number, bottom: number): DOMRect {
  const box = {
    x: 0,
    y: top,
    width: 400,
    height: bottom - top,
    top,
    bottom,
    left: 0,
    right: 400,
  };
  return { ...box, toJSON: () => box };
}

/** A table that is as high as its rows, inside of a scroll area of 300 pixels. */
function mount(tableTop: number) {
  vi.stubGlobal("innerHeight", 600);
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) =>
    frames.push(frame),
  );
  vi.stubGlobal("cancelAnimationFrame", () => {});

  const area = document.createElement("div");
  area.style.overflowY = "auto";
  let position = 500;
  const scrollBy = vi.fn((options: ScrollToOptions) => {
    position += options.top ?? 0;
  });
  Object.defineProperties(area, {
    clientHeight: { get: () => 300 },
    scrollHeight: { get: () => 2000 },
    scrollTop: { get: () => position },
    scrollBy: { value: scrollBy },
  });
  vi.spyOn(area, "getBoundingClientRect").mockReturnValue(createRect(0, 300));

  const viewport = document.createElement("div");
  Object.defineProperties(viewport, {
    clientHeight: { get: () => 1000 },
    scrollHeight: { get: () => 1000 },
  });
  vi.spyOn(viewport, "getBoundingClientRect").mockReturnValue(
    createRect(tableTop, tableTop + 1000),
  );
  area.append(viewport);
  document.body.append(area);

  const { table } = createTable({
    label: "Items",
    columns: [{ field: "name" }],
    rows: [
      { id: 1, name: "a" },
      { id: 2, name: "b" },
    ],
    rowReordering: true,
  });
  table.elements.viewport = viewport;
  return { drag: createRowDrag(table, 1), scrollBy };
}

/** Moves the pointer of a drag and runs one frame. */
function dragTo(tableTop: number, y: number) {
  const { drag, scrollBy } = mount(tableTop);
  drag.moveTo({ x: 100, y });
  frames.shift()?.(0);
  drag.end();
  return scrollBy;
}

describe("a row drag in a scroll area around the table", () => {
  it("scrolls down near the bottom edge", () => {
    const scrollBy = dragTo(0, 290);

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0]?.[0].top).toBeGreaterThan(0);
  });

  it("scrolls up near the top edge", () => {
    const scrollBy = dragTo(-500, 10);

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0]?.[0].top).toBeLessThan(0);
  });

  it("does not scroll away from the edges", () => {
    const scrollBy = dragTo(-500, 150);

    expect(scrollBy).not.toHaveBeenCalled();
  });
});
