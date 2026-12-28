import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Checkbox from "../Checkbox";
import FormControl, {
  FormControlLabel,
  type FormControlProps,
} from "../FormControl";
import RadioGroup, { Radio } from "../RadioGroup";
import Switch from "../Switch";
import TextField from "../TextField";

afterEach(cleanup);

const checked = (role: "checkbox" | "radio" | "switch", name: string) =>
  screen.getByRole(role, { name }).getAttribute("aria-checked");

const inputIds = (container: HTMLElement) =>
  [...container.querySelectorAll("input")]
    .map((input) => input.id)
    .filter((id) => id !== "");

const BOXES = [
  { role: "checkbox", Control: Checkbox },
  { role: "switch", Control: Switch },
] as const;

const renderPair = (Control: typeof Checkbox | typeof Switch) =>
  render(
    <FormControl label="Amenities">
      <FormControlLabel control={<Control />} label="Wifi" />
      <FormControlLabel control={<Control />} label="Water" />
    </FormControl>,
  );

const renderPeriods = () =>
  render(
    <FormControl label="Period">
      <RadioGroup>
        <FormControlLabel control={<Radio value="month" />} label="Month" />
        <FormControlLabel control={<Radio value="year" />} label="Year" />
      </RadioGroup>
    </FormControl>,
  );

describe("FormControlLabel inside one FormControl", () => {
  it.each(BOXES)("names each $role with its own text", ({ role, Control }) => {
    renderPair(Control);

    expect(screen.getByRole(role, { name: "Wifi" })).not.toBe(
      screen.getByRole(role, { name: "Water" }),
    );
  });

  it.each(BOXES)(
    "toggles only the $role whose text is clicked",
    async ({ role, Control }) => {
      renderPair(Control);

      await userEvent.setup().click(screen.getByText("Water"));

      expect(checked(role, "Water")).toBe("true");
      expect(checked(role, "Wifi")).toBe("false");
    },
  );

  it.each(BOXES)("gives no two $role inputs the same id", ({ Control }) => {
    const { container } = renderPair(Control);

    const ids = inputIds(container);
    expect(container.querySelectorAll("input")).toHaveLength(2);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("names each radio with its own text", () => {
    renderPeriods();

    expect(screen.getByRole("radio", { name: "Month" })).not.toBe(
      screen.getByRole("radio", { name: "Year" }),
    );
  });

  it("selects the radio whose text is clicked", async () => {
    renderPeriods();

    await userEvent.setup().click(screen.getByText("Year"));

    expect(checked("radio", "Year")).toBe("true");
    expect(checked("radio", "Month")).toBe("false");
  });

  it("gives no two radio inputs the same id", () => {
    const { container } = renderPeriods();

    const ids = inputIds(container);
    expect(container.querySelectorAll("input")).toHaveLength(2);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("FormControlLabel outside a FormControl", () => {
  it.each(BOXES)(
    "names its $role and toggles it on a click on the text",
    async ({ role, Control }) => {
      render(<FormControlLabel control={<Control />} label="Wifi" />);

      await userEvent.setup().click(screen.getByText("Wifi"));

      expect(checked(role, "Wifi")).toBe("true");
    },
  );

  it("names each radio and selects it on a click on the text", async () => {
    render(
      <RadioGroup>
        <FormControlLabel control={<Radio value="month" />} label="Month" />
        <FormControlLabel control={<Radio value="year" />} label="Year" />
      </RadioGroup>,
    );

    await userEvent.setup().click(screen.getByText("Year"));

    expect(checked("radio", "Year")).toBe("true");
    expect(checked("radio", "Month")).toBe("false");
  });
});

const isOff = (element: HTMLElement) =>
  element.matches(":disabled") ||
  element.getAttribute("aria-disabled") === "true";

const isInvalid = (element: HTMLElement) =>
  element.getAttribute("aria-invalid") === "true" ||
  element.hasAttribute("data-invalid");

const getForm = () =>
  screen.getByRole<HTMLFormElement>("form", { name: "Flat" });

/** Two checkboxes in one group, each with a name of its own. */
const renderNamed = (props: FormControlProps = {}, defaultChecked = false) =>
  render(
    <form aria-label="Flat">
      <FormControl label="Amenities" {...props}>
        <FormControlLabel
          control={
            <Checkbox
              name="wifi"
              value="has-wifi"
              defaultChecked={defaultChecked}
            />
          }
          label="Wifi"
        />
        <FormControlLabel
          control={
            <Checkbox
              name="water"
              value="has-water"
              defaultChecked={defaultChecked}
            />
          }
          label="Water"
        />
      </FormControl>
    </form>,
  );

describe("Checkboxes with an own name inside one FormControl", () => {
  const BOTH_ENTRIES = [
    ["wifi", "has-wifi"],
    ["water", "has-water"],
  ];

  it("sends each box under its own name after a person checks both", async () => {
    const user = userEvent.setup();
    renderNamed();

    await user.click(screen.getByRole("checkbox", { name: "Wifi" }));
    await user.click(screen.getByRole("checkbox", { name: "Water" }));

    expect([...new FormData(getForm()).entries()]).toEqual(BOTH_ENTRIES);
  });

  it("sends each box under its own name if both are checked from the start", () => {
    renderNamed({}, true);

    expect([...new FormData(getForm()).entries()]).toEqual(BOTH_ENTRIES);
  });

  it("sends the checked one under the name of the FormControl if that has one", async () => {
    renderNamed({ name: "amenities" });

    await userEvent
      .setup()
      .click(screen.getByRole("checkbox", { name: "Wifi" }));

    expect([...new FormData(getForm()).entries()]).toEqual([
      ["amenities", "has-wifi"],
    ]);
  });

  it.each([
    { error: true, state: "invalid" },
    { error: false, state: "not invalid" },
  ])("is $state with error={$error}", ({ error }) => {
    renderNamed({ error });

    const boxes = screen.getAllByRole("checkbox");

    expect(boxes.map(isInvalid)).toEqual([error, error]);
  });

  it("runs validate of the FormControl on a change, and blocks the form", async () => {
    const validate = vi.fn(() => "Pick another one.");
    renderNamed({ validate, validationMode: "onChange" });
    expect(getForm().checkValidity()).toBe(true);

    await userEvent
      .setup()
      .click(screen.getByRole("checkbox", { name: "Wifi" }));

    await waitFor(() => expect(getForm().checkValidity()).toBe(false));
    expect(validate).toHaveBeenCalledWith(true, expect.anything());
  });
});

describe("FormControl with disabled", () => {
  it.each([true, false])(
    "sets the state of every control inside (disabled: %s)",
    (disabled) => {
      render(
        <FormControl label="Amenities" disabled={disabled}>
          <TextField label="Other" />
          <FormControlLabel control={<Checkbox />} label="Wifi" />
          <FormControlLabel control={<Checkbox name="water" />} label="Water" />
        </FormControl>,
      );

      expect(isOff(screen.getByRole("textbox", { name: "Other" }))).toBe(
        disabled,
      );
      expect(screen.getAllByRole("checkbox").map(isOff)).toEqual([
        disabled,
        disabled,
      ]);
    },
  );
});
