import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableColumn } from "../../../types/column";

// jsdom has no layout. `HAS_LAYOUT` reads `ResizeObserver` once at import, so stub it first and
// keep a trigger to deliver resize notifications after faking sizes on the card title row.
const observers = vi.hoisted(() => {
  const callbacks = new Set<ResizeObserverCallback>();
  class FakeObserver {
    private readonly callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      callbacks.add(callback);
    }
    observe() {}
    unobserve() {}
    disconnect() {
      callbacks.delete(this.callback);
    }
  }
  vi.stubGlobal("ResizeObserver", FakeObserver);
  return {
    trigger() {
      for (const callback of callbacks) {
        callback([], {} as ResizeObserver);
      }
    },
  };
});

type Person = {
  id: number;
  name: string;
  department: string;
  location: string;
};

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", department: "Engineering", location: "Manila" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "department", headerName: "Department" },
  { field: "location", headerName: "Location" },
];

afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());

function getTitleRow() {
  const row = document.querySelector<HTMLElement>(
    '[role="row"][aria-rowindex="1"]',
  );
  if (row === null) throw new Error("no card title row");
  return row;
}

function fakeScrollMetrics(
  row: HTMLElement,
  initial: { scrollWidth: number; clientWidth: number; scrollLeft: number },
) {
  const metrics = { ...initial };
  Object.defineProperties(row, {
    scrollWidth: { configurable: true, get: () => metrics.scrollWidth },
    clientWidth: { configurable: true, get: () => metrics.clientWidth },
    scrollLeft: {
      configurable: true,
      get: () => metrics.scrollLeft,
      set: (value: number) => {
        metrics.scrollLeft = value;
      },
    },
    offsetHeight: { configurable: true, get: () => 48 },
  });
  return metrics;
}

function makeRect(left: number, right: number): DOMRect {
  return {
    x: left,
    y: 0,
    left,
    right,
    top: 0,
    bottom: 40,
    width: right - left,
    height: 40,
    toJSON: () => ({}),
  };
}

describe("card title scroll buttons", () => {
  it("renders no scroll button when no title is hidden", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        layout="cards"
      />,
    );
    const row = getTitleRow();
    fakeScrollMetrics(row, {
      scrollWidth: 300,
      clientWidth: 300,
      scrollLeft: 0,
    });

    act(() => observers.trigger());

    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.previousColumns }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.nextColumns }),
    ).toBeNull();
  });

  it("shows Next columns and Previous columns with tabIndex=-1 only when titles overflow on that side", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        layout="cards"
      />,
    );
    const row = getTitleRow();
    const metrics = fakeScrollMetrics(row, {
      scrollWidth: 500,
      clientWidth: 300,
      scrollLeft: 0,
    });

    act(() => observers.trigger());

    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.previousColumns }),
    ).toBeNull();
    const nextButton = screen.getByRole("button", {
      name: HEADER_LABELS.nextColumns,
    });
    expect(nextButton.tabIndex).toBe(-1);

    metrics.scrollLeft = 100;
    fireEvent.scroll(row);

    const prevButton = screen.getByRole("button", {
      name: HEADER_LABELS.previousColumns,
    });
    expect(prevButton.tabIndex).toBe(-1);
    expect(
      screen.getByRole("button", { name: HEADER_LABELS.nextColumns }).tabIndex,
    ).toBe(-1);

    metrics.scrollLeft = 200;
    fireEvent.scroll(row);

    expect(
      screen.getByRole("button", { name: HEADER_LABELS.previousColumns }),
    ).toBeDefined();
    expect(
      screen.queryByRole("button", { name: HEADER_LABELS.nextColumns }),
    ).toBeNull();
  });

  it("scrolls to bring the first clipped title to the start of the readable area when Next columns is pressed", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        layout="cards"
      />,
    );
    const row = getTitleRow();
    fakeScrollMetrics(row, {
      scrollWidth: 500,
      clientWidth: 300,
      scrollLeft: 0,
    });
    row.style.scrollPaddingInlineStart = "60px";

    const scrollBy = vi.fn();
    Object.defineProperty(row, "scrollBy", {
      configurable: true,
      value: scrollBy,
    });
    vi.spyOn(row, "getBoundingClientRect").mockReturnValue(makeRect(0, 300));

    const titles = Array.from(
      row.querySelectorAll<HTMLElement>(
        '[role="columnheader"]:not([data-control])',
      ),
    );
    expect(titles).toHaveLength(3);
    const bounds: ReadonlyArray<readonly [number, number]> = [
      [18, 118],
      [134, 260],
      [276, 420],
    ];
    for (const [index, title] of titles.entries()) {
      const pair = bounds[index];
      if (pair === undefined) throw new Error("missing title bounds");
      vi.spyOn(title, "getBoundingClientRect").mockReturnValue(
        makeRect(pair[0], pair[1]),
      );
    }

    act(() => observers.trigger());

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.nextColumns }),
    );

    // Readable area is [60, 240]. Department [134, 260] is the first title not whole inside it,
    // so scrollBy advances by 134 - 60 = 74 px to bring Department to the start of the area.
    expect(scrollBy).toHaveBeenCalledWith({ left: 74 });
  });
});
