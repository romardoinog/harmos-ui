import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { de, faIR, th } from "react-day-picker/locale";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import DatePicker from "./DatePicker";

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
const short = (date: Date) => `D${date.getDate()}`;
const medium = (date: Date) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);

// react-day-picker writes the date of each cell into `data-day`.
function dayButton(date: string) {
  const button = document.querySelector<HTMLButtonElement>(
    `td[data-day="${date}"]:not([data-outside]) button`,
  );
  if (button == null) throw new Error(`No day button for ${date}`);
  return button;
}

const field = () => screen.getByRole("button", { name: "Departure" });
const clear = () => screen.queryByRole("button", { name: "Clear" });
const popup = () => screen.queryByRole("dialog");
const closed = () => waitFor(() => expect(popup()).toBeNull());

async function open() {
  const user = userEvent.setup();
  const button = field();
  await user.click(button);
  await screen.findByRole("dialog");
  return { user, button };
}

function hidden(name: string) {
  return document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
}

describe("DatePicker", () => {
  it.each([
    { range: false, placeholder: undefined, text: "Pick a date" },
    { range: true, placeholder: undefined, text: "Pick a range" },
    { range: false, placeholder: "When?", text: "When?" },
    { range: true, placeholder: "When?", text: "When?" },
  ])(
    "shows $text while empty (range: $range)",
    ({ range, placeholder, text }) => {
      render(
        <DatePicker
          aria-label="Departure"
          range={range}
          placeholder={placeholder}
        />,
      );

      expect(field().textContent).toContain(text);
      expect(popup()).toBeNull();
    },
  );

  it("writes the date in the medium style by default", () => {
    render(<DatePicker aria-label="Departure" value={march(10)} />);

    expect(field().textContent).toContain(medium(march(10)));
    expect(field().textContent).not.toContain("Pick a date");
  });

  it("writes a range as start – end", () => {
    render(
      <DatePicker
        aria-label="Departure"
        range
        format={short}
        value={{ start: march(10), end: march(12) }}
      />,
    );

    expect(field().textContent).toContain("D10 – D12");
  });

  it("shows the start of a range that has no end yet", () => {
    render(
      <DatePicker
        aria-label="Departure"
        range
        format={short}
        defaultValue={{ start: march(10), end: null }}
      />,
    );

    expect(field().textContent).toContain("D10");
    expect(field().textContent).not.toMatch(/null|Invalid|Pick a range/);
  });

  it("names the button with the label and leaves the star out", () => {
    render(
      <DatePicker label="Departure" required helperText="Local time of day" />,
    );

    expect(field()).toBeDefined();
    expect(screen.getByText("Local time of day")).toBeDefined();
  });

  it("does not open when disabled", async () => {
    render(<DatePicker aria-label="Departure" disabled />);

    await userEvent.setup({ pointerEventsCheck: 0 }).click(field());

    expect(popup()).toBeNull();
  });

  it("opens a calendar with the focus inside", async () => {
    render(<DatePicker aria-label="Departure" />);

    await open();

    expect(screen.getByRole("grid", { name: /March 2026/ })).toBeDefined();
    await waitFor(() =>
      expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(
        true,
      ),
    );
  });

  it("opens on the month of the chosen date", async () => {
    render(
      <DatePicker aria-label="Departure" defaultValue={new Date(2026, 6, 4)} />,
    );

    await open();

    expect(screen.getByRole("grid", { name: /July 2026/ })).toBeDefined();
  });

  it("closes after one day and gives the focus back to the button", async () => {
    const onChange = vi.fn();
    render(
      <DatePicker aria-label="Departure" format={short} onChange={onChange} />,
    );
    const { user, button } = await open();

    await user.click(dayButton("2026-03-10"));

    await closed();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall?.[0]?.getDate()).toBe(10);
    expect(field().textContent).toContain("D10");
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it("closes on a press on the chosen day and keeps it", async () => {
    render(
      <DatePicker
        aria-label="Departure"
        format={short}
        defaultValue={march(10)}
      />,
    );
    const { user } = await open();

    await user.click(dayButton("2026-03-10"));

    await closed();
    expect(field().textContent).toContain("D10");
  });

  it("opens with the keyboard and picks the next day with the arrow and Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker
        aria-label="Departure"
        defaultValue={march(10)}
        onChange={onChange}
      />,
    );
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    await waitFor(() =>
      expect(document.activeElement).toBe(dayButton("2026-03-10")),
    );

    await user.keyboard("{ArrowRight}{Enter}");

    await closed();
    expect(onChange.mock.lastCall?.[0]?.getDate()).toBe(11);
    await waitFor(() => expect(document.activeElement).toBe(field()));
  });

  it("closes on Escape without a change and gives the focus back", async () => {
    const onChange = vi.fn();
    render(<DatePicker aria-label="Departure" onChange={onChange} />);
    const { user, button } = await open();

    await user.keyboard("{Escape}");

    await closed();
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it.each([
    { case: "in order", first: "2026-03-10", second: "2026-03-12" },
    { case: "backwards", first: "2026-03-12", second: "2026-03-10" },
  ])(
    "closes a range with its second day, picked $case",
    async ({ first, second }) => {
      const onChange = vi.fn();
      render(
        <DatePicker
          aria-label="Departure"
          range
          format={short}
          onChange={onChange}
        />,
      );
      const { user, button } = await open();

      await user.click(dayButton(first));

      expect(popup()).not.toBeNull();

      await user.click(dayButton(second));

      await closed();
      const value = onChange.mock.lastCall?.[0];
      expect(value?.start?.getDate()).toBe(10);
      expect(value?.end?.getDate()).toBe(12);
      expect(field().textContent).toContain("D10 – D12");
      await waitFor(() => expect(document.activeElement).toBe(button));
    },
  );

  it("stays open for the second day after a full range was chosen before", async () => {
    render(
      <DatePicker
        aria-label="Departure"
        range
        format={short}
        defaultValue={{ start: march(3), end: march(5) }}
      />,
    );
    const { user } = await open();

    await user.click(dayButton("2026-03-20"));

    expect(popup()).not.toBeNull();

    await user.click(dayButton("2026-03-22"));

    await closed();
    expect(field().textContent).toContain("D20 – D22");
  });

  it("shows the value of the app until the app changes it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePicker
        aria-label="Departure"
        format={short}
        value={march(10)}
        onChange={onChange}
      />,
    );
    const { user } = await open();

    await user.click(dayButton("2026-03-12"));

    expect(onChange.mock.lastCall?.[0]?.getDate()).toBe(12);
    expect(field().textContent).toContain("D10");

    rerender(
      <DatePicker
        aria-label="Departure"
        format={short}
        value={null}
        onChange={onChange}
      />,
    );
    expect(field().textContent).toContain("Pick a date");
  });

  it.each([
    { case: "without clearable", clearable: false, value: march(10) },
    { case: "while empty", clearable: true, value: null },
  ])("has no clear button $case", ({ clearable, value }) => {
    render(
      <DatePicker
        aria-label="Departure"
        clearable={clearable}
        defaultValue={value}
      />,
    );

    expect(clear()).toBeNull();
  });

  it("clears the date without opening the calendar", async () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        aria-label="Departure"
        clearable
        name="departure"
        defaultValue={march(10)}
        onChange={onChange}
      />,
    );

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Clear" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(null);
    expect(field().textContent).toContain("Pick a date");
    expect(popup()).toBeNull();
    expect(hidden("departure")?.value ?? "").toBe("");
    expect(clear()).toBeNull();
  });

  it("clears both days of a range", async () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        aria-label="Departure"
        range
        clearable
        clearLabel="Remove the dates"
        defaultValue={{ start: march(10), end: march(12) }}
        onChange={onChange}
      />,
    );

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Remove the dates" }));

    expect(onChange).toHaveBeenCalledWith({ start: null, end: null });
    expect(field().textContent).toContain("Pick a range");
  });

  it("cannot be cleared when disabled", async () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        aria-label="Departure"
        clearable
        disabled
        defaultValue={march(10)}
        onChange={onChange}
      />,
    );
    const button = clear();

    if (button != null) {
      await userEvent.setup({ pointerEventsCheck: 0 }).click(button);
    }

    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    {
      time: "late evening",
      date: new Date(2026, 2, 5, 23, 30),
      text: "2026-03-05",
    },
    {
      time: "just after midnight",
      date: new Date(2026, 0, 1, 0, 30),
      text: "2026-01-01",
    },
  ])("sends the local date $text for a $time", ({ date, text }) => {
    render(<DatePicker name="departure" value={date} />);

    expect(hidden("departure")?.type).toBe("hidden");
    expect(hidden("departure")?.value).toBe(text);
  });

  it("puts the picked date into the form", async () => {
    render(
      <form aria-label="Trip">
        <DatePicker aria-label="Departure" name="departure" />
      </form>,
    );
    const data = () =>
      new FormData(screen.getByRole<HTMLFormElement>("form")).get("departure");
    expect(data() ?? "").toBe("");
    const { user } = await open();

    await user.click(dayButton("2026-03-10"));

    await closed();
    expect(data()).toBe("2026-03-10");
  });

  it("sends the two days of a range under -start and -end", () => {
    render(
      <DatePicker
        range
        name="stay"
        value={{ start: march(5), end: march(12) }}
      />,
    );

    expect(hidden("stay-start")?.value).toBe("2026-03-05");
    expect(hidden("stay-end")?.value).toBe("2026-03-12");
  });

  it("sends no end for a range without an end", () => {
    render(
      <DatePicker range name="stay" value={{ start: march(5), end: null }} />,
    );

    expect(hidden("stay-start")?.value).toBe("2026-03-05");
    expect(hidden("stay-end")?.value ?? "").toBe("");
  });

  it("hands the limits of the days to the calendar", async () => {
    render(
      <DatePicker
        aria-label="Departure"
        minDate={march(10)}
        maxDate={march(20)}
        shouldDisableDate={(day: Date) => day.getDate() === 13}
      />,
    );

    await open();

    const off = ["2026-03-09", "2026-03-13", "2026-03-21"];
    for (const date of off) expect(dayButton(date).disabled).toBe(true);
    for (const date of ["2026-03-10", "2026-03-20"]) {
      expect(dayButton(date).disabled).toBe(false);
    }
  });

  it("hands the look of the calendar on", async () => {
    render(
      <DatePicker
        aria-label="Departure"
        numberOfMonths={2}
        showMonthSelect
        weekStartsOn={1}
      />,
    );

    await open();

    expect(screen.getAllByRole("grid")).toHaveLength(2);
    expect(screen.getAllByRole("combobox").length).toBeGreaterThanOrEqual(2);
    const head = document.querySelector("thead th");
    expect(head?.getAttribute("aria-label") ?? head?.textContent).toMatch(
      /^Mo/,
    );
  });
});

