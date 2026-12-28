import { type ReactElement, useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Calendar from "./Calendar";
import DatePicker from "./DatePicker";

const SERVER_DAY = new Date(2026, 0, 31, 12);
const BROWSER_DAY = new Date(2026, 1, 1, 12);

// Only `Date` is fake, so the timers of the page still run.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  cleanup();
  // `cleanup` leaves the HTML of a server that no test hydrated.
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** The HTML that a server or a build writes on `day`. */
function renderOnServer(app: ReactElement, day = SERVER_DAY) {
  vi.setSystemTime(day);
  return renderToString(app);
}

/** Puts the HTML of the server into the page, as a browser does before React starts. */
function showServerHtml(html: string) {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

/**
 * Starts React on the HTML of the server on `day`, and returns each mismatch that React reports.
 * React gives a different text or element to `onRecoverableError`, and it writes a different
 * attribute only to the console.
 */
function hydrate(app: ReactElement, container: Element, day = BROWSER_DAY) {
  vi.setSystemTime(day);
  const mismatches: Array<string> = [];
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation((message) => mismatches.push(String(message)));
  render(app, {
    container,
    hydrate: true,
    onRecoverableError: (error) => mismatches.push(String(error)),
  });
  consoleError.mockRestore();
  return mismatches;
}

/** The names of the months in view. */
function months() {
  return Array.from(document.querySelectorAll('[role="grid"]'), (grid) =>
    grid.getAttribute("aria-label"),
  );
}

/** The days with the mark of today, the days of other months included. */
function markedDays() {
  return Array.from(document.querySelectorAll("[data-today]"), (cell) =>
    cell.getAttribute("data-day"),
  );
}

function chosenDays() {
  return Array.from(
    document.querySelectorAll('td[aria-selected="true"]'),
    (cell) => cell.getAttribute("data-day"),
  );
}

function dayButton(date: string) {
  const button = document.querySelector<HTMLButtonElement>(
    `td[data-day="${date}"]:not([data-outside]) button`,
  );
  if (button == null) throw new Error(`No day button for ${date}`);
  return button;
}

function isInvisible() {
  const root = document.querySelector("fieldset");
  if (root == null) throw new Error("No calendar in the page");
  return root.classList.contains("invisible");
}

/** A browser gives no focus to an invisible element. jsdom loads no CSS, so it would. */
function refuseInvisibleFocus() {
  const focus = HTMLElement.prototype.focus;
  vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (
    this: HTMLElement,
    options,
  ) {
    if (this.closest(".invisible") == null) focus.call(this, options);
  });
}

/** An app that reads its saved date only in the browser, after the first render. */
function SavedCalendar() {
  const [value, setValue] = useState<Date | null>(null);
  useEffect(() => setValue(new Date(2026, 5, 10)), []);
  return <Calendar value={value} onChange={setValue} />;
}

/** The month and the year that the two lists show, and the last year to pick. */
function lists() {
  const [month, year] = screen.getAllByRole<HTMLSelectElement>("combobox");
  if (month == null || year == null) throw new Error("Two lists expected");
  return {
    month: month.selectedOptions[0]?.textContent,
    year: year.selectedOptions[0]?.textContent,
    lastYear: year.options[year.options.length - 1]?.textContent,
  };
}

describe("Calendar in the HTML of the server", () => {
  it("is the same on each day without a value", () => {
    const first = renderOnServer(<Calendar />, SERVER_DAY);
    const second = renderOnServer(<Calendar />, BROWSER_DAY);

    expect(second).toBe(first);
  });

  it("is the same in the old and the new year with a value and a list of years", () => {
    const app = (
      <Calendar showMonthSelect defaultValue={new Date(2026, 0, 20)} />
    );
    const first = renderOnServer(app, new Date(2025, 11, 31, 12));
    const second = renderOnServer(app, new Date(2026, 0, 1, 12));

    expect(second).toBe(first);
  });

  it("keeps the room of two months without a value", () => {
    showServerHtml(renderOnServer(<Calendar numberOfMonths={2} />));

    expect(months()).toHaveLength(2);
    expect(isInvisible()).toBe(true);
  });

  it.each([
    { day: "31 January", date: SERVER_DAY },
    { day: "1 February", date: BROWSER_DAY },
  ])("is invisible and marks no day without a value on $day", ({ date }) => {
    showServerHtml(renderOnServer(<Calendar />, date));

    expect(markedDays()).toEqual([]);
    expect(isInvisible()).toBe(true);
  });

  it.each([
    {
      from: "defaultValue in June",
      app: <Calendar defaultValue={new Date(2026, 5, 10)} />,
      month: "June 2026",
    },
    {
      from: "value in June",
      app: <Calendar value={new Date(2026, 5, 10)} />,
      month: "June 2026",
    },
    {
      from: "defaultValue in the month of the server",
      app: <Calendar defaultValue={new Date(2026, 0, 20)} />,
      month: "January 2026",
    },
  ])(
    "shows the month of a $from without a mark, and the browser keeps it",
    ({ app, month }) => {
      const container = showServerHtml(renderOnServer(app));

      expect(months()).toEqual([month]);
      expect(isInvisible()).toBe(false);
      expect(markedDays()).toEqual([]);

      expect(hydrate(app, container)).toEqual([]);

      expect(months()).toEqual([month]);
      expect(isInvisible()).toBe(false);
      // 1 February is in neither grid.
      expect(markedDays()).toEqual([]);
    },
  );

  it.each([
    { month: "June 2050", day: "2050-06-10", date: new Date(2050, 5, 10) },
    { month: "June 1900", day: "1900-06-10", date: new Date(1900, 5, 10) },
  ])(
    "shows $month with a list of years, and the browser keeps it",
    ({ month, day, date }) => {
      const app = <Calendar showMonthSelect defaultValue={date} />;
      const container = showServerHtml(renderOnServer(app));

      expect(months()).toEqual([month]);

      expect(hydrate(app, container)).toEqual([]);

      expect(months()).toEqual([month]);
      expect(chosenDays()).toEqual([day]);
    },
  );
});

describe("Calendar in the browser after the HTML of another day", () => {
  it("shows the month of today and marks today after the end of a month", () => {
    const app = <Calendar />;
    const container = showServerHtml(renderOnServer(app));

    expect(hydrate(app, container)).toEqual([]);

    expect(months()).toEqual(["February 2026"]);
    expect(markedDays()).toEqual(["2026-02-01"]);
    expect(isInvisible()).toBe(false);
  });

  it("marks only the day of the browser in the same month", () => {
    const app = <Calendar />;
    const container = showServerHtml(
      renderOnServer(app, new Date(2026, 2, 10, 12)),
    );

    expect(hydrate(app, container, new Date(2026, 2, 12, 12))).toEqual([]);

    expect(months()).toEqual(["March 2026"]);
    expect(markedDays()).toEqual(["2026-03-12"]);
  });

  it.each([
    { value: "no value", app: <Calendar showMonthSelect /> },
    {
      value: "a value in the new year",
      app: <Calendar showMonthSelect defaultValue={new Date(2026, 0, 20)} />,
    },
  ])(
    "ends the list of years ten years after the new year with $value",
    ({ app }) => {
      const container = showServerHtml(
        renderOnServer(app, new Date(2025, 11, 31, 12)),
      );

      expect(hydrate(app, container, new Date(2026, 0, 1, 12))).toEqual([]);

      expect(months()).toEqual(["January 2026"]);
      expect(lists()).toEqual({
        month: "January",
        year: "2026",
        lastYear: "2036",
      });
    },
  );

  it("shows the month of today and the next one with two months", () => {
    const app = <Calendar range numberOfMonths={2} />;
    const container = showServerHtml(renderOnServer(app));

    expect(hydrate(app, container)).toEqual([]);

    expect(months()).toEqual(["February 2026", "March 2026"]);
  });

  it("shows the month of a minDate in the future", () => {
    const app = <Calendar minDate={new Date(2026, 4, 5)} />;
    const container = showServerHtml(renderOnServer(app));

    expect(hydrate(app, container)).toEqual([]);

    expect(months()).toEqual(["May 2026"]);
    expect(isInvisible()).toBe(false);
  });

  it.each([
    { target: "today", app: <Calendar autoFocus />, date: "2026-02-01" },
    {
      target: "the chosen day",
      app: <Calendar autoFocus defaultValue={new Date(2026, 5, 10)} />,
      date: "2026-06-10",
    },
  ])("moves the focus to $target with autoFocus", ({ app, date }) => {
    refuseInvisibleFocus();
    const container = showServerHtml(renderOnServer(app));

    expect(hydrate(app, container)).toEqual([]);

    expect(document.activeElement).toBe(dayButton(date));
  });

  it("shows the month of a value that the app sets in its first effect", () => {
    const app = <SavedCalendar />;
    const container = showServerHtml(renderOnServer(app));

    expect(hydrate(app, container)).toEqual([]);

    expect(months()).toEqual(["June 2026"]);
    expect(isInvisible()).toBe(false);
    expect(chosenDays()).toEqual(["2026-06-10"]);
  });

  it("moves to the next month and keeps the pressed day in view", async () => {
    const user = userEvent.setup();
    const app = <Calendar />;
    hydrate(app, showServerHtml(renderOnServer(app)));

    await user.click(screen.getByRole("button", { name: /next month/i }));

    expect(months()).toEqual(["March 2026"]);

    await user.click(dayButton("2026-03-10"));

    expect(chosenDays()).toEqual(["2026-03-10"]);
    expect(months()).toEqual(["March 2026"]);
  });
});

describe("DatePicker in the browser after the HTML of another day", () => {
  it("opens on the month of today and marks today", async () => {
    const app = <DatePicker label="Move-in" />;
    const container = showServerHtml(renderOnServer(app));

    expect(hydrate(app, container)).toEqual([]);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Move-in" }));
    await screen.findByRole("dialog");

    expect(months()).toEqual(["February 2026"]);
    expect(markedDays()).toEqual(["2026-02-01"]);
  });
});
