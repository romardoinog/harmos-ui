import { useLayoutEffect, useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { de } from "react-day-picker/locale";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Calendar, { type DateRange } from "./Calendar";

// Today is 15 March 2026. Only `Date` is fake, so the timers of the page still run.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 2, 15, 12));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const march = (day: number) => new Date(2026, 2, day);

/** The local date as `YYYY-MM-DD`, so that the time of day does not matter. */
function iso(date: Date | null | undefined) {
  if (date == null) return null;
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// react-day-picker writes the date of each cell into `data-day`.
function cell(date: string) {
  return document.querySelector(`td[data-day="${date}"]:not([data-outside])`);
}

function dayButton(date: string) {
  const button = cell(date)?.querySelector("button");
  if (button == null) throw new Error(`No day button for ${date}`);
  return button;
}

function chosen() {
  return Array.from(
    document.querySelectorAll('td[aria-selected="true"]:not([data-outside])'),
    (element) => element.getAttribute("data-day"),
  );
}

function isOff(date: string) {
  const button = dayButton(date);
  return button.disabled || button.getAttribute("aria-disabled") === "true";
}

function lastValue(onChange: ReturnType<typeof vi.fn>) {
  return onChange.mock.lastCall?.[0];
}

function lastRange(onChange: ReturnType<typeof vi.fn>) {
  const value = lastValue(onChange);
  return { start: iso(value?.start), end: iso(value?.end) };
}

describe("Calendar", () => {
  it("shows the month of today without a value", () => {
    render(<Calendar />);

    expect(screen.getByRole("grid", { name: /March 2026/ })).toBeDefined();
    expect(chosen()).toEqual([]);
  });

  it.each([
    { from: "value", element: <Calendar value={new Date(2026, 6, 4)} /> },
    {
      from: "defaultValue",
      element: <Calendar defaultValue={new Date(2026, 6, 4)} />,
    },
    {
      from: "the start of a range",
      element: (
        <Calendar
          range
          defaultValue={{ start: new Date(2026, 6, 4), end: null }}
        />
      ),
    },
  ])("opens on the month of $from", ({ element }) => {
    render(element);

    expect(screen.getByRole("grid", { name: /July 2026/ })).toBeDefined();
    expect(chosen()).toEqual(["2026-07-04"]);
  });

  it("takes the aria-label of the app", () => {
    render(<Calendar aria-label="Travel date" />);

    expect(screen.getByLabelText("Travel date")).toBeDefined();
  });

  it("chooses the pressed day and moves the choice on the next press", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar onChange={onChange} />);

    await user.click(dayButton("2026-03-10"));

    expect(iso(lastValue(onChange))).toBe("2026-03-10");
    expect(chosen()).toEqual(["2026-03-10"]);

    await user.click(dayButton("2026-03-12"));

    expect(iso(lastValue(onChange))).toBe("2026-03-12");
    expect(chosen()).toEqual(["2026-03-12"]);
  });

  it("keeps the chosen day on a second press on it", async () => {
    const onChange = vi.fn();
    render(<Calendar defaultValue={march(10)} onChange={onChange} />);

    await userEvent.setup().click(dayButton("2026-03-10"));

    expect(chosen()).toEqual(["2026-03-10"]);
    expect(onChange).not.toHaveBeenCalledWith(null);
    expect(onChange).not.toHaveBeenCalledWith(undefined);
  });

  it("shows the value of the app until the app changes it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Calendar value={march(10)} onChange={onChange} />,
    );

    await userEvent.setup().click(dayButton("2026-03-12"));

    expect(iso(lastValue(onChange))).toBe("2026-03-12");
    expect(chosen()).toEqual(["2026-03-10"]);

    rerender(<Calendar value={march(20)} onChange={onChange} />);
    expect(chosen()).toEqual(["2026-03-20"]);

    rerender(<Calendar value={null} onChange={onChange} />);
    expect(chosen()).toEqual([]);
  });

  it.each([
    { date: "2026-03-09", off: true },
    { date: "2026-03-10", off: false },
    { date: "2026-03-20", off: false },
    { date: "2026-03-21", off: true },
    { date: "2026-03-31", off: true },
  ])("disables $date: $off with a min and a max date", ({ date, off }) => {
    // The times of day must not take a day away from either end.
    render(
      <Calendar
        minDate={new Date(2026, 2, 10, 18, 30)}
        maxDate={new Date(2026, 2, 20, 0, 0)}
      />,
    );

    expect(isOff(date)).toBe(off);
  });

  it.each([
    { case: "a day before minDate", date: "2026-03-09" },
    { case: "a day after maxDate", date: "2026-03-21" },
    { case: "a day of shouldDisableDate", date: "2026-03-13" },
  ])("does not choose $case", async ({ date }) => {
    const onChange = vi.fn();
    render(
      <Calendar
        minDate={march(10)}
        maxDate={march(20)}
        shouldDisableDate={(day: Date) => day.getDate() === 13}
        onChange={onChange}
      />,
    );

    await userEvent.setup({ pointerEventsCheck: 0 }).click(dayButton(date));

    expect(isOff(date)).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(chosen()).toEqual([]);
  });

  it("sets the start of a range first and then the end", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar range onChange={onChange} />);

    await user.click(dayButton("2026-03-10"));

    expect(lastRange(onChange)).toEqual({ start: "2026-03-10", end: null });
    expect(lastValue(onChange)?.end).toBeNull();
    expect(chosen()).toEqual(["2026-03-10"]);

    await user.click(dayButton("2026-03-13"));

    expect(lastRange(onChange)).toEqual({
      start: "2026-03-10",
      end: "2026-03-13",
    });
    expect(chosen()).toEqual([
      "2026-03-10",
      "2026-03-11",
      "2026-03-12",
      "2026-03-13",
    ]);
  });

  it("swaps the two days if the second one is before the first", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar range onChange={onChange} />);

    await user.click(dayButton("2026-03-12"));
    await user.click(dayButton("2026-03-10"));

    expect(lastRange(onChange)).toEqual({
      start: "2026-03-10",
      end: "2026-03-12",
    });
    expect(chosen()).toEqual(["2026-03-10", "2026-03-11", "2026-03-12"]);
  });

  it("makes a range of one day from two presses on the same day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar range onChange={onChange} />);

    await user.click(dayButton("2026-03-12"));
    await user.click(dayButton("2026-03-12"));

    expect(lastRange(onChange)).toEqual({
      start: "2026-03-12",
      end: "2026-03-12",
    });
    expect(chosen()).toEqual(["2026-03-12"]);
  });

  it.each([
    { where: "before", date: "2026-03-05" },
    { where: "inside", date: "2026-03-11" },
    { where: "after", date: "2026-03-20" },
    { where: "at the start of", date: "2026-03-10" },
    { where: "at the end of", date: "2026-03-13" },
  ])("starts a new range on a press $where a full range", async ({ date }) => {
    const onChange = vi.fn();
    render(
      <Calendar
        range
        defaultValue={{ start: march(10), end: march(13) }}
        onChange={onChange}
      />,
    );

    await userEvent.setup().click(dayButton(date));

    expect(lastRange(onChange)).toEqual({ start: date, end: null });
    expect(chosen()).toEqual([date]);
  });

  it("shows the range of the app until the app changes it", async () => {
    const onChange = vi.fn();
    render(
      <Calendar
        range
        value={{ start: march(10), end: null }}
        onChange={onChange}
      />,
    );

    await userEvent.setup().click(dayButton("2026-03-12"));

    expect(lastRange(onChange)).toEqual({
      start: "2026-03-10",
      end: "2026-03-12",
    });
    expect(chosen()).toEqual(["2026-03-10"]);
  });

  it("makes a range over two months", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar range onChange={onChange} />);

    await user.click(dayButton("2026-03-30"));
    await user.click(screen.getByRole("button", { name: /next month/i }));
    await user.click(dayButton("2026-04-02"));

    expect(lastRange(onChange)).toEqual({
      start: "2026-03-30",
      end: "2026-04-02",
    });
  });

  it.each([
    { button: /previous month/i, month: /February 2026/ },
    { button: /next month/i, month: /April 2026/ },
  ])("moves to $month", async ({ button, month }) => {
    render(<Calendar />);

    await userEvent.setup().click(screen.getByRole("button", { name: button }));

    expect(screen.getByRole("grid", { name: month })).toBeDefined();
  });

  it.each([
    { numberOfMonths: undefined, grids: 1 },
    { numberOfMonths: 2, grids: 2 },
  ])("shows $grids grids", ({ numberOfMonths, grids }) => {
    render(<Calendar numberOfMonths={numberOfMonths} />);

    expect(screen.getAllByRole("grid")).toHaveLength(grids);
  });

  it("has no lists for month and year by default", () => {
    render(<Calendar />);

    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("jumps to the month and the year of the lists with showMonthSelect", async () => {
    const user = userEvent.setup();
    render(<Calendar showMonthSelect />);
    const [month, year] = screen.getAllByRole("combobox");
    if (month == null || year == null) throw new Error("Two lists expected");

    await user.selectOptions(year, "2025");
    await user.selectOptions(month, "June");

    expect(screen.getByRole("grid", { name: /June 2025/ })).toBeDefined();
  });

  it.each([
    { weekStartsOn: 0, first: /^Su/ },
    { weekStartsOn: 1, first: /^Mo/ },
    { weekStartsOn: 6, first: /^Sa/ },
  ] as const)(
    "starts the week on day $weekStartsOn",
    ({ weekStartsOn, first }) => {
      render(<Calendar weekStartsOn={weekStartsOn} />);
      const head = document.querySelector("thead th");

      expect(head?.getAttribute("aria-label") ?? head?.textContent).toMatch(
        first,
      );
    },
  );

  it("takes the names and the week start of the locale", () => {
    render(<Calendar locale={de} />);
    const head = document.querySelector("thead th");

    expect(screen.getByRole("grid", { name: /März 2026/ })).toBeDefined();
    expect(head?.getAttribute("aria-label") ?? head?.textContent).toMatch(
      /^Mo/,
    );
  });

  it.each([
    { hideOutsideDays: false, shown: true },
    { hideOutsideDays: true, shown: false },
  ])(
    "shows the days of the next month: $shown",
    ({ hideOutsideDays, shown }) => {
      render(<Calendar hideOutsideDays={hideOutsideDays} />);

      const outside = document.querySelector(
        'td[data-day="2026-04-01"] button',
      );
      expect(outside != null).toBe(shown);
    },
  );

  it.each([
    { keys: "{ArrowRight}{Enter}", date: "2026-03-11" },
    { keys: "{ArrowLeft}{Enter}", date: "2026-03-09" },
    { keys: "{ArrowDown}{Enter}", date: "2026-03-17" },
    { keys: "{ArrowUp}{Enter}", date: "2026-03-03" },
  ])(
    "focuses the chosen day with autoFocus and picks $date with $keys",
    async ({ keys, date }) => {
      const onChange = vi.fn();
      render(
        <Calendar autoFocus defaultValue={march(10)} onChange={onChange} />,
      );
      expect(document.activeElement).toBe(dayButton("2026-03-10"));

      await userEvent.setup().keyboard(keys);

      expect(iso(lastValue(onChange))).toBe(date);
      expect(chosen()).toEqual([date]);
    },
  );
});

