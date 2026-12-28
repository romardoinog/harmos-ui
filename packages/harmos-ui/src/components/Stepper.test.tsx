import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Stepper, { Step, type StepperProps } from "./Stepper";

afterEach(cleanup);

/** An order of three steps, each with content. */
function Order({
  hasPaymentError = false,
  ...props
}: Omit<StepperProps, "children"> & { hasPaymentError?: boolean }) {
  return (
    <Stepper {...props}>
      <Step label="Address">Address form</Step>
      <Step label="Payment" error={hasPaymentError}>
        Payment form
      </Step>
      <Step label="Review" optional="Optional">
        Review page
      </Step>
    </Stepper>
  );
}

const getStep = (label: string): HTMLElement => {
  const step = screen.getByText(label).closest("li");
  if (step == null) throw new Error(`${label} is in no list item.`);
  return step;
};

const getIcon = (label: string) => getStep(label).querySelector("svg");

const currentSteps = () =>
  screen
    .getAllByRole("listitem")
    .map((step) => step.getAttribute("aria-current"));

describe("Stepper", () => {
  it("shows an icon for a done step, and a number for the active and the next one", () => {
    render(<Order activeStep={1} />);

    expect(getIcon("Address")).not.toBeNull();
    expect(within(getStep("Address")).queryByText("1")).toBeNull();
    expect(getIcon("Payment")).toBeNull();
    expect(within(getStep("Payment")).getByText("2")).toBeDefined();
    expect(getIcon("Review")).toBeNull();
    expect(within(getStep("Review")).getByText("3")).toBeDefined();
  });

  it.each([
    { state: "an active", activeStep: 1 },
    { state: "a done", activeStep: 2 },
    { state: "a later", activeStep: 0 },
  ])(
    "shows the error icon in place of the state of $state step",
    ({ activeStep }) => {
      render(
        <>
          <Order activeStep={activeStep} hasPaymentError />
          <Stepper activeStep={1}>
            <Step label="Done step" />
          </Stepper>
        </>,
      );

      const icon = getIcon("Payment");
      expect(icon).not.toBeNull();
      expect(within(getStep("Payment")).queryByText("2")).toBeNull();
      expect(icon?.innerHTML).not.toBe(getIcon("Done step")?.innerHTML);
    },
  );

  it.each([
    { activeStep: 0, hasPaymentError: false, current: ["step", null, null] },
    { activeStep: 1, hasPaymentError: true, current: [null, "step", null] },
    { activeStep: 3, hasPaymentError: false, current: [null, null, null] },
  ])(
    "marks only the current step for a screen reader at activeStep $activeStep",
    ({ activeStep, hasPaymentError, current }) => {
      render(
        <Order activeStep={activeStep} hasPaymentError={hasPaymentError} />,
      );

      expect(currentSteps()).toEqual(current);
    },
  );

  it("shows the content of the active step only in a vertical stepper", () => {
    const { rerender } = render(
      <Order activeStep={0} orientation="vertical" />,
    );

    expect(within(getStep("Address")).getByText("Address form")).toBeDefined();
    expect(screen.queryByText("Payment form")).toBeNull();
    expect(screen.queryByText("Review page")).toBeNull();

    rerender(<Order activeStep={1} orientation="vertical" />);

    expect(screen.queryByText("Address form")).toBeNull();
    expect(within(getStep("Payment")).getByText("Payment form")).toBeDefined();
  });

  it("shows no content in a horizontal stepper", () => {
    render(<Order activeStep={0} />);

    expect(screen.queryByText("Address form")).toBeNull();
  });

  it("shows the second line of a step that is not active yet", () => {
    render(<Order activeStep={0} />);

    expect(within(getStep("Review")).getByText("Optional")).toBeDefined();
  });

  it("does not count a step that the app leaves out", () => {
    render(
      <Stepper activeStep={1}>
        <Step label="Address" />
        {null}
        <Step label="Review" />
      </Stepper>,
    );

    expect(within(getStep("Review")).getByText("2")).toBeDefined();
    expect(currentSteps()).toEqual([null, "step"]);
  });
});
