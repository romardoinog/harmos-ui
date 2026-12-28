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

/** The text of a step without the parts that a screen reader skips. */
const getSpokenText = (label: string) => {
  const step = getStep(label).cloneNode(true);
  if (!(step instanceof HTMLElement)) throw new Error("no element");
  for (const hidden of step.querySelectorAll("[aria-hidden='true']")) {
    hidden.remove();
  }
  return step.textContent;
};

describe("Stepper state for a screen reader", () => {
  it.each([
    {
      state: "a done step",
      label: "Address",
      props: { activeStep: 1 },
      word: "Done",
      otherWord: "Error",
    },
    {
      state: "a step with an error before the active step",
      label: "Payment",
      props: { activeStep: 2, hasPaymentError: true },
      word: "Error",
      otherWord: "Done",
    },
    {
      state: "an active step with an error",
      label: "Payment",
      props: { activeStep: 1, hasPaymentError: true },
      word: "Error",
      otherWord: "Done",
    },
    {
      state: "a step with an error after the active step",
      label: "Payment",
      props: { activeStep: 0, hasPaymentError: true },
      word: "Error",
      otherWord: "Done",
    },
  ])(
    "says $word before the label of $state",
    ({ label, props, word, otherWord }) => {
      render(<Order {...props} />);

      const text = getSpokenText(label);

      expect(text).toMatch(new RegExp(`${word}.*${label}`));
      expect(text).not.toContain(otherWord);
    },
  );

  it("says the words of doneLabel and errorLabel in place of the default ones", () => {
    render(
      <Order
        activeStep={2}
        hasPaymentError
        doneLabel="Erledigt"
        errorLabel="Fehler"
      />,
    );

    expect(getSpokenText("Address")).toMatch(/Erledigt.*Address/);
    expect(getSpokenText("Address")).not.toContain("Done");
    expect(getSpokenText("Payment")).toMatch(/Fehler.*Payment/);
    expect(getSpokenText("Payment")).not.toContain("Error");
  });

  it.each([
    { state: "the active step", label: "Address" },
    { state: "a later step", label: "Review" },
  ])("says no state for $state without an error", ({ label }) => {
    render(<Order activeStep={0} />);

    const text = getSpokenText(label);

    expect(text).toContain(label);
    expect(text).not.toContain("Done");
    expect(text).not.toContain("Error");
  });
});