const grid = (month: RegExp) => screen.queryByRole("grid", { name: month });

function markedDays() {
  return Array.from(document.querySelectorAll("[data-today]"), (day) =>
    day.getAttribute("data-day"),
  );
}

function listedYears() {
  const year = screen.getAllByRole<HTMLSelectElement>("combobox")[1];
  if (year == null) throw new Error("No list of years");
  return Array.from(year.options, (option) => option.textContent);
}

/** Reports the page right after the first commit, before a later render can correct it. */
function FirstFrame({ onFrame }: { onFrame: (frame: unknown) => void }) {
  useLayoutEffect(() => {
    onFrame({
      isFebruary: grid(/February 2026/) != null,
      marked: markedDays(),
      isInvisible: document.querySelector("fieldset.invisible") != null,
    });
  }, [onFrame]);
  return <Calendar />;
}

describe("Calendar without a value that mounts in the browser", () => {
  it.each([
    { time: "noon", now: new Date(2026, 1, 1, 12) },
    { time: "midnight", now: new Date(2026, 1, 1) },
  ])(
    "shows the month of today and its mark in the first frame at $time",
    ({ now }) => {
      vi.setSystemTime(now);
      const onFrame = vi.fn();

      render(<FirstFrame onFrame={onFrame} />);

      expect(onFrame.mock.calls).toEqual([
        [{ isFebruary: true, marked: ["2026-02-01"], isInvisible: false }],
      ]);
    },
  );

  it("stays on its month when it renders again after midnight", () => {
    vi.setSystemTime(new Date(2026, 0, 31, 23, 59));
    const { rerender } = render(<Calendar />);
    expect(grid(/January 2026/)).not.toBeNull();

    vi.setSystemTime(new Date(2026, 1, 1));
    rerender(<Calendar />);

    expect(grid(/January 2026/)).not.toBeNull();
  });

  it("marks the new day when it renders again on the next day", () => {
    vi.setSystemTime(new Date(2026, 2, 10, 12));
    const { rerender } = render(<Calendar />);

    vi.setSystemTime(new Date(2026, 2, 11, 12));
    rerender(<Calendar />);

    expect(markedDays()).toEqual(["2026-03-11"]);
    expect(grid(/March 2026/)).not.toBeNull();
  });

  it.each([
    {
      limit: "no limit",
      element: <Calendar showMonthSelect />,
      first: "1926",
      last: "2036",
    },
    {
      limit: "a minDate",
      element: <Calendar showMonthSelect minDate={new Date(2026, 4, 5)} />,
      first: "2026",
      last: "2036",
    },
    {
      limit: "a maxDate",
      element: <Calendar showMonthSelect maxDate={new Date(2027, 4, 5)} />,
      first: "1926",
      last: "2027",
    },
  ])(
    "lists the years $first to $last with $limit",
    ({ element, first, last }) => {
      vi.setSystemTime(new Date(2026, 1, 1, 12));
      render(element);

      const years = listedYears();
      expect(years[0]).toBe(first);
      expect(years.at(-1)).toBe(last);
    },
  );
});

