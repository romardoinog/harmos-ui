import {
  Activity,
  type ComponentProps,
  createRef,
  type ReactElement,
  type Ref,
} from "react";
import { Form } from "@base-ui/react/form";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Autocomplete from "../../components/Autocomplete";
import Checkbox from "../../components/Checkbox";
import DatePicker from "../../components/DatePicker";
import InputOTP from "../../components/InputOTP";
import NumberField from "../../components/NumberField";
import RadioGroup, { Radio } from "../../components/RadioGroup";
import Rating from "../../components/Rating";
import Select from "../../components/Select";
import Slider from "../../components/Slider";
import Switch from "../../components/Switch";

afterEach(cleanup);

const CITIES = [
  { value: "manila", label: "Manila" },
  { value: "cebu", label: "Cebu" },
];
const [MANILA] = CITIES;

const getForm = (name = "Booking") =>
  screen.getByRole<HTMLFormElement>("form", { name });

/** What the form sends for the control under test. */
const sent = (form = getForm()) => new FormData(form).getAll("field");

/** A form with a reset button around the control under test. */
function BookingForm({ children, ...props }: ComponentProps<"form">) {
  return (
    <form aria-label="Booking" {...props}>
      {children}
      <button type="reset">Reset</button>
    </form>
  );
}

const pressReset = (user: UserEvent, name = "Reset") =>
  user.click(screen.getByRole("button", { name }));

/** Runs every timer that a reset has started, so that a test can tell that nothing changed. */
const runResetTimer = () =>
  act(() => new Promise((resolve) => window.setTimeout(resolve, 0)));

const isChecked = (role: "checkbox" | "switch") =>
  screen.getByRole(role).getAttribute("aria-checked");

const chosenRadio = () =>
  screen
    .getAllByRole("radio")
    .find((radio) => radio.getAttribute("aria-checked") === "true")
    ?.getAttribute("aria-label");

const filledStars = () =>
  screen
    .getAllByRole("radio")
    .filter((radio) => radio.hasAttribute("data-filled")).length;

const textOf = (role: "textbox" | "combobox") =>
  screen.getByRole<HTMLInputElement>(role).value;

const listClosed = () =>
  waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());

async function pick(user: UserEvent, opener: HTMLElement, option: string) {
  await user.click(opener);
  await user.click(await screen.findByRole("option", { name: option }));
}

/** The names of the cities that the field of a `Select` shows. */
const shownCities = () => {
  const text = screen.getByRole("combobox").textContent;
  return CITIES.map(({ label }) => label).filter((label) =>
    text.includes(label),
  );
};

/** jsdom has no layout, so the thumb stays hidden. */
const slider = () => screen.getByRole("slider", { hidden: true });

/** One value of a control: what the person sees, and what the form sends. */
interface Outcome {
  shown: unknown;
  sent: ReadonlyArray<string>;
}

interface ControlCase {
  name: string;
  control: ReactElement;
  change: (user: UserEvent) => Promise<void>;
  getShown: () => unknown;
  first: Outcome;
  changed: Outcome;
}