describe("DatePicker with error", () => {
  it("keeps the error colour on the box while the calendar is open", () => {
    render(<DatePicker aria-label="Departure" error />);
    // The box is the frame around the button.
    const box = field().parentElement;
    if (box == null) throw new Error("The button has no box");

    expect([...box.classList]).toContain(
      "group-data-invalid/field:has-data-popup-open:border-stop",
    );
  });
});

const form = () => screen.getByRole<HTMLFormElement>("form", { name: "Trip" });

/** What the form sends, as `name=value` lines. */
const sent = () =>
  Array.from(new FormData(form()))
    .map(([name, value]) => `${name}=${String(value)}`)
    .sort();

describe("DatePicker with required", () => {
  it("blocks the form only while a required field has no date", () => {
    const full = { start: march(5), end: march(12) };
    const half = { start: march(5), end: null };
    const fields = {
      empty: <DatePicker required name="departure" />,
      emptyWithoutName: <DatePicker required />,
      withDate: (
        <DatePicker required name="departure" defaultValue={march(10)} />
      ),
      withDateWithoutName: <DatePicker required defaultValue={march(10)} />,
      emptyRange: <DatePicker range required name="stay" />,
      halfRange: <DatePicker range required name="stay" defaultValue={half} />,
      halfRangeWithoutName: <DatePicker range required defaultValue={half} />,
      fullRange: <DatePicker range required name="stay" defaultValue={full} />,
      fullRangeWithoutName: <DatePicker range required defaultValue={full} />,
      disabled: <DatePicker required disabled />,
      disabledWithName: <DatePicker required disabled name="departure" />,
      optional: <DatePicker name="departure" />,
      optionalRange: <DatePicker range name="stay" />,
    };

    const valid = Object.fromEntries(
      Object.entries(fields).map(([name, element]) => {
        const { unmount } = render(<form aria-label="Trip">{element}</form>);
        const isValid = form().checkValidity();
        unmount();
        return [name, isValid];
      }),
    );

    expect(valid).toEqual({
      empty: false,
      emptyWithoutName: false,
      withDate: true,
      withDateWithoutName: true,
      emptyRange: false,
      halfRange: false,
      halfRangeWithoutName: false,
      fullRange: true,
      fullRangeWithoutName: true,
      disabled: true,
      disabledWithName: true,
      optional: true,
      optionalRange: true,
    });
  });

  it("follows a pick and a clear, and sends the date as before", async () => {
    render(
      <form aria-label="Trip">
        <DatePicker
          aria-label="Departure"
          required
          clearable
          name="departure"
        />
      </form>,
    );
    expect(sent()).toEqual(["departure="]);
    expect(form().checkValidity()).toBe(false);
    const { user } = await open();

    await user.click(dayButton("2026-03-10"));

    await closed();
    expect(form().checkValidity()).toBe(true);
    expect(sent()).toEqual(["departure=2026-03-10"]);

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(form().checkValidity()).toBe(false);
    expect(sent()).toEqual(["departure="]);
  });

  it("stays invalid after the first day of a range until the second", async () => {
    render(
      <form aria-label="Trip">
        <DatePicker aria-label="Departure" range required name="stay" />
      </form>,
    );
    expect(sent()).toEqual(["stay-end=", "stay-start="]);
    const { user } = await open();

    await user.click(dayButton("2026-03-10"));

    expect(form().checkValidity()).toBe(false);
    expect(sent()).toEqual(["stay-end=", "stay-start=2026-03-10"]);

    await user.click(dayButton("2026-03-12"));

    await closed();
    expect(form().checkValidity()).toBe(true);
    expect(sent()).toEqual(["stay-end=2026-03-12", "stay-start=2026-03-10"]);
  });

  it.each([
    {
      missing: "the date",
      element: <DatePicker aria-label="Departure" required name="departure" />,
    },
    {
      missing: "the end of a range",
      element: (
        <DatePicker
          aria-label="Departure"
          range
          required
          defaultValue={{ start: march(5), end: null }}
        />
      ),
    },
  ])(
    "leads the focus to the button of the field that misses $missing",
    ({ element }) => {
      render(<form aria-label="Trip">{element}</form>);
      expect(form().checkValidity()).toBe(false);
      const invalid = form().querySelector<HTMLElement>(":invalid");

      // A browser gives the focus to the first invalid element of a form.
      invalid?.focus();

      expect(document.activeElement).toBe(field());
    },
  );

  it("says that a field is required in the description of its button", () => {
    render(
      <>
        <DatePicker label="Departure" required helperText="Local time" />
        <DatePicker aria-label="Return" required />
        <DatePicker label="Arrival" required requiredLabel="Obligatoire" />
        <DatePicker label="Notice" />
      </>,
    );
    const has = (name: string, description: RegExp) =>
      screen.queryByRole("button", { name, description }) != null;

    expect({
      withLabel: has("Departure", /Required/),
      withAriaLabel: has("Return", /Required/),
      ownText: has("Arrival", /Obligatoire/),
      defaultTextBesideOwnText: has("Arrival", /Required/),
      optional: has("Notice", /Required/),
    }).toEqual({
      withLabel: true,
      withAriaLabel: true,
      ownText: true,
      defaultTextBesideOwnText: false,
      optional: false,
    });
  });

  it.each([
    { filled: "an empty", value: null },
    { filled: "a filled", value: march(10) },
  ])(
    "replaces the text Required with requiredLabel on $filled field",
    ({ value }) => {
      render(
        <DatePicker
          label="Departure"
          required
          requiredLabel="Muss ausgefüllt sein"
          defaultValue={value}
        />,
      );
      const described = (description: RegExp) =>
        screen.queryByRole("button", { name: "Departure", description });

      expect(described(/Muss ausgefüllt sein/)).not.toBeNull();
      expect(described(/Required/)).toBeNull();
    },
  );

  it.each([{ range: false }, { range: true }])(
    "stops blocking the form once it is disabled (range: $range)",
    ({ range }) => {
      const view = (disabled: boolean) => (
        <form aria-label="Trip">
          <DatePicker
            range={range}
            required
            disabled={disabled}
            name="departure"
          />
        </form>
      );
      const { rerender } = render(view(false));
      expect(form().checkValidity()).toBe(false);

      rerender(view(true));

      expect(form().checkValidity()).toBe(true);
    },
  );
});

