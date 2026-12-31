import { useState } from "react";
import { Button, Step, Stepper } from "@romardoinog/harmos-ui";

const STEPS = [
  { label: "Choose a room", text: "Every room has a desk and a window." },
  { label: "Choose a day", text: "You can book up to 30 days before." },
  { label: "Confirm", text: "We send the details to your email address." },
] as const;

export default function Vertical() {
  const [activeStep, setActiveStep] = useState(0);
  return (
    <>
      <Stepper activeStep={activeStep} orientation="vertical">
        {STEPS.map(({ label, text }) => (
          <Step key={label} label={label}>
            {text}
          </Step>
        ))}
      </Stepper>
      <Button
        disabled={activeStep === 0}
        // A press can turn this button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={() => setActiveStep(activeStep - 1)}
      >
        Back
      </Button>
      <Button
        variant="contained"
        disabled={activeStep === STEPS.length}
        focusableWhenDisabled
        onClick={() => setActiveStep(activeStep + 1)}
      >
        {activeStep < STEPS.length - 1 ? "Next" : "Finish"}
      </Button>
    </>
  );
}