const CONTROLS: ReadonlyArray<ControlCase> = [
  {
    name: "Checkbox",
    control: <Checkbox name="field" aria-label="Wifi" />,
    change: (user) => user.click(screen.getByRole("checkbox")),
    getShown: () => isChecked("checkbox"),
    first: { shown: "false", sent: [] },
    changed: { shown: "true", sent: ["on"] },
  },
  {
    name: "Checkbox with defaultChecked",
    control: <Checkbox name="field" aria-label="Wifi" defaultChecked />,
    change: (user) => user.click(screen.getByRole("checkbox")),
    getShown: () => isChecked("checkbox"),
    first: { shown: "true", sent: ["on"] },
    changed: { shown: "false", sent: [] },
  },
  {
    name: "Switch",
    control: <Switch name="field" aria-label="Wifi" />,
    change: (user) => user.click(screen.getByRole("switch")),
    getShown: () => isChecked("switch"),
    first: { shown: "false", sent: [] },
    changed: { shown: "true", sent: ["on"] },
  },
  {
    name: "RadioGroup",
    control: (
      <RadioGroup name="field" aria-label="Period" defaultValue="month">
        <Radio value="month" aria-label="Month" />
        <Radio value="year" aria-label="Year" />
      </RadioGroup>
    ),
    change: (user) => user.click(screen.getByRole("radio", { name: "Year" })),
    getShown: chosenRadio,
    first: { shown: "Month", sent: ["month"] },
    changed: { shown: "Year", sent: ["year"] },
  },
  {
    name: "RadioGroup without a default",
    control: (
      <RadioGroup name="field" aria-label="Period">
        <Radio value="month" aria-label="Month" />
        <Radio value="year" aria-label="Year" />
      </RadioGroup>
    ),
    change: (user) => user.click(screen.getByRole("radio", { name: "Year" })),
    getShown: chosenRadio,
    first: { shown: undefined, sent: [] },
    changed: { shown: "Year", sent: ["year"] },
  },
  {
    name: "Rating",
    control: <Rating name="field" aria-label="Score" defaultValue={2} />,
    change: (user) =>
      user.click(screen.getByRole("radio", { name: "4 of 5 stars" })),
    getShown: filledStars,
    first: { shown: 2, sent: ["2"] },
    changed: { shown: 4, sent: ["4"] },
  },
  {
    name: "NumberField",
    control: <NumberField name="field" aria-label="Guests" defaultValue={5} />,
    change: async (user) => {
      await user.clear(screen.getByRole("textbox"));
      await user.type(screen.getByRole("textbox"), "7");
    },
    getShown: () => textOf("textbox"),
    first: { shown: "5", sent: ["5"] },
    changed: { shown: "7", sent: ["7"] },
  },
  {
    name: "InputOTP",
    control: <InputOTP name="field" length={4} defaultValue="12" />,
    change: async (user) => {
      await user.click(screen.getByRole("textbox", { name: "Digit 3 of 4" }));
      await user.keyboard("34");
    },
    getShown: () =>
      screen
        .getAllByRole<HTMLInputElement>("textbox")
        .map((box) => box.value)
        .join(""),
    first: { shown: "12", sent: ["12"] },
    changed: { shown: "1234", sent: ["1234"] },
  },
  {
    name: "Select",
    control: (
      <Select
        name="field"
        aria-label="City"
        options={CITIES}
        defaultValue="manila"
      />
    ),
    change: async (user) => {
      await pick(user, screen.getByRole("combobox"), "Cebu");
      await listClosed();
    },
    getShown: shownCities,
    first: { shown: ["Manila"], sent: ["manila"] },
    changed: { shown: ["Cebu"], sent: ["cebu"] },
  },
  {
    name: "Select multiple",
    control: (
      <Select
        multiple
        name="field"
        aria-label="City"
        options={CITIES}
        defaultValue={["manila"]}
      />
    ),
    change: async (user) => {
      await pick(user, screen.getByRole("combobox"), "Cebu");
      await user.keyboard("{Escape}");
      await listClosed();
    },
    getShown: shownCities,
    first: { shown: ["Manila"], sent: ["manila"] },
    changed: { shown: ["Manila", "Cebu"], sent: ["manila", "cebu"] },
  },
  {
    name: "Autocomplete",
    control: (
      <Autocomplete
        name="field"
        aria-label="City"
        options={CITIES}
        defaultValue={MANILA}
      />
    ),
    change: async (user) => {
      await pick(user, screen.getByRole("button", { name: "Open" }), "Cebu");
      await listClosed();
    },
    getShown: () => textOf("combobox"),
    first: { shown: "Manila", sent: ["manila"] },
    changed: { shown: "Cebu", sent: ["cebu"] },
  },
  {
    name: "Slider",
    control: <Slider name="field" aria-label="Volume" defaultValue={30} />,
    change: async (user) => {
      act(() => slider().focus());
      await user.keyboard("{ArrowRight}");
    },
    getShown: () => slider().getAttribute("aria-valuenow"),
    first: { shown: "30", sent: ["30"] },
    changed: { shown: "31", sent: ["31"] },
  },
  {
    name: "DatePicker",
    control: (
      <DatePicker
        name="field"
        aria-label="Departure"
        format={(date) => `Day ${date.getDate()}`}
        defaultValue={new Date(2026, 2, 10)}
      />
    ),
    change: async (user) => {
      await user.click(screen.getByRole("button", { name: "Departure" }));
      const calendar = await screen.findByRole("dialog");
      // react-day-picker writes the date of each cell into `data-day`.
      const day = calendar.querySelector<HTMLElement>(
        'td[data-day="2026-03-20"] button',
      );
      if (day == null) throw new Error("No button for 20 March");
      await user.click(day);
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    },
    getShown: () =>
      screen.getByRole("button", { name: "Departure" }).textContent,
    first: { shown: "Day 10", sent: ["2026-03-10"] },
    changed: { shown: "Day 20", sent: ["2026-03-20"] },
  },
];

