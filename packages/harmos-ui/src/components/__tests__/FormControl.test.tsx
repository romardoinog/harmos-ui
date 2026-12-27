import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import Checkbox from "../Checkbox";
import FormControl, { FormControlLabel } from "../FormControl";
import RadioGroup, { Radio } from "../RadioGroup";
import Switch from "../Switch";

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