describe("Calendar with a list of years and a value in a far year", () => {
  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 1, 1, 12));
  });

  it.each([
    { value: 2050, first: "1926", last: "2050" },
    { value: 1900, first: "1900", last: "2036" },
    { value: 2030, first: "1926", last: "2036" },
  ])(
    "lists the years $first to $last with a value in $value",
    ({ value, first, last }) => {
      render(
        <Calendar showMonthSelect defaultValue={new Date(value, 5, 10)} />,
      );

      const years = listedYears();
      expect(years[0]).toBe(first);
      expect(years.at(-1)).toBe(last);
    },
  );

  it("ends the list with the year of maxDate if the value is later", () => {
    render(
      <Calendar
        showMonthSelect
        defaultValue={new Date(2050, 5, 10)}
        maxDate={new Date(2027, 4, 5)}
      />,
    );

    expect(listedYears().at(-1)).toBe("2027");
  });

  it("opens on the month of the start of a range", () => {
    const start = new Date(2050, 5, 10);
    render(
      <Calendar range showMonthSelect defaultValue={{ start, end: null }} />,
    );

    expect(grid(/June 2050/)).not.toBeNull();
  });
});

const APP_DATE = new Date(2026, 6, 4);

/** An app that holds the value and can set it to 4 July itself. */
function HeldCalendar({ initial }: { initial: Date | null }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <Calendar value={value} onChange={setValue} />
      <button type="button" onClick={() => setValue(APP_DATE)}>
        Set date
      </button>
    </>
  );
}