/** Makes `language` the default of the machine, as for a person who has that language. */
function setMachineLanguage(language: string) {
  const Original = Intl.DateTimeFormat;
  return vi.spyOn(Intl, "DateTimeFormat").mockImplementation(
    class extends Original {
      constructor(
        locales?: ConstructorParameters<typeof Original>[0],
        options?: Intl.DateTimeFormatOptions,
      ) {
        super(locales ?? language, options);
      }
    },
  );
}

describe("DatePicker text", () => {
  it.each([
    {
      case: "a date without locale",
      machine: "de-DE",
      element: <DatePicker aria-label="Departure" value={march(5)} />,
      text: "Mar 5, 2026",
    },
    {
      case: "a range without locale",
      machine: "de-DE",
      element: (
        <DatePicker
          aria-label="Departure"
          range
          value={{ start: march(5), end: march(12) }}
        />
      ),
      text: "Mar 5, 2026 – Mar 12, 2026",
    },
    {
      case: "a date in German",
      machine: "fr-FR",
      element: (
        <DatePicker aria-label="Departure" locale={de} value={march(5)} />
      ),
      text: "05.03.2026",
    },
    {
      case: "a range in German",
      machine: "fr-FR",
      element: (
        <DatePicker
          aria-label="Departure"
          range
          locale={de}
          value={{ start: march(5), end: march(12) }}
        />
      ),
      text: "05.03.2026 – 12.03.2026",
    },
  ])(
    "writes $case as $text on a $machine machine",
    ({ machine, element, text }) => {
      const spy = setMachineLanguage(machine);
      try {
        render(element);

        expect(field().textContent).toContain(text);
      } finally {
        spy.mockRestore();
      }
    },
  );

  it.each([
    { language: "Thai", locale: th, year: "2026", otherYear: "2569" },
    { language: "Persian", locale: faIR, year: "۲۰۲۶", otherYear: "۱۴۰۴" },
  ])(
    "writes the Gregorian year $year in $language, as the grid does",
    ({ locale, year, otherYear }) => {
      render(
        <DatePicker aria-label="Departure" locale={locale} value={march(5)} />,
      );

      expect(field().textContent).toContain(year);
      expect(field().textContent).not.toContain(otherYear);
    },
  );

  it("writes the language of locale until the app gives a format", () => {
    const picker = (format?: (date: Date) => string) => (
      <DatePicker
        aria-label="Departure"
        locale={de}
        value={march(5)}
        format={format}
      />
    );
    const { rerender } = render(picker());
    expect(field().textContent).toContain("05.03.2026");

    rerender(picker(short));

    expect(field().textContent).toContain("D5");
    expect(field().textContent).not.toContain("2026");
  });
});