describe("A form control after a reset of its form", () => {
  it.each(CONTROLS)(
    "shows and sends the default again ($name)",
    async ({ control, change, getShown, first, changed }) => {
      const user = userEvent.setup();
      render(<BookingForm>{control}</BookingForm>);
      const getOutcome = () => ({ shown: getShown(), sent: sent() });
      expect(getOutcome()).toEqual(first);

      await change(user);
      expect(getOutcome()).toEqual(changed);

      await pressReset(user);

      await waitFor(() => expect(getOutcome()).toEqual(first));
    },
  );

  it("takes the default that the app passed last (Select)", async () => {
    const user = userEvent.setup();
    const form = (city: string) => (
      <BookingForm>
        <Select
          name="field"
          aria-label="City"
          options={CITIES}
          defaultValue={city}
        />
      </BookingForm>
    );
    const { rerender } = render(form("manila"));

    rerender(form("cebu"));
    expect(shownCities()).toEqual(["Manila"]);

    await pressReset(user);

    await waitFor(() => expect(shownCities()).toEqual(["Cebu"]));
    expect(sent()).toEqual(["cebu"]);
  });

  it("takes the default that the app passed last (Checkbox)", async () => {
    const user = userEvent.setup();
    const form = (defaultChecked: boolean) => (
      <BookingForm>
        <Checkbox
          name="field"
          aria-label="Wifi"
          defaultChecked={defaultChecked}
        />
      </BookingForm>
    );
    const { rerender } = render(form(false));

    rerender(form(true));
    expect(isChecked("checkbox")).toBe("false");

    await pressReset(user);

    await waitFor(() => expect(isChecked("checkbox")).toBe("true"));
    expect(sent()).toEqual(["on"]);
  });
});

describe("The focus of a NumberField", () => {
  it("stays in the field, which is empty after a reset", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm>
        <NumberField name="field" aria-label="Guests" />
      </BookingForm>,
    );
    await user.type(screen.getByRole("textbox", { name: "Guests" }), "7");
    expect(sent()).toEqual(["7"]);

    act(() => getForm().reset());

    await waitFor(() => expect(textOf("textbox")).toBe(""));
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
    expect(sent()).toEqual([""]);
  });

  it("does not go to a field without the focus after a reset", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm>
        <NumberField name="field" aria-label="Guests" />
      </BookingForm>,
    );
    await user.type(screen.getByRole("textbox", { name: "Guests" }), "7");

    await pressReset(user);

    await waitFor(() => expect(textOf("textbox")).toBe(""));
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Reset" }),
    );
  });

  it("stays in another field when an Activity shows the NumberField again", async () => {
    const user = userEvent.setup();
    const page = (mode: "visible" | "hidden") => (
      <>
        <Activity mode={mode}>
          <NumberField aria-label="Guests" />
        </Activity>
        <input aria-label="Note" />
      </>
    );
    const { rerender } = render(page("visible"));
    await user.click(screen.getByRole("textbox", { name: "Guests" }));
    rerender(page("hidden"));
    const note = screen.getByRole("textbox", { name: "Note" });
    await user.click(note);

    rerender(page("visible"));

    expect(screen.getByRole("textbox", { name: "Guests" })).toBeDefined();
    expect(document.activeElement).toBe(note);
  });
});

