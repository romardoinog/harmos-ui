import { Step, Stepper } from "@romardoinog/harmos-ui";

const COLOURS = ["primary", "secondary", "success"] as const;

export default function Colours() {
  return COLOURS.map((colour) => (
    <Stepper
      key={colour}
      activeStep={1}
      color={colour}
      aria-label={`Steps in the colour ${colour}`}
    >
      <Step label="Write" />
      <Step label="Send" />
    </Stepper>
  ));
}