function HeldRangeCalendar() {
  const [value, setValue] = useState<DateRange>({
    start: march(10),
    end: march(12),
  });
  return <Calendar range value={value} onChange={setValue} />;
}

describe("Calendar with a value that the app sets", () => {
  it.each([
    {
      change: "from January to May",
      before: <Calendar value={new Date(2026, 0, 5)} />,
      after: <Calendar value={new Date(2026, 4, 20)} />,
      month: /May 2026/,
      days: ["2026-05-20"],
    },
    {
      change: "from null to a date",
      before: <Calendar value={null} />,
      after: <Calendar value={new Date(2026, 6, 4)} />,
      month: /July 2026/,
      days: ["2026-07-04"],
    },
    {
      change: "to the same month of the next year",
      before: <Calendar value={march(10)} />,
      after: <Calendar value={new Date(2027, 2, 20)} />,
      month: /March 2027/,
      days: ["2027-03-20"],
    },
    {
      change: "to a range in May",
      before: <Calendar range value={{ start: march(10), end: march(12) }} />,
      after: (
        <Calendar
          range
          value={{
            start: new Date(2026, 4, 5),
            end: new Date(2026, 4, 7),
          }}
        />
      ),
      month: /May 2026/,
      days: ["2026-05-05", "2026-05-06", "2026-05-07"],
    },
  ])(
    "shows the month of the value after it changes $change",
    ({ before, after, month, days }) => {
      const { rerender } = render(before);

      rerender(after);

      expect(grid(month)).not.toBeNull();
      expect(chosen()).toEqual(days);
    },
  );

  it("moves two months only for a value outside both of them", () => {
    const view = (value: Date) => <Calendar numberOfMonths={2} value={value} />;
    const { rerender } = render(view(new Date(2026, 0, 5)));

    rerender(view(new Date(2026, 1, 10)));

    expect(grid(/January 2026/)).not.toBeNull();
    expect(grid(/February 2026/)).not.toBeNull();
    expect(chosen()).toEqual(["2026-02-10"]);

    rerender(view(new Date(2026, 4, 20)));

    expect(grid(/May 2026/)).not.toBeNull();
    expect(chosen()).toEqual(["2026-05-20"]);
  });

  it("stays on the month of the person while the day of the value is the same", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Calendar value={march(10)} />);
    const next = screen.getByRole("button", { name: /next month/i });
    await user.click(next);
    await user.click(next);

    rerender(<Calendar value={new Date(2026, 2, 10, 18, 30)} />);

    expect(grid(/May 2026/)).not.toBeNull();

    rerender(<Calendar value={APP_DATE} />);

    expect(grid(/July 2026/)).not.toBeNull();
  });

  it.each([
    { case: "uncontrolled", element: <Calendar defaultValue={march(10)} /> },
    { case: "uncontrolled and empty", element: <Calendar /> },
    { case: "controlled", element: <HeldCalendar initial={march(10)} /> },
    { case: "controlled and empty", element: <HeldCalendar initial={null} /> },
    { case: "controlled with a range", element: <HeldRangeCalendar /> },
  ])(
    "keeps the month after a press on a day of the next month, $case",
    async ({ element }) => {
      render(element);
      const day = document.querySelector<HTMLButtonElement>(
        'td[data-day="2026-04-01"][data-outside] button',
      );
      if (day == null) throw new Error("No day of the next month");

      await userEvent.setup().click(day);

      const pressed = document.querySelector('td[data-day="2026-04-01"]');
      expect(pressed?.getAttribute("aria-selected")).toBe("true");
      expect(grid(/March 2026/)).not.toBeNull();
    },
  );

  it("stays on the month of a pick that the app refuses", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar value={march(10)} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /next month/i }));

    await user.click(dayButton("2026-04-15"));

    expect(iso(lastValue(onChange))).toBe("2026-04-15");
    expect(grid(/April 2026/)).not.toBeNull();
    expect(chosen()).toEqual([]);
  });

  it("shows the month of a day that the app sets later, after it refused the pick of that day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const view = (value: Date) => (
      <Calendar value={value} onChange={onChange} />
    );
    const { rerender } = render(view(new Date(2026, 0, 5)));
    await user.click(dayButton("2026-01-20"));
    expect(iso(lastValue(onChange))).toBe("2026-01-20");
    const next = screen.getByRole("button", { name: /next month/i });
    await user.click(next);
    await user.click(next);
    expect(grid(/March 2026/)).not.toBeNull();

    rerender(view(new Date(2026, 0, 20)));

    expect(grid(/January 2026/)).not.toBeNull();
    expect(chosen()).toEqual(["2026-01-20"]);
  });
});