describe("An Autocomplete with a typed text after a reset", () => {
  const OPTIONS = [
    { value: "alpha", label: "Alpha" },
    { value: "beta", label: "Beta" },
  ];
  const [, BETA] = OPTIONS;
  const getInput = () =>
    screen.getByRole<HTMLInputElement>("combobox", { name: "Letter" });

  it("is empty and closed, and keeps the focus", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm>
        <Autocomplete name="field" aria-label="Letter" options={OPTIONS} />
      </BookingForm>,
    );
    await user.type(getInput(), "zz");
    expect(getInput().value).toBe("zz");
    expect(getInput().getAttribute("aria-expanded")).toBe("true");

    act(() => getForm().reset());

    await waitFor(() => expect(getInput().value).toBe(""));
    expect(document.activeElement).toBe(getInput());
    expect(getInput().getAttribute("aria-expanded")).toBe("false");
    await listClosed();
  });

  it("shows the default option again and keeps the focus", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm>
        <Autocomplete
          name="field"
          aria-label="Letter"
          options={OPTIONS}
          defaultValue={BETA}
        />
      </BookingForm>,
    );
    await user.type(getInput(), "zz");
    expect(getInput().value).toBe("Betazz");

    act(() => getForm().reset());

    await waitFor(() => expect(getInput().value).toBe("Beta"));
    expect(document.activeElement).toBe(getInput());
  });

  it("has no chip, no text and no value with multiple", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm>
        <Autocomplete
          multiple
          name="field"
          aria-label="Letter"
          options={OPTIONS}
        />
      </BookingForm>,
    );
    const input = getInput();
    // The open list can hide the rest of the page from a screen reader.
    const getChip = () =>
      screen.queryByRole("button", { name: "Clear Alpha", hidden: true });
    await pick(user, screen.getByRole("button", { name: "Open" }), "Alpha");
    await user.type(input, "zz");
    expect(getChip()).not.toBeNull();
    expect(input.value).toBe("zz");
    expect(sent()).toEqual(["alpha"]);

    act(() => getForm().reset());

    await waitFor(() => expect(getInput().value).toBe(""));
    expect(getChip()).toBeNull();
    expect(sent()).toEqual([]);
  });

  it.each([
    { name: "no default", defaultValue: undefined, typed: "zz", first: "" },
    {
      name: "a default option",
      defaultValue: BETA,
      typed: "Betazz",
      first: "Beta",
    },
  ])(
    "reports the new text once to onInputChange ($name)",
    async ({ defaultValue, typed, first }) => {
      const user = userEvent.setup();
      const onInputChange = vi.fn<(event: Event, text: string) => void>();
      render(
        <BookingForm>
          <Autocomplete
            name="field"
            aria-label="Letter"
            options={OPTIONS}
            defaultValue={defaultValue}
            onInputChange={onInputChange}
          />
        </BookingForm>,
      );
      await user.type(getInput(), "zz");
      expect(getInput().value).toBe(typed);
      expect(onInputChange).toHaveBeenLastCalledWith(expect.any(Event), typed);
      onInputChange.mockClear();

      act(() => getForm().reset());

      await waitFor(() => expect(getInput().value).toBe(first));
      await waitFor(() => expect(onInputChange).toHaveBeenCalled());
      // A second call can come after the first one.
      await runResetTimer();
      expect(onInputChange.mock.calls).toEqual([[expect.any(Event), first]]);
    },
  );

  it("does not take the focus from another element", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm>
        <Autocomplete name="field" aria-label="Letter" options={OPTIONS} />
      </BookingForm>,
    );
    await pick(user, screen.getByRole("button", { name: "Open" }), "Alpha");
    await listClosed();
    expect(getInput().value).toBe("Alpha");

    await pressReset(user);

    await waitFor(() => expect(getInput().value).toBe(""));
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Reset" }),
    );
  });
});

const REQUIRED_CONTROLS: ReadonlyArray<{
  name: string;
  control: ReactElement;
  role: "textbox" | "combobox";
  empty: (user: UserEvent) => Promise<void>;
  first: string;
}> = [
  {
    name: "Autocomplete",
    control: (
      <Autocomplete
        required
        name="field"
        aria-label="City"
        options={CITIES}
        defaultValue={MANILA}
      />
    ),
    role: "combobox",
    empty: (user) => user.click(screen.getByRole("button", { name: "Clear" })),
    first: "Manila",
  },
  {
    name: "NumberField",
    control: (
      <NumberField required name="field" aria-label="Guests" defaultValue={5} />
    ),
    role: "textbox",
    empty: (user) => user.clear(screen.getByRole("textbox")),
    first: "5",
  },
];

describe("The validation error of a required control", () => {
  it.each(REQUIRED_CONTROLS)(
    "goes away when a reset gives the control its valid default again ($name)",
    async ({ control, role, empty, first }) => {
      const user = userEvent.setup();
      render(
        <Form aria-label="Booking">
          {control}
          <button type="submit">Send</button>
          <button type="reset">Reset</button>
        </Form>,
      );
      const getField = () => ({
        text: textOf(role),
        invalid: screen.getByRole(role).getAttribute("aria-invalid") === "true",
      });
      expect(getField()).toEqual({ text: first, invalid: false });

      await empty(user);
      await user.click(screen.getByRole("button", { name: "Send" }));
      await waitFor(() =>
        expect(getField()).toEqual({ text: "", invalid: true }),
      );

      await pressReset(user);

      await waitFor(() =>
        expect(getField()).toEqual({ text: first, invalid: false }),
      );
    },
  );
});

