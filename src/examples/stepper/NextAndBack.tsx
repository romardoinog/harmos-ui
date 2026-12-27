import { useState } from "react";
import { Button, Step, Stepper, useMediaQuery } from "@romardoinog/harmos-ui";

const STEPS = ["Cart", "Address", "Payment"] as const;

export default function NextAndBack() {
  const [activeStep, setActiveStep] = useState(0);
  const isWide = useMediaQuery("(min-width: 40rem)");
  return (
    <>
      <Stepper
        activeStep={activeStep}
        orientation={isWide ? "horizontal" : "vertical"}
      >
        {STEPS.map((step) => (
          <Step key={step} label={step} />
        ))}
      </Stepper>
      <Button
        disabled={activeStep === 0}
        onClick={() => setActiveStep(activeStep - 1)}
      >
        Back
      </Button>
      <Button
        variant="contained"
        disabled={activeStep === STEPS.length}
        onClick={() => setActiveStep(activeStep + 1)}
      >
        {activeStep < STEPS.length - 1 ? "Next" : "Finish"}
      </Button>
    </>
  );
}