describe("DatePicker that becomes disabled", () => {
  it("closes its calendar and keeps it closed", async () => {
    const onChange = vi.fn();
    const picker = (disabled: boolean) => (
      <DatePicker
        aria-label="Departure"
        disabled={disabled}
        onChange={onChange}
      />
    );
    const { rerender } = render(picker(false));
    await open();

    rerender(picker(true));

    await closed();
    rerender(picker(false));
    expect(popup()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("DatePicker field props", () => {
  const next = () => screen.getByRole("button", { name: "Next" });

  it("gives its id to the button, which names the open calendar", async () => {
    render(<DatePicker id="due" aria-label="Departure" />);
    expect(field().id).toBe("due");

    await open();

    expect(screen.getByRole("dialog").getAttribute("aria-labelledby")).toBe(
      "due",
    );
  });

  it("gives its ref to the button that opens the calendar", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<DatePicker ref={ref} aria-label="Departure" />);

    expect(ref.current).toBe(field());
  });

  it("runs onBlur once when Tab leaves the closed field", async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(
      <>
        <DatePicker aria-label="Departure" onBlur={onBlur} />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(field());
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(document.activeElement).toBe(next());
    await waitFor(() => expect(onBlur).toHaveBeenCalledTimes(1));
  });

  it("keeps onBlur quiet in the calendar until the focus leaves the field", async () => {
    const onBlur = vi.fn();
    render(
      <>
        <DatePicker
          aria-label="Departure"
          defaultValue={march(10)}
          onBlur={onBlur}
        />
        <button type="button">Next</button>
      </>,
    );
    const { user, button } = await open();
    await waitFor(() =>
      expect(document.activeElement).toBe(dayButton("2026-03-10")),
    );
    expect(onBlur).not.toHaveBeenCalled();
    await user.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(document.activeElement).toBe(dayButton("2026-03-11")),
    );
    expect(onBlur).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    await closed();
    await waitFor(() => expect(document.activeElement).toBe(button));
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(document.activeElement).toBe(next());
    await waitFor(() => expect(onBlur).toHaveBeenCalledTimes(1));
  });

  it("runs onBlur once when the focus leaves from the open calendar", async () => {
    const onBlur = vi.fn();
    render(
      <>
        <DatePicker aria-label="Departure" onBlur={onBlur} />
        <button type="button">Next</button>
      </>,
    );
    const { user } = await open();
    await waitFor(() =>
      expect(document.activeElement).toBe(dayButton("2026-03-15")),
    );
    expect(onBlur).not.toHaveBeenCalled();

    await user.click(next());

    await closed();
    expect(document.activeElement).toBe(next());
    await waitFor(() => expect(onBlur).toHaveBeenCalledTimes(1));
  });

  it("keeps onBlur quiet on the clear button until the focus leaves the field", async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(
      <>
        <DatePicker
          aria-label="Departure"
          clearable
          defaultValue={march(10)}
          onBlur={onBlur}
        />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    await user.tab();
    const button = clear();
    if (button == null) throw new Error("No clear button");
    expect(document.activeElement).toBe(button);
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(button);
    expect(field().textContent).toContain("Pick a date");
    await waitFor(() => expect(document.activeElement).toBe(field()));
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(document.activeElement).toBe(next());
    await waitFor(() => expect(onBlur).toHaveBeenCalledTimes(1));
  });

  it("adds aria-describedby to the ids that the button already has", () => {
    render(
      <>
        <DatePicker
          aria-label="Departure"
          required
          helperText="Help"
          aria-describedby="extra"
        />
        <p id="extra">More</p>
      </>,
    );
    const described = (description: RegExp) =>
      screen.queryByRole("button", { name: "Departure", description });

    expect(described(/Help/)).not.toBeNull();
    expect(described(/More/)).not.toBeNull();
    expect(described(/Pick a date/)).not.toBeNull();
    expect(described(/Required/)).not.toBeNull();
  });

  /** Runs the focus check that `onBlur` waits for, also one that a first check queued. */
  const runFocusChecks = async () => {
    for (let step = 0; step < 2; step += 1) {
      await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    }
  };

  it("runs onBlur once on a press on an empty part of the page with the calendar open", async () => {
    const onBlur = vi.fn();
    render(<DatePicker aria-label="Departure" onBlur={onBlur} />);
    const { user } = await open();
    await waitFor(() =>
      expect(document.activeElement).toBe(dayButton("2026-03-15")),
    );
    expect(onBlur).not.toHaveBeenCalled();

    await user.click(document.body);

    await closed();
    await waitFor(() => expect(onBlur).toHaveBeenCalled());
    await runFocusChecks();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("keeps onBlur quiet when a picked day closes the calendar", async () => {
    const onBlur = vi.fn();
    render(<DatePicker aria-label="Departure" onBlur={onBlur} />);
    const { user, button } = await open();

    await user.click(dayButton("2026-03-11"));

    await closed();
    await waitFor(() => expect(document.activeElement).toBe(button));
    await runFocusChecks();
    expect(onBlur).not.toHaveBeenCalled();
  });

  it("runs onBlur once when Tab leaves the field from the clear button", async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(
      <>
        <DatePicker
          aria-label="Departure"
          clearable
          defaultValue={march(10)}
          onBlur={onBlur}
        />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(clear());
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(document.activeElement).toBe(next());
    await waitFor(() => expect(onBlur).toHaveBeenCalled());
    await runFocusChecks();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("keeps onBlur quiet if the browser takes the focus during a press in the field", async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(<DatePicker aria-label="Departure" onBlur={onBlur} />);
    await user.tab();
    const button = field();
    expect(document.activeElement).toBe(button);
    const box = button.parentElement;
    if (box == null) throw new Error("The button has no box");
    // jsdom has no pressed state, so the box says that it is pressed, as during a press in Safari.
    const original = box.matches.bind(box);
    const matches = vi.fn(
      (selector: string) => selector === ":active" || original(selector),
    );
    Object.defineProperty(box, "matches", {
      configurable: true,
      value: matches,
    });

    act(() => button.blur());
    await runFocusChecks();

    expect(matches).toHaveBeenCalledWith(":active");
    expect(onBlur).not.toHaveBeenCalled();
  });
});

describe("DatePicker spacing", () => {
  it.each([
    { size: "small", pad: "px-2.5", oldPad: "px-3", height: "min-h-8" },
    { size: "medium", pad: "px-3.5", oldPad: "px-4", height: "min-h-10" },
    { size: "large", pad: "px-4.5", oldPad: "px-5", height: "min-h-12" },
  ] as const)(
    "uses $pad and keeps $height on the $size box",
    ({ size, pad, oldPad, height }) => {
      render(<DatePicker aria-label="Departure" size={size} />);
      const box = field().parentElement;
      if (box == null) throw new Error("The button has no box");
      const tokens = [...box.classList];

      expect(tokens).toContain(pad);
      expect(tokens).not.toContain(oldPad);
      expect(tokens).toContain(height);
    },
  );
});