describe("A reset that does not concern the control", () => {
  it("keeps the value of the app in a controlled Checkbox", async () => {
    const user = userEvent.setup();
    const form = (checked: boolean) => (
      <BookingForm>
        <Checkbox name="field" aria-label="Wifi" checked={checked} />
      </BookingForm>
    );
    const { rerender } = render(form(false));
    rerender(form(true));

    await pressReset(user);
    await runResetTimer();

    expect(isChecked("checkbox")).toBe("true");
    expect(sent()).toEqual(["on"]);
  });

  it("changes nothing if the app prevents the reset", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm onReset={(event) => event.preventDefault()}>
        <Checkbox name="field" aria-label="Wifi" />
      </BookingForm>,
    );
    await user.click(screen.getByRole("checkbox"));

    await pressReset(user);
    await runResetTimer();

    expect(isChecked("checkbox")).toBe("true");
    expect(sent()).toEqual(["on"]);
  });

  it("changes nothing if another form resets", async () => {
    const user = userEvent.setup();
    render(
      <>
        <form aria-label="Booking">
          <Checkbox name="field" aria-label="Wifi" />
        </form>
        <form aria-label="Search">
          <button type="reset">Reset</button>
        </form>
      </>,
    );
    await user.click(screen.getByRole("checkbox"));

    await pressReset(user);
    await runResetTimer();

    expect(isChecked("checkbox")).toBe("true");
    expect(sent()).toEqual(["on"]);
  });
});

describe("A reset that is harder to notice", () => {
  it("resets a Checkbox with the form of its form prop, and not with the form around it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <form id="far" aria-label="Far">
          <button type="reset">Reset far</button>
        </form>
        <form aria-label="Near">
          <Checkbox form="far" name="field" aria-label="Wifi" />
          <button type="reset">Reset near</button>
        </form>
      </>,
    );
    await user.click(within(getForm("Near")).getByRole("checkbox"));

    await pressReset(user, "Reset near");
    await runResetTimer();

    expect(isChecked("checkbox")).toBe("true");
    expect(sent(getForm("Far"))).toEqual(["on"]);

    await pressReset(user, "Reset far");

    await waitFor(() => expect(isChecked("checkbox")).toBe("false"));
    expect(sent(getForm("Far"))).toEqual([]);
  });

  it("resets a Select if the app stops the event", async () => {
    const user = userEvent.setup();
    render(
      <BookingForm onReset={(event) => event.stopPropagation()}>
        <Select
          name="field"
          aria-label="City"
          options={CITIES}
          defaultValue="manila"
        />
      </BookingForm>,
    );
    await pick(user, screen.getByRole("combobox"), "Cebu");
    await listClosed();
    expect(sent()).toEqual(["cebu"]);

    await pressReset(user);

    await waitFor(() => expect(shownCities()).toEqual(["Manila"]));
    expect(sent()).toEqual(["manila"]);
  });
});

const REFS: ReadonlyArray<{
  name: string;
  role: "checkbox" | "switch" | "radiogroup" | "group";
  getControl: (ref: Ref<HTMLDivElement>) => ReactElement;
}> = [
  {
    name: "Checkbox",
    role: "checkbox",
    getControl: (ref) => <Checkbox ref={ref} />,
  },
  { name: "Switch", role: "switch", getControl: (ref) => <Switch ref={ref} /> },
  {
    name: "RadioGroup",
    role: "radiogroup",
    getControl: (ref) => <RadioGroup ref={ref} />,
  },
  {
    name: "Rating",
    role: "radiogroup",
    getControl: (ref) => <Rating ref={ref} />,
  },
  { name: "Slider", role: "group", getControl: (ref) => <Slider ref={ref} /> },
];

describe("The ref of the app on a control that follows its form", () => {
  it.each(REFS)("holds the element of a $name", ({ role, getControl }) => {
    const ref = createRef<HTMLDivElement>();

    render(getControl(ref));

    expect(ref.current).toBe(screen.getByRole(role));
  });

  it.each(REFS)(
    "is called with the element of a $name, and with null when it goes away",
    ({ role, getControl }) => {
      const ref = vi.fn<(element: HTMLDivElement | null) => void>();

      const { unmount } = render(getControl(ref));

      expect(ref.mock.lastCall?.[0]).toBe(screen.getByRole(role));

      unmount();

      expect(ref.mock.lastCall?.[0]).toBeNull();
    },
  );
});
